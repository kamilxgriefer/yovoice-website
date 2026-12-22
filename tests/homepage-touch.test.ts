import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { nextHeights, type Heights } from "../src/components/home/screen.ts";

/**
 * The homepage under a finger. On 2026-12-22 the owner filmed the whole
 * picture shaking in Chrome on an iPhone: every layer was sticky, and jumped
 * by up to ten device pixels from frame to frame, while the fixed header did
 * not move at all. These tests keep the layers fixed there, and the page still
 * while the browser's bars come and go.
 */
const HOME = "src/components/home";
const read = (path: string) => readFile(path, "utf8");
const TOUCH = "@media (hover: none) and (pointer: coarse) {";

test("on a touch screen every layer is fixed to the window, like the header", async () => {
  const css = await read(`${HOME}/home.module.css`);
  const touch = css.slice(css.indexOf(TOUCH), css.indexOf("\n}", css.indexOf(TOUCH)));
  assert.match(touch, /\.home\[data-live\] \.pin \{ position: fixed; margin: 0; \}/);
  // A query container around them would hold them in the page in some browsers.
  assert.match(touch, /\.room \{ container-type: normal; \}/);
  assert.match(touch, /--fixed: 1;/);
  // It has to come after the sticky rule it replaces.
  assert.ok(css.indexOf(TOUCH) > css.indexOf("position: sticky"));
  assert.equal(css.match(/position: sticky/g)?.length, 1);
  // Nothing around the layers may hold them either: that is what these properties on an ancestor do.
  const home = css.slice(css.indexOf("\n.home {"), css.indexOf("\n}", css.indexOf("\n.home {")));
  assert.doesNotMatch(home, /(?:^|\s)(?:transform|filter|perspective|will-change|contain|backdrop-filter):/m);
});

