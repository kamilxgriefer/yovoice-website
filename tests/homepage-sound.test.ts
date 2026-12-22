import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, test } from "node:test";

import { MUSIC } from "../src/components/sound/music.ts";
import { endAfter, entryBar, fall, following, nextBar, scale, wanted, type Cue, type Track } from "../src/components/sound/player-score.ts";
import { findMark } from "../src/components/sound/player-track.ts";

const root = new URL("../", import.meta.url);
const text = (path: string) => readFileSync(new URL(path, root), "utf8");
// Until the owner's song is in public/audio, the timing is checked on the
// numbers of the song the player was built with.
const track = JSON.parse(text(MUSIC ? "public/audio/homepage.json" : "tests/fixtures/homepage-track.json")) as Track;
const mp3 = MUSIC ? readFileSync(new URL("public/audio/homepage.mp3", root)) : Buffer.alloc(0);
const bar = track.beat * 4;
const close = (a: number, b: number, by = 1e-6) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);

/** Seconds of an MPEG-1 layer III file, counted frame by frame. */
function seconds(file: Buffer) {
  const bitrates = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
  const rates = [44100, 48000, 32000];
  let at = 0;
  let total = 0;
  while (at + 4 <= file.length) {
    assert.equal(file.readUInt16BE(at) & 0xfffe, 0xfffa, `an MP3 frame at byte ${at}`);
    const rate = rates[(file[at + 2] >> 2) & 3];
    const size = Math.floor((144000 * bitrates[file[at + 2] >> 4]) / rate) + ((file[at + 2] >> 1) & 1);
    total += 1152 / rate;
    at += size;
  }
  return total;
}

