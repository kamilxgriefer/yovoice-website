"""Prepares a finished song for the site's player. How to use: homepage-track.md

    python3 tools/prepare-homepage-track.py song.wav public/audio [--bpm 124] [--start 0.35] [--use drop=32:16]

Finds tempo, first downbeat, bars, key and energy, picks the passages the
player loops (whole bars), stretches each one by a hair onto an exact grid,
closes the loops, and writes homepage.mp3 (under 2 MB) and homepage.json.
Needs numpy, scipy and ffmpeg.
"""
import argparse
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.ndimage import gaussian_filter1d, uniform_filter1d

SR = 48000
HOP = 240  # 5 ms
TARGET = -18.0  # LUFS of the loudest passage at the player's normal volume
BUDGET = 1_900_000  # bytes
# A loop jumps back a little before the bar line: in the quiet moment before
# the beat, not on the beat itself, where the coder's noise is loudest. The
# last 40 ms of a loop and of its lead-in are the same, so the jump may fall
# anywhere in between; the best sample is chosen from the finished MP3.
SHARED = 0.04
MARK = 0.1  # seconds: a pulse that tells the player how late a browser's MP3 decoder is
NAMES = ("C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B")

# What each scene of src/lib/pulse.ts plays: passages one after the other,
# round and round; `level` is on top of the passage's own gain, `cut` a soft
# low-pass in Hz.
SCENES = {
    "start": {"play": ["intro", "soft"]},
    "record": {"play": ["build", "drop"]},
    "chats": {"play": ["verse"]},
    "live": {"play": ["drop"]},
    "rules": {"play": ["soft", "intro"]},
    "questions": {"play": ["soft", "intro"], "level": 0.85},
    "get": {"play": ["drop"]},
    "page": {"play": ["verse", "soft"], "level": 0.75, "cut": 3800},
}
# At the player's normal volume, LUFS under the drop. The song's own steps are
# kept when they are smaller.
BELOW = {"intro": 3.5, "build": 1.0, "verse": 1.5, "drop": 0.0, "soft": 4.0, "outro": 3.0}


def fail(text):
    sys.exit(f"prepare-homepage-track: {text}")


# ------------------------------------------------------------------ files
def decode(path):
    run = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-map", "0:a:0", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
        capture_output=True,
    )
    if run.returncode or not run.stdout:
        fail(f"ffmpeg cannot read {path}: {run.stderr.decode(errors='replace').strip()[:300]}")
    return np.frombuffer(run.stdout, np.float32).reshape(-1, 2).astype(np.float64)


def encode(x, path, kbps):
    raw = x.astype(np.float32).tobytes()
    rate = ["-b:a", "128k"] if kbps >= 128 else ["-abr", "1", "-b:a", f"{kbps}k"]
    run = subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libmp3lame", *rate,
         "-compression_level", "0", "-map_metadata", "-1", "-id3v2_version", "0", "-fflags", "+bitexact", str(path)],
        input=raw, capture_output=True,
    )
    if run.returncode:
        fail(f"ffmpeg cannot write the MP3: {run.stderr.decode(errors='replace').strip()[:300]}")


# --------------------------------------------------------------- loudness
def weighted(x):
    """The K filter of ITU-R BS.1770 at 48 kHz."""
    y = signal.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x, axis=0)
    return signal.lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y, axis=0)


def lufs(x):
    power = np.vstack([np.zeros((1, 2)), np.cumsum(weighted(x) ** 2, 0)])
    window, step = int(0.4 * SR), int(0.1 * SR)
    at = np.arange(0, max(1, len(x) - window), step)
    blocks = ((power[np.minimum(at + window, len(x))] - power[at]) / window).sum(1) + 1e-12
    level = lambda p: -0.691 + 10 * np.log10(p)
    loud = blocks[level(blocks) > -70]
    if not len(loud):
        return -99.0
    return float(level(loud[level(loud) > level(loud.mean()) - 10].mean()))


def true_peak(x):
    return float(20 * np.log10(np.abs(signal.resample_poly(x, 4, 1, axis=0)).max() + 1e-12))


