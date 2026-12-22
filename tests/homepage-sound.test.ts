import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { describe, test } from "node:test";

import { COLUMNS, ROWS, compose, spell, type DisplayFrame } from "../src/components/sound/dot-display.ts";
import { ROOMS, Steady, breath, fall, next, scale, type Song } from "../src/components/sound/player-score.ts";

const root = new URL("../", import.meta.url);
const text = (path: string) => readFileSync(new URL(path, root), "utf8");
const song = JSON.parse(text("src/components/sound/song.json")) as Song;
const mp3 = readFileSync(new URL("public/audio/homepage.mp3", root));
const close = (a: number, b: number, by = 1e-6) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);

/** Walks an MPEG-1 layer III file frame by frame; anything that is not music fails. */
function seconds(file: Buffer) {
  const bitrates = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
  const rates = [44100, 48000, 32000];
  let at = 0;
  let total = 0;
  while (at < file.length) {
    assert.equal(file.readUInt16BE(at) & 0xfffe, 0xfffa, `an MP3 frame at byte ${at}`);
    const rate = rates[(file[at + 2] >> 2) & 3];
    total += 1152 / rate;
    at += Math.floor((144000 * bitrates[file[at + 2] >> 4]) / rate) + ((file[at + 2] >> 1) & 1);
  }
  return total;
}

describe("the song", () => {
  test("is music from the first byte to the last: no tags, no picture, no lyrics", () => {
    // The first frame holds no sound, and an encoder adds a little silence.
    const long = seconds(mp3) - song.seconds;
    assert.ok(long >= 0 && long < 0.1, `${long} s more than song.json says`);
  });

  test("is named by its contents, so it may be kept for a year", async () => {
    const hash = createHash("sha256").update(mp3).digest("hex").slice(0, 8);
    assert.equal(song.file, `/audio/homepage.mp3?v=${hash}`, "run tools/prepare-homepage-track.py; the two files belong together");
    const config = (await import("../next.config.ts")).default;
    const rule = (await config.headers!()).find(({ source }) => source.startsWith("/audio/"));
    assert.equal(rule?.source, "/audio/homepage.mp3");
    assert.deepEqual(rule.has, [{ type: "query", key: "v" }], "only the address with the mark of its contents");
    assert.deepEqual(rule.headers, [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }]);
  });

  test("the numbers fit each other", () => {
    assert.ok(song.beat > 0.3 && song.beat < 0.9);
    assert.ok(song.downbeat >= 0 && song.downbeat < song.beat * 4);
    assert.ok(song.sound.at > 0.02, "a moment of silence in front, so the first sound can be told apart");
    assert.ok(song.gain > 0.1 && song.gain < 2);
  });
});

describe("the score", () => {
  const plain = { ...song, beat: 0.5, downbeat: 0.2, seconds: 59.7 };

  test("a change lands on the next bar line that leaves time for it, counted from where the song began", () => {
    close(next(10.1, 10, plain, 4, 0.1), 10.2);
    close(next(10.15, 10, plain, 4, 0.1), 12.2);
    close(next(10.2, 10, plain, 4, 0), 10.2);
    close(next(10.21, 10, plain, 1, 0.01), 10.7);
  });

  test("after its last bar comes one silent bar, and the song starts over in time", () => {
    // 59.7 s: the last bar began at 58.2 and ends at 60.2, the silent one at 62.2; the first beat is 0.2 in.
    close(breath(plain), 62 - 59.7);
    const bars = (song.seconds + breath(song)) / (song.beat * 4);
    close(bars, Math.round(bars), 1e-6);
    assert.ok(breath(song) >= song.beat * 4 - song.downbeat && breath(song) < song.beat * 8);
  });

  test("the beat jumps to 1 and falls until the next one", () => {
    assert.equal(fall(4), 1);
    close(fall(4.5), Math.exp(-1.6));
    assert.ok(fall(4.999) < 0.05);
  });

  test("a clock that moves in steps is followed smoothly, and a real jump at once", () => {
    const steady = new Steady();
    const step = (t: number) => Math.floor(t / 0.02) * 0.02;
    let worst = 0;
    for (let t = 0; t < 10; t += 1 / 60) {
      const place = steady.at(t, step(t));
      if (t > 1) worst = Math.max(worst, Math.abs(place - (t - 0.01)));
    }
    assert.ok(worst < 0.003, `${worst} s off`);
    close(steady.at(10, 3), 3);
  });

  test("every part of a page has its room, and none of them turns the song up beyond itself", () => {
    const scenes = text("src/lib/pulse.ts").match(/export type Scene = ([^;]+);/)![1].match(/\w+/g)!;
    assert.deepEqual(Object.keys(ROOMS).sort(), scenes.sort());
    for (const [scene, room] of Object.entries(ROOMS)) assert.ok(room.level > 0.4 && room.level <= 1, scene);
    assert.ok(ROOMS.record.cut < 1000, "behind a door while the visitor speaks");
    for (const scene of ["start", "chats", "live", "get"] as const) assert.equal(ROOMS[scene].cut, 20000, `${scene} is open`);
    assert.ok(ROOMS.page.level < ROOMS.start.level, "other pages are softer");
  });

  test("the small sounds use the key of the song", () => {
    const d = scale({ tonic: "D", mode: "major" });
    close(d(0), 293.66, 0.01);
    close(d(5), d(0) * 2, 0.01);
    close(d(3), 440, 0.01);
    close(scale({ tonic: "B", mode: "minor" })(0), 246.94, 0.01);
  });
});