test("the knob is shown only when the site has its song, and no stand-in is left behind", () => {
  for (const file of ["homepage.mp3", "homepage.json"]) assert.equal(existsSync(new URL(`public/audio/${file}`, root)), MUSIC, file);
  assert.match(text("src/components/sound/sound-deck.tsx"), /\{MUSIC \? \(/);
});

describe("the prepared track", { skip: !MUSIC && "the site waits for the owner's song" }, () => {
  test("is one MP3 under 2 MB, named by its contents", () => {
    assert.ok(mp3.length < 2_000_000, `${mp3.length} bytes`);
    const hash = createHash("sha256").update(mp3).digest("hex").slice(0, 8);
    assert.equal(track.file, `homepage.mp3?v=${hash}`, "run tools/prepare-homepage-track.py; the two files belong together");
  });

  test("a beat is a whole number of samples, a passage a whole number of bars", () => {
    assert.equal(track.sampleRate, 48000);
    close(track.beat * track.sampleRate, Math.round(track.beat * track.sampleRate));
    close(track.bpm, 60 / track.beat, 1e-3);
    for (const [name, passage] of Object.entries(track.passages)) {
      assert.ok([4, 8, 16].includes(passage.bars), name);
      close(passage.length, passage.bars * bar, 2e-6);
      assert.ok(passage.wrap >= 0.01 && passage.wrap < 0.04, `${name} jumps back just before its bar line`);
      assert.ok(passage.gain > 0 && passage.gain <= 2, `${name} plays at ${passage.gain}`);
    }
  });

  test("passages lie inside the file, each with its lead-in, and do not touch", () => {
    const length = seconds(mp3);
    let free = track.mark + 0.1;
    for (const [name, { start, length: long }] of Object.entries(track.passages).sort((a, b) => a[1].start - b[1].start)) {
      assert.ok(start - track.lead >= free - 1e-6, `${name} has room for its lead-in`);
      free = start + long + 0.1;
    }
    assert.ok(free <= length, `${free} s of ${length} s`);
  });

  test("every scene has something to play", () => {
    const scenes = text("src/lib/pulse.ts").match(/export type Scene = ([^;]+);/)![1].match(/\w+/g)!;
    assert.deepEqual(Object.keys(track.scenes).sort(), scenes.sort());
    for (const [scene, plan] of Object.entries(track.scenes)) {
      assert.ok(plan.play.length > 0, scene);
      for (const name of plan.play) assert.ok(track.passages[name], `${scene} plays ${name}`);
    }
    assert.ok(track.scenes.page.level! < 1, "other pages are softer");
  });
});

describe("the score", () => {
  const grid = { origin: 10, beat: 0.5 };
  const cue = (name: string, at: number, entry = 0): Cue => ({ name, at, entry });
  const passage = (bars: number, phase = 0) => ({ start: 1, length: bars * 2, bars, phase, wrap: 0.03, gain: 1 });
  const song = {
    beat: 0.5,
    passages: { intro: passage(8), verse: passage(16), build: passage(8), drop: passage(16), bridge: passage(8, 4) },
  } as unknown as Track;

  test("a change lands on the next bar line that leaves time to prepare it", () => {
    assert.equal(nextBar(10.1, grid, 0.12), 12);
    assert.equal(nextBar(11.87, grid, 0.12), 12);
    assert.equal(nextBar(11.9, grid, 0.12), 14);
    assert.equal(nextBar(12, grid, 0), 12, "a bar line that is now counts as now");
    assert.equal(nextBar(9, grid, 0.12), 10, "never before the music starts");
  });

  test("the beat jumps to 1 and falls until the next one", () => {
    assert.equal(fall(4), 1);
    close(fall(4.5), Math.exp(-1.6));
    assert.ok(fall(4.999) < 0.05);
  });

  test("the next passage goes on at the same bar of the harmony, a drop at its first", () => {
    assert.equal(entryBar(song, cue("intro", 10), "verse", 16), 3);
    assert.equal(entryBar(song, cue("verse", 10), "intro", 32), 3, "bar 11 of 16 is bar 3 of 8");
    assert.equal(entryBar(song, cue("verse", 10, 2), "intro", 12), 3, "counted from where it came in");
    assert.equal(entryBar(song, cue("intro", 10), "bridge", 12), 5, "a passage cut four bars into a phrase");
    assert.equal(entryBar(song, cue("intro", 10), "drop", 16), 0);
    assert.equal(entryBar(song, cue("verse", 10), "build", 16), 0);
  });

  test("a passage knows when it ends, also after going round", () => {
    assert.equal(endAfter(cue("intro", 10), song.passages.intro, 11, 0.5), 26);
    assert.equal(endAfter(cue("intro", 10), song.passages.intro, 27, 0.5), 42);
    assert.equal(endAfter(cue("intro", 10, 3), song.passages.intro, 11, 0.5), 20);
  });

  test("a scene keeps what already fits it, and plays its passages in turn", () => {
    assert.equal(wanted({ play: ["build", "drop"] }, null), "build");
    assert.equal(wanted({ play: ["build", "drop"] }, "drop"), "drop");
    assert.equal(wanted({ play: ["verse"] }, "drop"), "verse");
    assert.equal(following({ play: ["build", "drop"] }, "build"), "drop");
    assert.equal(following({ play: ["build", "drop"] }, "drop"), "build");
    assert.equal(following({ play: ["verse"] }, "verse"), null, "one passage loops on its own");
  });

  test("the small sounds use the key of the song", () => {
    const d = scale({ tonic: "D", mode: "major" });
    close(d(0), 293.66, 0.01);
    close(d(5), d(0) * 2, 0.01);
    close(d(3), 440, 0.01);
    close(scale({ tonic: "B", mode: "minor" })(0), 246.94, 0.01);
  });
});

test("the silence a decoder adds is found by the pulse in front of the music", () => {
  const samples = new Float32Array(48000);
  samples[4800 + 1105] = 0.5;
  samples[20000] = 1;
  const audio = { sampleRate: 48000, length: samples.length, getChannelData: () => samples } as unknown as AudioBuffer;
  close(findMark(audio) - track.mark, 1105 / 48000);
});

test("nothing of the sound is loaded with the page", () => {
  const files = readdirSync(new URL("src/", root), { recursive: true, encoding: "utf8" }).filter((path) => /\.tsx?$/.test(path) && !path.includes("sound/player"));
  for (const path of files) {
    const source = text(`src/${path}`);
    assert.doesNotMatch(source, /import (?!type)[^;]*from "[^"]*sound\/player(?:-track|-moments|-score)?"/, `${path} may only import the player when it is pressed`);
    assert.doesNotMatch(source, /homepage\.mp3|homepage\.json/, path);
  }
});
