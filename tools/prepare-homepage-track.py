"""Prepares a finished song for the site's player. How to use: homepage-track.md

    python3 tools/prepare-homepage-track.py song.mp3 --title "Name of the Song" [--bpm 124] [--start 0.35] [--dry]

Measures tempo, first downbeat, key and loudness, takes every tag, picture and
lyric out of the file without touching the music (no second encoding), and
writes public/audio/homepage.mp3 and src/components/sound/song.json.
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
TARGET = -17.0  # LUFS of the open song at the deck's normal volume; the start of the page plays it 1 dB lower
AUDIBLE = 0.02  # the first sound of the song is where both channels together pass this
NAMES = ("C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B")
SITE = Path(__file__).resolve().parent.parent


def fail(text):
    sys.exit(f"prepare-homepage-track: {text}")


# ------------------------------------------------------------------- file
def frames(data):
    """The MP3 frames of a file and nothing else: tags stand before and behind
    them. Returns the bytes and how many frames there are."""
    at = 0
    while data[at : at + 3] == b"ID3":
        size = data[at + 6 : at + 10]
        at += 10 + (size[0] << 21 | size[1] << 14 | size[2] << 7 | size[3])
    first, count = at, 0
    kbps = (0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320)
    while at + 4 <= len(data) and data[at] == 0xFF and data[at + 1] & 0xFE == 0xFA and data[at + 2] >> 4 < 15:
        rate = (44100, 48000, 32000, 0)[data[at + 2] >> 2 & 3]
        if not rate:
            break
        at += 144000 * kbps[data[at + 2] >> 4] // rate + (data[at + 2] >> 1 & 1)
        count += 1
    if count < 1000 or at > len(data):
        fail("this is not a whole MP3 (MPEG-1, layer III); make one with: ffmpeg -i song.wav -map 0:a -c:a libmp3lame -q:a 2 song.mp3")
    return data[first:at], count


def decode(data):
    run = subprocess.run(["ffmpeg", "-v", "error", "-f", "mp3", "-i", "-", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], input=data, capture_output=True)
    if run.returncode or not run.stdout:
        fail(f"ffmpeg cannot read the song: {run.stderr.decode(errors='replace').strip()[:300]}")
    return np.frombuffer(run.stdout, np.float32).reshape(-1, 2).astype(np.float64)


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
        self.bars = int((self.seconds - self.bar_at(0)) / (4 * self.beat) + 0.05)
        k = weighted(x) ** 2
        cut = lambda bar: slice(max(0, int(self.bar_at(bar) * SR)), int(self.bar_at(bar + 1) * SR))
        self.loud = -0.691 + 10 * np.log10([k[cut(b)].mean() * 2 + 1e-9 for b in range(self.bars)])
        self.find_key()

    def spectra(self):
        mono = self.x.mean(1)
        size = 2048
        pad = np.pad(mono, (size // 2, size))
        count = len(mono) // HOP
        window = np.hanning(size)
        freq = np.fft.rfftfreq(size, 1 / SR)
        edges = np.concatenate([[30, 70, 140, 260], np.geomspace(400, 15000, 25)])
        bands = [(freq >= a) & (freq < b) for a, b in zip(edges[:-1], edges[1:])]
        level = np.empty((count, len(bands)), np.float32)
        for i in range(0, count, 4000):
            index = np.arange(i, min(i + 4000, count))[:, None] * HOP + np.arange(size)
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
        """Where the beats are: a straight line through the whole song. The
        player counts bars from it, so a song that wanders is refused."""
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
            shifts.append(lag[i] / 96 * beat)
            trust.append(max(0, match[i]) / (np.linalg.norm(here) * np.linalg.norm(shape) + 1e-9))
        shifts, trust = np.array(shifts), np.array(trust) ** 2 + 1e-6
        slope, middle = np.polyfit(centres, shifts, 1, w=np.sqrt(trust))
        steady = np.abs(shifts - (slope * centres + middle))[trust > 0.25]
        self.drift = float(np.percentile(steady, 90)) if len(steady) else 0.0
        if self.drift > 0.02:
            fail(f"the tempo wanders by up to {self.drift*1000:.0f} ms; the site can only follow a song with a steady beat")
        self.bpm /= 1 + slope
        self.beat = 60 / self.bpm
        curve = phase * beat + middle + np.arange(int(self.seconds / self.beat) - 1) * self.beat
        # Now to the millisecond: where the attack of the average beat begins.
        env = np.sqrt(uniform_filter1d(signal.sosfilt(signal.butter(2, 35, "high", fs=SR, output="sos"), self.x.mean(1)) ** 2, 48)[::24])
        reach = np.arange(-60, 100)
        at = curve[(curve > 0.1) & (curve < self.seconds - 0.1)]
        cut = env[np.round(at * SR / 24).astype(int)[:, None] + reach]
        jump = cut[:, 60:90].max(1) - cut[:, 30:55].mean(1)
        mean = cut[jump >= np.percentile(jump, 60)].mean(0)
        top = mean.max() if mean.argmax() > 40 else mean[40:].max()
        floor = mean[:50].min()
        rise = np.nonzero(mean > floor + 0.3 * (top - floor))[0]
        rise = rise[rise > 25]
        nudge = float(reach[rise[0]] * 24 / SR - 0.0015) if len(rise) and abs(reach[rise[0]]) < 50 else 0.0
        self.beat_at = lambda n: curve[0] + n * self.beat + nudge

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


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("song", type=Path)
    ask.add_argument("--title", help="as the site shows it; needed unless --dry")
    ask.add_argument("--bpm", type=float, help="the tempo, when the one found is wrong")
    ask.add_argument("--start", type=float, help="seconds of any first beat of a bar, when the one found is wrong")
    ask.add_argument("--dry", action="store_true", help="only report, write nothing")
    args = ask.parse_args()
    if not (args.title or args.dry):
        fail("say what the song is called: --title")

    whole = args.song.read_bytes()
    data, count = frames(whole)
    x = decode(data)
    if not 30 < len(x) / SR < 900:
        fail(f"the song is {len(x)/SR:.0f} seconds long; 2 to 4 minutes is what this expects")
    song = Song(x, args.bpm, args.start)
    own, peak = lufs(x), true_peak(x)
    # The player learns from this sound how late a browser's decoder is.
    mono = np.abs(x.mean(1))
    heard = int(np.argmax(mono > AUDIBLE))
    if heard - int(np.argmax(mono > AUDIBLE / 4)) > 0.01 * SR:
        song.warnings.append("the song fades in, so its first sound is a poor mark; check that the lights still fall on the beat in every browser")

    print(f"{song.seconds:.1f} s, {song.bpm:.3f} BPM (steady within {song.drift*1000:.0f} ms), first downbeat {song.bar_at(0):.3f} s (certainty {song.sure:.2f}), first sound {heard/SR:.4f} s, "
          f"{song.bars} bars, {song.key['tonic']} {song.key['mode']}, {own:.1f} LUFS, true peak {peak:.1f} dB")
    print(f"{len(data)/1e6:.2f} MB of music in {count} frames, {len(whole)-len(data)} bytes of tags and pictures left out\n\n  bar  seconds   LUFS")
    for bar in range(0, song.bars, 4):
        level = song.loud[bar : bar + 4].mean()
        print(f"  {bar:3d} {song.bar_at(bar):8.2f} {level:6.1f}  {'#' * max(0, int(2 * (level + 30)))}")
    for text in song.warnings:
        print("  note:", text)
    if args.dry:
        return
    (SITE / "public/audio").mkdir(exist_ok=True)
    (SITE / "public/audio/homepage.mp3").write_bytes(data)
    (SITE / "src/components/sound/song.json").write_text(json.dumps({
        "file": f"/audio/homepage.mp3?v={hashlib.sha256(data).hexdigest()[:8]}", "title": args.title,
        "seconds": round(song.seconds, 3), "beat": round(song.beat, 6), "downbeat": round(song.bar_at(0), 4),
        "sound": {"at": round(heard / SR, 4), "level": AUDIBLE}, "key": song.key,
        # At the top of the deck's volume (2.4 dB more) the peaks still fit.
        "gain": round(10 ** (min(TARGET - own, -2.9 - peak) / 20), 4),
    }, indent=2) + "\n")
    print("\nwrote public/audio/homepage.mp3 and src/components/sound/song.json")


if __name__ == "__main__":
    main()