describe("the display", () => {
  const frame: DisplayFrame = { state: "playing", words: null, step: 0, sinceBeat: 0, energy: 1, still: false, volume: null };
  const lit = (part: Partial<DisplayFrame>) => {
    const grid = new Float32Array(COLUMNS * ROWS);
    compose(grid, { ...frame, ...part });
    return Array.from({ length: ROWS }, (_, y) => Array.from({ length: COLUMNS }, (_, x) => (grid[y * COLUMNS + x] > 0.3 ? "#" : ".")).join(""));
  };

  test("the title runs in from the right, one column at a time, and out on the left", () => {
    const columns = spell("Hi");
    assert.equal(columns.length, 4 + 1 + 1 + 1);
    assert.ok(lit({ words: { columns, at: 0 } }).every((row) => !row.includes("#")));
    assert.deepEqual(lit({ words: { columns, at: 6 } }).slice(1, 8).map((row) => row.slice(-6)), ["#..#.#", "#..#.#", "#..#.#", "####.#", "#..#.#", "#..#.#", "#..#.#"]);
    assert.ok(lit({ words: { columns, at: COLUMNS + columns.length } }).every((row) => !row.includes("#")));
    assert.ok([...song.title].every((letter) => spell(letter).length > 1), "every letter of the title can be drawn");
  });

  test("the volume shows its sign and seven steps, also while the title runs", () => {
    const rows = lit({ volume: { value: 0.5, up: false }, words: { columns: spell("A"), at: 9 } });
    assert.equal(rows[7].slice(9), "####....");
    assert.equal(rows[2].slice(8), "...###...");
  });

  test("off, failed and playing are told apart", () => {
    const views = [lit({ state: "off" }), lit({ state: "failed" }), lit({ still: true })].map((rows) => rows.join("\n"));
    assert.equal(new Set(views).size, 3);
  });
});

test("the page itself never asks for the song", () => {
  for (const path of readdirSync(new URL("src/", root), { recursive: true, encoding: "utf8" })) {
    if (/\.tsx?$/.test(path)) assert.doesNotMatch(text(`src/${path}`), /homepage\.mp3|rel="preload"[^>]*audio/, path);
  }
  const player = text("src/components/sound/player.ts");
  const start = player.slice(player.indexOf("private start()"), player.indexOf("private loading()"));
  assert.match(start, /this\.audio\.src = song\.file/);
  assert.equal(player.match(/song\.file/g)!.length, 1, "only `start` gives the element its address");
});

describe("the deck", () => {
  const deck = text("src/components/sound/sound-deck.tsx");

  test("music starts in one place: inside the press of the knob", () => {
    assert.equal(deck.match(/\.play\(\)/g)!.length, 1);
    const press = deck.slice(deck.indexOf("const press = () => {"), deck.indexOf("return (\n    <section"));
    assert.match(press, /player\.current\.play\(\);/);
    assert.equal(deck.match(/onClick=\{press\}/g)!.length, 1);
    assert.doesNotMatch(deck, /autoplay|localStorage|sessionStorage/i, "it never starts by itself and remembers nothing");
  });

  test("its controls have names", () => {
    assert.match(deck, /aria-label="Music and motion"/);
    assert.match(deck, /<span className="sr-only">\{paused \? "Play motion" : "Pause motion"\}<\/span>/);
    assert.match(deck, /<span className="sr-only">Keep playing music<\/span>/);
    assert.match(deck, /aria-pressed=\{playing\}/);
    assert.match(deck, /aria-label="Music volume"/);
  });

  test("pages where people sign in or work have no music", () => {
    const quiet = new RegExp(deck.match(/const QUIET_PAGES = \/(.+)\/;/)![1]);
    const folders = (path: string) => readdirSync(new URL(path, root), { withFileTypes: true }).filter((entry) => entry.isDirectory() && !entry.name.startsWith("(")).map((entry) => `/${entry.name}`);
    // The addresses e-mails lead to (next.config.ts gives them their own headers) are pages of this group too.
    const pages = [...folders("src/app/(auth)/"), ...folders("src/app/(account)/"), "/admin", "/app", "/auth/action"];
    assert.ok(pages.includes("/recover-email") && pages.includes("/revert-second-factor"));
    for (const page of pages) assert.ok(quiet.test(page), `${page} plays music`);
    for (const page of ["/", "/servers", "/updates", "/download", "/about"]) assert.ok(!quiet.test(page), `${page} has no deck`);
  });

  test("stays in reach while the menu is open", () => {
    const header = text("src/components/layout/site-header.tsx");
    assert.match(deck, /data-deck=""/);
    assert.match(header, /!sibling\.matches\("\[data-deck\]"\)/);
    assert.match(header, /\[header, document\.querySelector\("\[data-deck\]"\)\]/);
    assert.match(text("src/components/sound/sound-deck.module.css"), /:global\(html:has\(#mobile-navigation\)\) \.deck \{ z-index: 60; \}/);
  });
});