# --------------------------------------------------------------- the beat
class Song:
    def __init__(self, x, bpm=None, start=None):
        self.x = x
        self.seconds = len(x) / SR
        self.warnings = []
        self.spectra()
        self.tempo(bpm)
        self.track()
        self.downbeat(start)
        self.describe()
        self.find_key()

    def spectra(self):
        mono = self.x.mean(1)
        size = 2048
        pad = np.pad(mono, (size // 2, size))
        frames = len(mono) // HOP
        window = np.hanning(size)
        freq = np.fft.rfftfreq(size, 1 / SR)
        edges = np.concatenate([[30, 70, 140, 260], np.geomspace(400, 15000, 25)])
        bands = [(freq >= a) & (freq < b) for a, b in zip(edges[:-1], edges[1:])]
        level = np.empty((frames, len(bands)), np.float32)
        for i in range(0, frames, 4000):
            index = np.arange(i, min(i + 4000, frames))[:, None] * HOP + np.arange(size)
            power = np.abs(np.fft.rfft(pad[index] * window, axis=1)) ** 2
            level[i : i + 4000] = np.stack([power[:, b].sum(1) for b in bands], 1)
        self.edges = edges
        self.band = 10 * np.log10(level + level.max() * 1e-7)
        rise = np.maximum(0, self.band[2:] - self.band[:-2])
        rise = np.vstack([np.zeros((1, rise.shape[1])), rise, np.zeros((1, rise.shape[1]))])
        low, high = rise[:, :3].mean(1), rise[:, 3:].mean(1)
        flat = lambda o: np.maximum(0, o - uniform_filter1d(o, int(0.6 * SR / HOP)))
        self.low, self.high = flat(low), flat(high)
        self.onset = self.low / (self.low.std() + 1e-9) + self.high / (self.high.std() + 1e-9)
        self.clap = flat(rise[:, 8:22].mean(1))
        self.rate = SR / HOP

    def tempo(self, bpm):
        if bpm is None:
            o = gaussian_filter1d(self.onset - self.onset.mean(), 2)
            size = 2 ** int(np.ceil(np.log2(2 * len(o))))
            auto = np.fft.irfft(np.abs(np.fft.rfft(o, size)) ** 2)[: int(9 * self.rate)]
            auto /= auto[0]
            tempi = np.arange(70, 180, 0.1)
            score = np.zeros(len(tempi))
            for k, w in ((1, 1.0), (2, 1.0), (4, 1.0), (8, 0.7), (0.5, 0.35)):
                score += w * np.interp(60 / tempi * k * self.rate, np.arange(len(auto)), auto)
            # Between a tempo and its double or half, dance music is near 120.
            score *= np.exp(-0.5 * (np.log2(tempi / 122) / 0.55) ** 2)
            bpm = tempi[score.argmax()]
        t = np.arange(len(self.onset)) / self.rate
        for span, step in ((0.012, 0.02), (0.0006, 0.001)):
            tempi = np.arange(bpm * (1 - span), bpm * (1 + span), step)
            wave = sum(np.abs(np.exp(-2j * np.pi * k * np.outer(tempi / 60, t)) @ self.onset) for k in (1, 2, 4))
            bpm = float(tempi[wave.argmax()])
        self.bpm = bpm

    def fold(self, curve, first, last, bins=96):
        """One average beat of a stretch of the song."""
        i = np.arange(max(0, int(first * self.rate)), min(len(curve), int(last * self.rate)))
        phase = (i / self.rate * self.bpm / 60) % 1
        total = np.bincount((phase * bins).astype(int) % bins, curve[i], bins)
        count = np.bincount((phase * bins).astype(int) % bins, minlength=bins)
        return gaussian_filter1d(total / np.maximum(count, 1), 1.5, mode="wrap")

    def track(self):
        """Where every beat is. A steady song gets a straight line; one that
        wanders gets a smooth curve through what was heard."""
        whole = self.fold(self.low / (self.low.std() + 1e-9) * 1.5 + self.onset, 0, self.seconds)
        phase = whole.argmax() / len(whole)
        beat = 60 / self.bpm
        shape = self.fold(self.onset, 0, self.seconds)
        shape = shape - shape.mean()
        centres, shifts, trust = np.arange(6, self.seconds - 6, 2.0), [], []
        for c in centres:
            here = self.fold(self.onset, c - 6, c + 6)
            here = here - here.mean()
            match = np.fft.irfft(np.fft.rfft(here) * np.conj(np.fft.rfft(shape)))
            lag = (np.arange(96) + 48) % 96 - 48
            match = np.where(np.abs(lag) <= 14, match, -np.inf)
            i = int(match.argmax())
            a, b, d = match[(i - 1) % 96], match[i], match[(i + 1) % 96]
            fine = 0.5 * (a - d) / (a - 2 * b + d) if np.isfinite(a + d) and a - 2 * b + d < 0 else 0
            shifts.append((lag[i] + np.clip(fine, -0.5, 0.5)) / 96 * beat)
            trust.append(max(0, b) / (np.linalg.norm(here) * np.linalg.norm(shape) + 1e-9))
        shifts, trust = np.array(shifts), np.array(trust) ** 2 + 1e-6
        slope, middle = np.polyfit(centres, shifts, 1, w=np.sqrt(trust)) if len(centres) > 3 else (0.0, 0.0)
        steady = np.abs(shifts - (slope * centres + middle))[trust > 0.25]
        drift = float(np.percentile(steady, 90)) if len(steady) else 0.0
        self.straight = drift < 0.012
        if self.straight:
            self.bpm /= 1 + slope
            beat = 60 / self.bpm
            origin = phase * 60 / (self.bpm * (1 + slope)) + middle
            curve = lambda n: origin + n * beat
        else:
            smooth = gaussian_filter1d(shifts * trust, 2.5) / gaussian_filter1d(trust, 2.5)
            self.warnings.append(f"the tempo wanders (up to {drift*1000:.0f} ms); every beat is moved onto the grid, listen to the result")
            curve = lambda n: phase * beat + n * beat + np.interp(phase * beat + n * beat, centres, smooth)
        # Now to the millisecond: where the attack of the average beat begins.
        env = np.sqrt(uniform_filter1d((signal.sosfilt(signal.butter(2, 35, "high", fs=SR, output="sos"), self.x.mean(1))) ** 2, 48)[::24])
        reach = np.arange(-60, 100)
        beats = np.arange(int(self.seconds / beat) - 1)
        at = np.array([curve(n) for n in beats])
        at = at[(at > 0.1) & (at < self.seconds - 0.1)]
        cut = env[np.round(at * SR / 24).astype(int)[:, None] + reach]
        jump = cut[:, 60:90].max(1) - cut[:, 30:55].mean(1)
        mean = cut[jump >= np.percentile(jump, 60)].mean(0)
        top = mean.max() if mean.argmax() > 40 else mean[40:].max()
        floor = mean[:50].min()
        rise = np.nonzero(mean > floor + 0.3 * (top - floor))[0]
        rise = rise[rise > 25]
        self.nudge = float(reach[rise[0]] * 24 / SR - 0.0015) if len(rise) and abs(reach[rise[0]]) < 50 else 0.0
        self.beat_at = lambda n: curve(n) + self.nudge
        self.beat = beat

    def chroma(self, times, length):
        """Which of the twelve notes sound in the `length` seconds after each time."""
        size = 16384
        window = np.hanning(size)
        freq = np.fft.rfftfreq(size, 1 / SR)
        use = (freq > 60) & (freq < 1800)
        note = np.round(69 + 12 * np.log2(freq[use] / 440)).astype(int) % 12
        off = np.abs((12 * np.log2(freq[use] / 440) + 0.5) % 1 - 0.5)
        mono = np.pad(self.x.mean(1), (0, size * 2))
        out = np.zeros((len(times), 12))
        for i, t in enumerate(times):
            for part in np.linspace(0, max(0, length - size / SR), max(1, int(length / 0.25))):
                a = max(0, int((t + part) * SR))
                piece = mono[a : a + size]
                if len(piece) < size:
                    continue
                m = np.sqrt(np.abs(np.fft.rfft(piece * window))[use]) * (off < 0.3)
                out[i] += np.bincount(note, m, 12)
        out -= out.min(1, keepdims=True)
        return out / (np.linalg.norm(out, axis=1, keepdims=True) + 1e-9)

    def downbeat(self, start):
        first = int(np.ceil(-self.beat_at(0) / self.beat - 0.12))
        beats = np.arange(first, int((self.seconds - self.beat_at(0)) / self.beat) - 1)
        times = np.array([self.beat_at(n) for n in beats])
        if start is not None:
            n = int(np.abs(times - start).argmin())
            if abs(times[n] - start) > 0.08:
                self.warnings.append(f"--start {start} is {abs(times[n]-start)*1000:.0f} ms away from the nearest beat, used {times[n]:.3f}")
            self.first = int(beats[n])
            self.sure = 1.0
            return
        notes = self.chroma(times, self.beat)
        two = notes[:-1] + notes[1:]
        change = np.zeros(len(beats))
        change[2:-1] = 1 - (two[2:] * two[:-2]).sum(1) / (np.linalg.norm(two[2:], axis=1) * np.linalg.norm(two[:-2], axis=1) + 1e-9)
        near = lambda curve: np.array([curve[max(0, int((t - 0.03) * self.rate)) : int((t + 0.05) * self.rate) + 1].max(initial=0) for t in times])
        clap, low = near(self.clap), near(self.low)
        loud = np.array([self.band[max(0, int(t * self.rate)) : int((t + self.beat) * self.rate) + 1].mean(0) for t in times])
        step = np.zeros(len(beats))
        for i in range(8, len(beats) - 8):
            step[i] = np.abs(loud[i : i + 8].mean(0) - loud[i - 8 : i].mean(0)).mean()
        peaks = np.where((step >= np.roll(step, 1)) & (step >= np.roll(step, -1)), step, 0)
        norm = lambda v: (v - v.mean()) / (v.std() + 1e-9)
        by = lambda v: np.array([v[(beats - p) % 4 == 0].mean() for p in range(4)])
        backbeat = by(clap)
        score = 1.2 * norm(by(change)) + 0.9 * norm(by(peaks**2)) + 0.3 * norm(by(low)) + 0.8 * norm(np.roll(backbeat, -1) + np.roll(backbeat, -3) - backbeat - np.roll(backbeat, -2))
        order = np.sort(score)[::-1]
        self.sure = float((order[0] - order[1]) / (np.ptp(score) + 1e-9))
        if self.sure < 0.15:
            self.warnings.append("not sure which beat is the first of the bar; check it by ear and pass --start if it is wrong")
        phase = int(score.argmax())
        self.first = int(beats[(beats - phase) % 4 == 0][0])

    def bar_at(self, bar):
        return self.beat_at(self.first + 4 * bar)

    def describe(self):
        self.bars = int((self.seconds - self.bar_at(0)) / (4 * self.beat) + 0.05)
        k = weighted(self.x)
        cut = lambda bar: slice(max(0, int(self.bar_at(bar) * SR)), max(0, int(self.bar_at(bar + 1) * SR)))
        power = np.array([(k[cut(b)] ** 2).mean() * 2 if len(k[cut(b)]) else 0 for b in range(self.bars)])
        self.loud = -0.691 + 10 * np.log10(power + 1e-9)
        frames = lambda b: slice(max(0, int(self.bar_at(b) * self.rate)), max(1, int(self.bar_at(b + 1) * self.rate)))
        energy = 10 ** (self.band / 10)
        self.bass = np.array([10 * np.log10(energy[frames(b), :3].mean() + 1e-9) for b in range(self.bars)])
        self.air = np.array([10 * np.log10(energy[frames(b), 18:].mean() + 1e-9) for b in range(self.bars)])
        self.busy = np.array([self.onset[frames(b)].mean() for b in range(self.bars)])
        level = lambda v: np.clip((v - np.percentile(v, 6)) / (np.percentile(v, 94) - np.percentile(v, 6) + 1e-9), 0, 1)
        self.energy = 0.45 * level(self.loud) + 0.25 * level(self.bass) + 0.2 * level(self.air) + 0.1 * level(self.busy)
        look = np.stack([level(self.loud), level(self.bass), level(self.air)], 1)
        new = np.zeros(self.bars)
        for b in range(4, self.bars - 3):
            new[b] = np.abs(look[b : b + 4].mean(0) - look[b - 4 : b].mean(0)).sum() + np.abs(look[b] - look[b - 1]).sum()
        self.phrase = int(np.argmax([(new[p::8] ** 2).sum() + 0.3 * (new[(p + 4) % 8 :: 8] ** 2).sum() for p in range(8)]))

    def find_key(self):
        """Counts the clear tones, and lets every tone speak for the notes it
        may be an overtone of, so the fifth and third above a chord count less."""
        size = 32768
        window = np.hanning(size)
        mono = self.x.mean(1)
        notes = np.zeros(12)
        for bar in np.nonzero(self.loud > self.loud.max() - 25)[0]:
            for part in (0, 0.5):
                a = max(0, int(self.bar_at(bar + part) * SR))
                if a + size > len(mono):
                    continue
                m = np.abs(np.fft.rfft(mono[a : a + size] * window))[: int(1500 * size / SR)]
                top = np.nonzero((m[1:-1] > m[:-2]) & (m[1:-1] >= m[2:]) & (m[1:-1] > 0.03 * m.max()))[0] + 1
                top = top[top > 60 * size / SR]
                l, c, r = (np.log(m[top + k] + 1e-12) for k in (-1, 0, 1))
                f = (top + 0.5 * (l - r) / (l - 2 * c + r - 1e-12)) * SR / size
                here = np.zeros(12)
                for n in range(1, 6):
                    pitch = 69 + 12 * np.log2(f / n / 440)
                    near = np.maximum(0, 1 - (2.2 * (pitch - np.round(pitch))) ** 2)
                    np.add.at(here, np.round(pitch).astype(int) % 12, np.sqrt(m[top]) * near * 0.55 ** (n - 1))
                notes += here / (here.max() + 1e-9)
        # Pop leans on the notes of the scale more evenly than the classical
        # profiles say, and a note outside the scale counts against a key.
        major = np.array([5.0, 0.0, 3.5, 0.0, 4.5, 4.0, 0.0, 4.5, 0.0, 3.5, 0.0, 3.0])
        minor = np.array([5.0, 0.0, 3.0, 4.5, 0.0, 4.0, 0.0, 4.5, 3.5, 0.0, 4.0, 0.0])
        # A major key and its relative minor share every note; on a near tie the
        # major one is named. The small sounds come out the same.
        scores = sorted(((np.corrcoef(np.roll(shape, t), notes)[0, 1] + (0.05 if mode == "major" else 0), t, mode) for t in range(12) for mode, shape in (("major", major), ("minor", minor))), reverse=True)
        best, runner = scores[0], scores[1]
        self.key = {"tonic": NAMES[best[1]], "mode": best[2]}
        family = lambda t, mode: (t + 3) % 12 if mode == "minor" else t
        if best[0] - runner[0] < 0.03 and family(*best[1:]) != family(*runner[1:]):
            self.warnings.append(f"the key is {NAMES[best[1]]} {best[2]} or {NAMES[runner[1]]} {runner[2]}; the small sounds use notes of the first")


# ------------------------------------------------------------ the passages
def choose(song, wanted):
    """Passages as {name: (first bar, bars)}."""
    e, loud, p, n = song.energy, song.loud, song.phrase, song.bars
    heard = loud > np.percentile(loud, 90) - 24
    grid = lambda length, every: [s for s in range(p % every, n - length + 1, every) if heard[s : s + length].all()]
    mean = lambda s, length: e[s : s + length].mean()
    if not grid(8, 4):
        fail("no eight whole bars found; is the tempo right? Try --bpm and --start")
    out = {}

    def drop_score(s, length):
        before = e[max(0, s - 2) : s].min() if s else e[s]
        return mean(s, length) - 0.5 * e[s : s + length].std() + 0.25 * max(0, e[s : s + 2].mean() - before) - 0.0004 * s

    longs = [s for s in grid(16, 8) if e[s : s + 16].min() > 0.8 * mean(s, 16)]
    best8 = max(grid(8, 8) or grid(8, 4), key=lambda s: drop_score(s, 8))
    best16 = max(longs, key=lambda s: drop_score(s, 16)) if longs else None
    out["drop"] = (best16, 16) if best16 is not None and drop_score(best16, 16) > drop_score(best8, 8) - 0.08 else (best8, 8)
    used = lambda s, length: any(s < a + b and a < s + length for a, b in out.values())

    s = out["drop"][0]
    rise = lambda a: np.polyfit(np.arange(8), song.air[a : a + 8], 1)[0] + (6 if e[a + 8 : a + 10].mean() > mean(a, 8) + 0.08 else 0)
    ends = [a for a in grid(8, 4) if a + 10 <= n and not used(a, 8)]
    if s >= 8 and heard[s - 8 : s].all() and mean(s - 8, 8) < mean(s, 8):
        out["build"] = (s - 8, 8)
    elif ends:
        out["build"] = (max(ends, key=rise), 8)

    early = [a for a in grid(8, 4) if not used(a, 8)]
    if early:
        out["intro"] = (early[0], 8)
    middle = float(np.median(e[heard]))
    calm = float(np.percentile(e[heard], 25))
    goal = min(max(0.55 * mean(*out["drop"]) + 0.1, calm), 0.7)
    for length in (16, 8):
        options = [a for a in grid(length, 4) if not used(a, length)]
        if options:
            cost = lambda a: abs(mean(a, length) - goal) + 0.6 * e[a : a + length].std() + (0.08 if a > s else 0) + (0.05 if (a - p) % 8 else 0)
            best = min(options, key=cost)
            if length == 8 or cost(best) < 0.3:
                out["verse"] = (best, length)
                break
    quiet = [a for a in grid(8, 4) if not used(a, 8)]
    if quiet:
        best = min(quiet, key=lambda a: mean(a, 8) + 0.5 * e[a : a + 8].std() + (0.05 if (a - p) % 8 else 0) + (0.15 if a + 10 > n else 0))
        if mean(best, 8) < max(middle, mean(*out["verse"]) if "verse" in out else 1):
            out["soft"] = (best, 8)
    for name, place in wanted.items():
        if place[0] < 0 or place[0] + place[1] > n:
            fail(f"--use {name}={place[0]}:{place[1]} is outside the song's {n} bars")
        out[name] = place
    return out


STAND_IN = {"build": ("verse", "drop"), "intro": ("soft", "verse", "drop"), "verse": ("intro", "drop"), "soft": ("intro", "verse", "drop"), "outro": ("drop",)}


def scenes(passages):
    """Scenes whose passage was not found play the nearest thing there is."""
    def one(name):
        for other in (name, *STAND_IN.get(name, ())):
            if other in passages:
                return other
        return "drop"

    out = {}
    for scene, plan in SCENES.items():
        play = list(dict.fromkeys(one(name) for name in plan["play"]))
        if scene == "get" and "outro" in passages:
            play = ["outro"]
        out[scene] = {**plan, "play": play}
    return out


# ------------------------------------------------------------ cutting
def cubic(x4, at):
    """Reads the four times oversampled song between its samples."""
    i = np.floor(at).astype(int)
    f = (at - i)[:, None]
    a, b, c, d = (x4[np.clip(i + k, 0, len(x4) - 1)] for k in (-1, 0, 1, 2))
    y = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
    y[(at < 0) | (at > len(x4) - 1)] = 0
    return y


def novelty(x, at, reach=960):
    """How much the sound changes at a sample: 20 ms after against 20 ms before."""
    look = lambda a: np.log10(np.abs(np.fft.rfft(x[a : a + reach].mean(1) * np.hanning(reach)))[2:300] + 1e-3)
    return float(np.sqrt(np.mean((look(at) - look(at - reach)) ** 2)))


def loop(piece, lead, body):
    """Closes a loop: its end melts into what the song played just before its
    beginning, so the end leads into the first beat as the song itself does.
    Returns the lead-in, the loop and the length of the melt in seconds."""
    x = piece[lead : lead + body].copy()
    before = piece[:lead].copy()
    rms = lambda v: float(np.sqrt((v**2).mean())) + 1e-9
    if rms(before[-2400:]) < 0.5 * rms(x[-2400:]):
        # The song starts here, or something much quieter comes before:
        # nothing to melt into. The loop's own end is the lead-in, with the
        # edge taken off.
        x[-288:] *= np.cos(np.linspace(0, np.pi / 2, 288))[:, None]
        return x[-lead:].copy(), x, 0.006
    bars = [novelty(x, b) for b in np.linspace(0, body, 9).astype(int)[1:-1]]
    same_as_before = int(SHARED * SR)
    best = None
    for seconds in (0.03, 0.06, 0.12, 0.24):
        n = min(int(seconds * SR), lead - same_as_before)
        t = np.linspace(0, 1, n)
        up, down = np.sin(t * np.pi / 2), np.cos(t * np.pi / 2)
        here = slice(-n - same_as_before, -same_as_before)
        a, b = x[here], before[here]
        same = float((a * b).sum() / (np.sqrt((a**2).sum() * (b**2).sum()) + 1e-9))
        even = 1 / np.sqrt(1 + 2 * up * down * max(0, same))
        y = x.copy()
        y[here] = a * (down * even)[:, None] + b * (up * even)[:, None]
        y[-same_as_before:] = before[-same_as_before:]
        seam = novelty(np.vstack([y[-4096:], y[:4096]]), 4096)
        cost = max(0, seam - float(np.median(bars))) + 0.3 * seconds
        if best is None or cost < best[0]:
            best = (cost, y, seconds)
    return before, best[1], best[2]


def corner(x, at):
    """The sharpest corner within 1 ms of a sample: a click is one."""
    return float(np.abs(np.diff(x[at - 48 : at + 48], 3, axis=0)).max())


def jump(x, start, length):
    """Samples before the bar line where the two copies agree best."""
    early = np.arange(480, int(SHARED * SR) - 60)
    apart = np.abs(x[start + length - early] - x[start - early]).max(1)
    steeper = np.abs((x[start + length - early] - x[start + length - early - 1]) - (x[start - early] - x[start - early - 1])).max(1)
    return int(early[(apart + steeper).argmin()])


def seam(x, start, length):
    """Measures a decoded loop where it jumps back, against the 200 ms before
    the jump and against the same moment in the file, which was never cut."""
    twice = np.vstack([x[start : start + length], x[start : start + length]])
    own = [corner(twice, b) for b in range(length - 9600, length - 96, 96)] + [corner(x, start)]
    steps = np.abs(np.diff(twice[length - 9600 : length - 1], axis=0)).max(1)
    level = lambda a, b: 10 * np.log10((twice[a:b] ** 2).mean() + 1e-9)
    bars = [level(b - 480, b + 480) - level(b - 4800, b - 480) for b in np.linspace(0, length, 17).astype(int)[1:-1]]
    return {
        "step": float(np.abs(twice[length] - twice[length - 1]).max()), "usual": float(np.percentile(steps, 99)),
        "corner": corner(twice, length) / (max(own) + 1e-9),
        "gap": min(0.0, level(length - 480, length + 480) - level(length - 4800, length - 480) - min(bars)),
    }


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("song", type=Path)
    ask.add_argument("folder", type=Path)
    ask.add_argument("--bpm", type=float, help="the tempo, when the one found is wrong")
    ask.add_argument("--start", type=float, help="seconds of any first beat of a bar, when the one found is wrong")
    ask.add_argument("--use", action="append", default=[], metavar="NAME=BAR:BARS", help="a passage by hand, e.g. drop=32:16 (names: intro build verse drop soft outro)")
    ask.add_argument("--dry", action="store_true", help="only report, write nothing")
    args = ask.parse_args()
    wanted = {}
    for text in args.use:
        try:
            name, place = text.split("=")
            bar, bars = (int(v) for v in place.split(":"))
        except ValueError:
            fail(f"cannot read --use {text}")
        if name not in BELOW or bars not in (4, 8, 16):
            fail(f"--use {text}: the name is one of {', '.join(BELOW)}, the length 4, 8 or 16 bars")
        wanted[name] = (bar, bars)

    x = decode(args.song)
    if not 30 < len(x) / SR < 900:
        fail(f"the song is {len(x)/SR:.0f} seconds long; 2 to 4 minutes is what this expects")
    song = Song(x, args.bpm, args.start)
    passages = choose(song, wanted)

    # An exact number of samples per beat, so every loop and every change of
    # passage falls on a whole sample.
    unit = int(round(song.beat * SR))
    lead, tail = unit, int(0.12 * SR)
    length = lambda plan: MARK * 2.5 + sum((bars * 4 + 1) * unit / SR + 0.2 for _, bars in plan.values())
    for name in ("verse", "soft", "outro", "drop"):
        if length(passages) * 112000 / 8 > BUDGET and passages.get(name, (0, 0))[1] == 16 and name not in wanted:
            passages[name] = (passages[name][0], 8)
    kbps = min(128, int(BUDGET * 8 / length(passages) / 1000))
    if kbps < 96:
        fail("the passages do not fit in 2 MB; ask for shorter ones with --use")

    print(f"{args.song.name}: {song.seconds:.1f} s, {song.bpm:.3f} BPM{'' if song.straight else ' (wandering)'}, first downbeat {song.bar_at(0):.3f} s (certainty {song.sure:.2f}), "
          f"{song.bars} bars, {song.key['tonic']} {song.key['mode']}, {lufs(x):.1f} LUFS")
    name_of = lambda bar: "/".join(n for n, (a, b) in passages.items() if a <= bar < a + b)
    print("\n  bar  seconds   LUFS  energy")
    for bar in range(song.phrase % 4, song.bars, 4):
        here = slice(bar, min(bar + 4, song.bars))
        print(f"  {bar:3d} {song.bar_at(bar):8.2f} {song.loud[here].mean():6.1f}  {'#' * int(round(song.energy[here].mean() * 24)):24} {name_of(bar)}")

    quad = signal.resample_poly(np.vstack([x, np.zeros((64, 2))]), 4, 1, axis=0)
    pulse = np.exp(-0.5 * (np.arange(-60, 61) / 7.0) ** 2) * 0.5
    head = np.zeros((int(MARK * 2.5 * SR), 2))
    head[int(MARK * SR) - 60 : int(MARK * SR) + 61] += pulse[:, None]
    parts, table, at = [head], {}, len(head)
    for name, (bar, bars) in passages.items():
        body = bars * 4 * unit
        beats = song.first + bar * 4 + np.arange(-lead, body) / unit
        whole = np.arange(np.floor(beats[0]) - 1, np.ceil(beats[-1]) + 2)
        source = np.interp(beats, whole, np.array([song.beat_at(n) for n in whole]))
        piece = cubic(quad, source * SR * 4)
        begin, ring, melt = loop(piece, lead, body)
        end = piece[lead : lead + tail] * np.cos(np.linspace(0, np.pi / 2, tail))[:, None] ** 0.5
        begin[:480] *= np.linspace(0, 1, 480)[:, None]
        parts += [begin, ring, end, np.zeros((int(0.2 * SR) - tail, 2))]
        table[name] = {"at": at + lead, "body": body, "bar": bar, "bars": bars, "melt": melt, "phase": (bar - song.phrase) % 8}
        at += lead + body + int(0.2 * SR)
    out = np.vstack(parts)
    out[len(head) :] *= 10 ** ((-1.6 - true_peak(out[len(head) :])) / 20)

    args.folder.mkdir(parents=True, exist_ok=True)
    path = args.folder / "homepage.mp3"
    if args.dry:
        path = Path("/dev/shm" if Path("/dev/shm").is_dir() else ".") / "homepage-dry.mp3"
    encode(out, path, kbps)
    back = decode(path)
    size = path.stat().st_size
    print(f"\n{path.name}: {size/1e6:.2f} MB, {kbps} kbit/s, {len(back)/SR:.1f} s, true peak {true_peak(back):.1f} dB")
    if size > 2_000_000:
        fail("the MP3 is over 2 MB")
    late = int(back[: len(head)].mean(1).argmax()) - int(MARK * SR)
    drop = lufs(back[table["drop"]["at"] + late :][: table["drop"]["body"]])
    print(f"mark {late:+d} samples\n\n  passage  bars        start    LUFS  plays at  melt   seam step/usual  corner  gap")
    bad = False
    done = {}
    for name, p in table.items():
        cut = back[p["at"] + late : p["at"] + late + p["body"]]
        own = lufs(cut)
        plays = TARGET - min(BELOW[name], max(0.0, drop - own)) if name != "drop" else TARGET
        wrap = jump(back, p["at"] + late, p["body"])
        m = seam(back, p["at"] + late - wrap, p["body"])
        wrong = m["corner"] > 1.25 or m["gap"] < -9
        bad |= wrong
        done[name] = {
            "start": round(p["at"] / SR, 6), "length": round(p["body"] / SR, 6), "bars": p["bars"], "phase": p["phase"],
            "wrap": round(wrap / SR, 6), "gain": round(10 ** ((plays - own) / 20), 4),
            "from": {"bar": p["bar"], "seconds": round(song.bar_at(p["bar"]), 3)},
        }
        print(f"  {name:8} {p['bar']:3d}+{p['bars']:<3d} {p['at']/SR:9.3f}  {own:6.1f}  {plays:6.1f}  {p['melt']*1000:4.0f} ms  {m['step']:.4f}/{m['usual']:.4f}  {m['corner']:5.2f}  {m['gap']:+.1f} dB{'   CLICK' if wrong else ''}")
    for text in song.warnings:
        print("  note:", text)
    if args.dry:
        path.unlink()
        return
    data = {
        "file": f"homepage.mp3?v={hashlib.sha256(path.read_bytes()).hexdigest()[:8]}",
        "bpm": round(60 * SR / unit, 4), "beat": unit / SR, "sampleRate": SR, "mark": MARK, "lead": round(lead / SR, 6),
        "song": {"bpm": round(song.bpm, 3), "firstDownbeat": round(song.bar_at(0), 3), "bars": song.bars},
        "key": song.key, "loudness": TARGET, "passages": done, "scenes": scenes(passages),
    }
    (args.folder / "homepage.json").write_text(json.dumps(data, indent=1) + "\n")
    print(f"\nwrote {path} and {args.folder / 'homepage.json'}")
    if bad:
        fail("a loop clicks at its seam; choose that passage by hand with --use")


if __name__ == "__main__":
    main()