test("the scene never writes to a frame, only to what is inside it", async () => {
  const [page, css] = await Promise.all([read(`${HOME}/home.tsx`), read(`${HOME}/home.module.css`)]);
  const frames = [...page.matchAll(/<(?:div|li)[^>]*className=\{(?:s\.pin|`\$\{s\.pin\}[^`]*`)\}[^>]*>/g)].map(([tag]) => tag);
  assert.equal(frames.length, 3, "the sheets, the canvas and the types of Server");
  // What the scene finds and moves, it finds by a data attribute.
  for (const tag of frames) assert.doesNotMatch(tag, /data-/);
  assert.match(css, /\n\.pin \{ display: contents; \}/, "the still page has no frames");
  // Its bounds may not depend on what moves in it.
  assert.match(css, /  \.pin \{ display: block; [^}]*height: var\(--tall\);[^}]*overflow: hidden;/);
});

test("what the page used to scroll there, the script moves or leaves to the finger", async () => {
  const [director, start, get] = await Promise.all(["director", "acts/start", "acts/get"].map((name) => read(`${HOME}/scene/${name}.ts`)));
  assert.match(director, /fixed: is\("--fixed"\)/);
  assert.match(start, /narrow && !fixed \? `translate3d/, "the first words scroll by themselves");
  // The last scene comes in with the scroll and is out of sight before it.
  assert.match(get, /if \(page\.fixed\) this\.comeIn\(-e \* height\);/);
  assert.match(get, /if \(page\.fixed\) this\.words\.show\(0\);/);
});

test("the moving page is measured in the two heights the script keeps", async () => {
  const css = (await read(`${HOME}/home.module.css`)).replace(/\/\*[\s\S]*?\*\//g, "");
  assert.deepEqual(css.match(/[\d.]*(?:svh|lvh|dvh)/g), ["100svh", "100lvh"], "one place for each");
  const stage = await read(`${HOME}/home-stage.tsx`);
  assert.match(stage, /let letGo = keepScreen\(root\);/);
  assert.match(stage, /letGo\(\);/);
});

test("bars that come and go do not make another window", () => {
  const at = (short: number, tall = short, width = 390): Heights => ({ width, short, tall });
  // Safari and Chrome tell the two apart, before and after.
  const safari = nextHeights(null, at(664, 745), 844);
  assert.deepEqual(safari, at(664, 745));
  assert.equal(nextHeights(safari, at(664, 745), 844), safari);
  // A page that is resized with its bars: room for the tallest from the start, then nothing changes.
  const inside = nextHeights(null, at(664), 844);
  assert.deepEqual(inside, at(664, 824));
  for (const height of [670, 700, 750, 690, 664]) assert.equal(nextHeights(inside, at(height), 844), inside);
  // Opened with the bars gone: one correction when they come, and then rest.
  const open = nextHeights(null, at(766), 844);
  const settled = nextHeights(open, at(675), 844);
  assert.deepEqual(settled, at(675, 844));
  for (const height of [766, 720, 675]) assert.equal(nextHeights(settled, at(height), 844), settled);
});

test("nothing restyles, swaps or scrolls the page under a finger", async () => {
  const [css, stage] = await Promise.all([read("src/app/globals.css"), read(`${HOME}/home-stage.tsx`)]);
  // The bright sections change one thing in the header, not a variable every element inherits.
  assert.equal(css.match(/:root\[data-bright\] header \{ --throw/g)?.length, 2);
  assert.doesNotMatch(css, /:root\[data-bright\] \{/);
  // The moving page takes over only where the swap cannot be seen.
  assert.ok(Number(stage.match(/const UNSEEN = (\d+);/)?.[1]) <= 16);
  // Below 32rem its headlines would lie under the header. The kept height decides, so a phone's bars switch it off once and never on again.
  assert.match(stage, /const ROOM = "\(min-width: 20rem\) and \(min-height: 32rem\)";/);
  assert.match(stage, /const LOWEST = 512;/);
  assert.match(stage, /getPropertyValue\("--short"\)\) < LOWEST/);
});

test("a flick past the ordinary sections never uncovers an old scene", async () => {
  const [page, director, servers, get] = await Promise.all(["page", "director", "acts/servers", "acts/get"].map((name) => read(`${HOME}/scene/${name}.ts`)));
  // The first picture has to be drawn before the browser shows the edge, and every act has to agree on when.
  const spare = Number(page.match(/export const SPARE = ([\d.]+);/)?.[1]);
  assert.ok(spare >= 0.2 && spare <= 0.3);
  assert.match(director, /const last = e > -1 - SPARE;/);
  assert.match(servers, /const over = e > -1 - SPARE;/);
  assert.match(get, /if \(e <= -1 - SPARE\) \{/);
});

test("the page keeps its place and its layers when it is left, printed or used with another pointer", async () => {
  const [stage, screen, css, get] = await Promise.all([read(`${HOME}/home-stage.tsx`), read(`${HOME}/screen.ts`), read(`${HOME}/home.module.css`), read(`${HOME}/scene/acts/get.ts`)]);
  // Measured on its way out, every section would begin at zero, and Back would land anywhere.
  assert.match(stage, /new ResizeObserver\(\(\) => \{\s*\/\/[^\n]*\n\s*if \(!root\.isConnected \|\| !root\.offsetWidth\) return;/);
  assert.match(stage, /sizes\.observe\(root\.querySelector\("\[data-probe\]"\)!\);/);
  // The stylesheet and the script switch on the same query.
  const query = screen.match(/export const TOUCH = "([^"]+)";/)![1];
  assert.equal(TOUCH, `@media ${query} {`);
  assert.match(stage, /touch\.addEventListener\("change", onPointer\);/);
  assert.match(get, /if \(!page\.fixed\) this\.comeIn\(0\);/);
  assert.match(css, /@media print \{\s*\.home\[data-live\] \.pin \{ position: absolute; margin: 0; \}/);
});

test("nothing lays the page out or draws it again in the middle of a scroll", async () => {
  const [elements, deck, stage] = await Promise.all([read(`${HOME}/scene/elements.ts`), read("src/components/sound/sound-deck.tsx"), read(`${HOME}/home-stage.tsx`)]);
  // A new text node costs a layout of the whole page, a changed one does not.
  assert.match(elements, /only instanceof Text && node\.childNodes\.length === 1\) only\.data = text;/);
  // The engraving that turns with the music is a picture of its own.
  assert.match(deck, /<svg ref=\{engraving\}/);
  // The section is read at the scroll event, before the scene writes its styles.
  assert.doesNotMatch(stage, /requestAnimationFrame\(report\)/);
});

test("a turned device or another window is measured afresh", () => {
  const upright: Heights = { width: 390, short: 664, tall: 745 };
  assert.deepEqual(nextHeights(upright, { width: 844, short: 340, tall: 390 }, 390), { width: 844, short: 340, tall: 390 });
  // Half of a tablet's screen, and back.
  const tablet: Heights = { width: 820, short: 1106, tall: 1180 };
  const half = nextHeights(tablet, { width: 820, short: 540, tall: 540 }, 1180);
  assert.equal(half.short, 540);
  assert.equal(half.tall, 700);
  assert.equal(nextHeights(half, { width: 820, short: 1106, tall: 1180 }, 1180).tall, 1180);
});
