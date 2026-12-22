import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

import { QUESTIONS, RULES, SERVER_FIELDS } from "../src/components/home/copy.ts";
import { STANDS } from "../src/components/home/places.ts";
import { LIGHT_STOPS } from "../src/components/home/scene/light.ts";
import { HOW_IT_WORKS_STEPS } from "../src/components/sections/how-it-works-copy.ts";
import { siteConfig } from "../src/config/site.ts";
import { SELF_SERVICE_DELETION_LIVE } from "../src/content/account-deletion.ts";
import { serverTemplates } from "../src/content/server-templates.ts";

/**
 * The homepage, "Loud, warm, alive" (direction B, the owner's choice of
 * 2026-12-22). The suite runs without a browser, so these tests read source.
 * They pin what the page promises, whatever it looks like:
 *
 * - the server sends a complete page: every section, word, link and picture;
 * - the movement starts only where it may, stops when asked and hands back;
 * - one light, one sound, one pause switch: the site's own;
 * - it never listens, invents nothing and answers as /faq does.
 */

const HOME = "src/components/home";
const PAGE = `${HOME}/home.tsx`;
const STAGE = `${HOME}/home-stage.tsx`;
const DIRECTOR = `${HOME}/scene/director.ts`;
const CSS = `${HOME}/home.module.css`;
const SECTIONS = ["start", "how-it-works", "chats", "servers", "your-rules", "questions", "get"];
const CAPTURES = "/screenshots/build-51/";

const read = (file: string) => readFile(file, "utf8");
const withoutComments = (text: string) =>
  text
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, " ")
    .replace(/^\s*\/\/.*$/gm, " ");

/** Every source file `src/app/page.tsx` leads to, also through relative and dynamic imports. */
async function tree(): Promise<Map<string, string>> {
  const found = new Map<string, string>();
  const queue = ["src/app/page.tsx"];
  for (let file = queue.shift(); file; file = queue.shift()) {
    if (found.has(file)) continue;
    const source = await read(file);
    found.set(file, source);
    for (const [, to] of source.matchAll(/(?:from\s+|import\(\s*)"((?:@\/|\.)[^"]+)"/g)) {
      const base = to.startsWith("@/") ? `src/${to.slice(2)}` : path.posix.join(path.posix.dirname(file), to);
      for (const candidate of [`${base}.tsx`, `${base}.ts`, `${base}/index.ts`]) {
        if (await access(candidate).then(() => true, () => false)) {
          queue.push(candidate);
          break;
        }
      }
    }
  }
  return found;
}
const homeOnly = async () => [...(await tree())].filter(([file]) => file.startsWith(HOME));

// ------------------------------------------------------------------ the page

test("the page is the header, the homepage and the footer", async () => {
  assert.match(await read("src/app/page.tsx"), /<SiteHeader \/>\s*<main id="main-content">\s*<Home \/>\s*<\/main>\s*<SiteFooter \/>/);
  // The words come from the server; only the stage runs in the browser.
  assert.doesNotMatch(await read(PAGE), /^\s*["']use client["']/m);
  assert.match(await read(STAGE), /^"use client";/);
  const files = [...(await tree()).keys()];
  assert.ok(files.includes(DIRECTOR), "the walk reaches the scene");
  assert.deepEqual(files.filter((file) => file.includes("/spatial/")), [], "the homepage still loads the previous scene");
});

test("every section is there, in order, each with a heading of its own", async () => {
  const page = await read(PAGE);
  // Pinned scenes carry their id on a mark, so a link lands on them in both versions.
  const ids = [...page.matchAll(/<(?:Mark|section) id="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(ids, SECTIONS);
  const labels = [...page.matchAll(/aria-labelledby="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(labels.length, SECTIONS.length);
  for (const label of labels) assert.match(page, new RegExp(`<h[12] id="${label}"`));
  assert.equal(page.match(/<h1\b/g)?.length, 1);
  const order = [...page.slice(page.indexOf("export function Home()")).matchAll(/<(Start|Record|Chats|Servers|Rules|Questions|Get) \/>/g)];
  assert.deepEqual(order.map((match) => match[1]), ["Start", "Record", "Chats", "Servers", "Rules", "Questions", "Get"]);
});

test("the headline is one sentence for a reader, whatever its letters do", async () => {
  const headline = (await read(PAGE)).match(/<h1[\s\S]*?<\/h1>/)![0];
  const words = [...headline.matchAll(/<span data-word>([^<]+)<\/span>/g)].map((match) => match[1]);
  assert.equal(words.join(" "), "Say it with your voice.");
  // Letters that move are drawn as copies; the words themselves stay readable text.
  assert.match(await read(`${HOME}/scene/headline.ts`), /aria-hidden|ariaHidden|aria-label|ariaLabel/);
});

test("the ways in go where they say, and what is available is said once", async () => {
  const page = await read(PAGE);
  assert.match(page, /<Link href=\{APP_ENTRY_PATH\}[^>]*>\s*Open YO Voice\s*<\/Link>/);
  assert.match(page, /<Link href="\/download"[^>]*>\s*Use it on your phone\s*<\/Link>/);
  assert.equal(page.match(/<Actions \/>/g)?.length, 2, "the actions stand in the first and the last scene");
  assert.equal(page.match(/In your browser today\. Phone apps in testing\./g)?.length, 1);
  assert.equal(page.match(/Screens show sample people\./g)?.length, 1);
  assert.match(page, /<Link href="\/servers"/);
  assert.match(page, /<Link href="\/faq"/);
});

test("recording is told in the order the app has it", () => {
  assert.deepEqual(HOW_IT_WORKS_STEPS.map(({ title }) => title), ["Press", "Say it", "Send"]);
  assert.match(HOW_IT_WORKS_STEPS[0].body, /^Press Record/);
  assert.match(HOW_IT_WORKS_STEPS[2].body, /^Tap who/);
});

test("the five kinds of Server each have a colour field ink can be read on", async () => {
  assert.deepEqual(Object.keys(SERVER_FIELDS), serverTemplates.map(({ id }) => id));
  assert.equal(new Set(Object.values(SERVER_FIELDS)).size, 5);
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ink = (await read("src/app/globals.css")).match(/--ink:\s*(#[0-9a-f]{6})/i)?.[1];
  assert.ok(ink, "the site names its ink");
  for (const [id, field] of Object.entries(SERVER_FIELDS)) {
    const contrast = (light(field) + 0.05) / (light(ink) + 0.05);
    assert.ok(contrast >= 4.5, `${id}: ${contrast.toFixed(2)}`);
  }
});

test("the six answers are the FAQ's own, and the rules lead to their documents", async () => {
  const faq = await read("src/app/(marketing)/faq/page.tsx");
  assert.equal(QUESTIONS.length, 6);
  for (const { question, answer } of QUESTIONS) {
    assert.ok(faq.includes(question), `the FAQ does not ask: ${question}`);
    assert.ok(faq.includes(answer), `the FAQ does not say: ${answer}`);
  }
  assert.match(await read(PAGE), /<details[^>]*>\s*<summary>/);
  assert.deepEqual([RULES.age.href, RULES.leave.href, RULES.data.href], ["/terms", "/delete-account", "/privacy"]);
  const age = (await read("src/app/(marketing)/terms/page.tsx")).match(/at least (\d+) years old/)?.[1];
  assert.ok(age && RULES.age.title.startsWith(age) && RULES.age.body.includes(age), "the age is the Terms' age");
});

/** The files a visitor reads the homepage's words from. */
const WORDS = [
  "src/app/page.tsx",
  PAGE,
  `${HOME}/copy.ts`,
  `${HOME}/parts.tsx`,
  `${HOME}/server-parts.tsx`,
  "src/components/sections/how-it-works-copy.ts",
  "src/components/layout/site-header.tsx",
  "src/components/layout/site-footer.tsx",
  "src/config/site.ts",
];
const words = () => Promise.all(WORDS.map(async (file) => [file, withoutComments(await read(file))] as const));

test("nothing that left the app in 1.0 is sold here, and nothing planned is promised", async () => {
  const retired = /\b(?:Premium|Achievements?|Reels?|Yeels?|Creators?|Creator Studio|Clubs?)\b/;
  const routes = /["'`]\/(?:premium|achievements|community|features|clubs)\b/;
  // App ADR-268, stages 2 to 6.
  const planned =
    /play all|listen to (?:them )?all|one after another|in a row|transcri|text under|read (?:it|them) instead|question of the day|weekly recap|voice greeting/i;
  for (const [file, source] of await words()) {
    assert.doesNotMatch(source, retired, `${file} names a surface that left the app`);
    assert.doesNotMatch(source, routes, `${file} links to a retired surface`);
    assert.doesNotMatch(source, planned, `${file} promises planned work as if it shipped`);
  }
});

test("no claim the product cannot keep", async () => {
  const claims = {
    "a store that does not have the app": /\b(?:App Store|Google Play|Play Store|TestFlight)\b/i,
    "how many people use it": /\b\d[\d,. ]*(?:k|m|million|thousand)?\+? (?:users|people (?:use|trust|talk)|members|downloads|listeners)\b|\b(?:millions|thousands|hundreds) of\b|\btrusted by\b/i,
    encryption: /\bencrypt|\bend-to-end\b|\bE2EE?\b|\bprivate by design\b/i,
    "a quality nobody measured": /\bstudio[- ](?:quality|grade|sound)\b|\b(?:HD|lossless|crystal[- ]clear)\b/i,
    "what other people say": /\btestimonial|\bstars?\b.*\breview|\baward/i,
  };
  for (const [file, source] of await words()) {
    for (const [claim, pattern] of Object.entries(claims)) assert.doesNotMatch(source, pattern, `${file} claims ${claim}`);
  }
});

test("the homepage does not promise a list of who is in a voice channel", async () => {
  // Before joining, the app says that a channel is live and since when, never who is there.
  const page = await read(PAGE);
  assert.match(page, /See when one is live, walk in and talk\./);
  assert.doesNotMatch(page, /who(?:&rsquo;|')s (?:there|in|talking)|who is (?:there|in|talking)/i);
});

test("what the homepage says about leaving is what happens today", () => {
  // Until the switch is on, a person handles the request (src/content/account-deletion.ts).
  if (!SELF_SERVICE_DELETION_LIVE) assert.match(RULES.leave.body, /^Ask us to delete your account at any time\./);
  assert.equal(RULES.leave.href, "/delete-account");
});

test("every link of the header and the footer has a page, or an address of ours", async () => {
  const footer = await read("src/components/layout/site-footer.tsx");
  const links = [...siteConfig.navigation.map(({ href }) => href as string), ...[...footer.matchAll(/\["[^"]+","(\/[^"]*)"\]/g)].map((match) => match[1])];
  assert.ok(links.length > 15);
  for (const link of links) {
    const [route, mark] = link.split("#");
    const file = route === "/" ? "src/app/page.tsx" : `src/app/(marketing)${route}/page.tsx`;
    await assert.doesNotReject(access(file), `${link} leads nowhere`);
    if (mark) assert.ok(SECTIONS.includes(mark), `${link}: the homepage has no #${mark}`);
  }
});

test("a search engine and a keyboard get what they need", async () => {
  const [page, layout, css] = await Promise.all([read("src/app/page.tsx"), read("src/app/layout.tsx"), read("src/app/globals.css")]);
  const description = page.match(/description:\s*"([^"]+)"/)![1];
  assert.ok(description.length > 60 && description.length <= 200, `${description.length} characters`);
  assert.match(layout, /type="application\/ld\+json"[\s\S]*"@type": "Organization"/);
  assert.match(layout, /href="#main-content"/);
  assert.match(css, /:focus-visible \{[^}]*outline: (?!none|0)/);
  // What takes the focus lands neither under the header nor under the deck.
  assert.match(css, /html \{ scroll-padding-top: calc\(var\(--header-height\) \+ 16px\); scroll-padding-bottom: 7\.5rem;/);
  for (const [file, source] of await homeOnly()) assert.doesNotMatch(withoutComments(source), /outline: (?:none|0)\b/, file);
});

test("every age on the homepage is the Terms' age", async () => {
  const age = (await read("src/app/(marketing)/terms/page.tsx")).match(/at least (\d+) years old/)?.[1];
  assert.ok(age, "the Terms state a minimum age");
  for (const [file, source] of await words()) {
    for (const match of source.matchAll(/\b(\d{2})\+|\b(?:aged?|over|from) (\d{2})\b|\b(\d{2}) years\b|\b(\d{2}) and over\b/gi)) {
      assert.equal(match.slice(1).find(Boolean), age, file);
    }
  }
});

// ------------------------------------------------------------------ the pictures

test("every screen is a current capture that exists, and the still phones are baked from them", async () => {
  // They are imported: the address of a picture is made from its contents, so no cache can show an older cut of it.
  const imported = (source: string) => [...source.matchAll(/^import (\w+) from "@\/\.\.\/public([^"]+\.webp)";$/gm)].map(([, name, file]) => ({ name, file: `public${file}` }));
  const captures = imported(await read(`${HOME}/scene/textures.ts`));
  assert.ok(captures.length >= 10);
  for (const { file } of captures) assert.ok(file.startsWith(`public${CAPTURES}`) && (await stat(file)).size > 0, file);

  // Two drawings of every phone the page shows; `node tools/bake-home-phones.mjs` makes them.
  const page = await read(PAGE);
  const types = serverTemplates.map(({ id }) => id);
  const phones = [...new Set([...page.matchAll(/<StillPhone name="([^"]+)"/g)].map((match) => match[1]))];
  assert.match(page, /<StillPhone name=\{id\} \/>/);
  assert.deepEqual([...phones, ...types].sort(), Object.keys(STANDS).sort());
  const baked = imported(await read(`${HOME}/pictures.ts`)).map(({ file }) => file);
  const wanted = Object.keys(STANDS).flatMap((stand) => ["", "-narrow"].map((form) => `public${CAPTURES}home-${(types as string[]).includes(stand) ? "server-" : ""}${stand}${form}.webp`));
  assert.deepEqual([...baked].sort(), wanted.sort());
  for (const file of baked) {
    const { size } = await stat(file);
    assert.ok(size > 10_000 && size < 400_000, `${file} is ${size} bytes`);
  }
  // The page, the stylesheet and the script agree on how much air a picture has.
  const numbers = ["ACROSS", "DOWN"].map((name) => Number(page.match(new RegExp(`const ${name} = ([\\d.]+);`))?.[1]));
  assert.match(await read("tools/bake-home-phones.mjs"), new RegExp(`\\[ACROSS, DOWN\\] = \\[${numbers.join(", ")}\\]`));
  assert.match(await read(CSS), new RegExp(`width: calc\\(${numbers[0]} \\* var\\(--h\\)\\); height: calc\\(${numbers[1]} \\* var\\(--h\\)\\)`));
});

test("nothing is loaded from elsewhere, and 3D is ogl alone", async () => {
  for (const [file, source] of await homeOnly()) {
    const body = withoutComments(source);
    assert.doesNotMatch(body, /https?:\/\/|XMLHttpRequest|sendBeacon|WebSocket|<video|<audio|<iframe/, file);
    // One kind of picture: the captures of build 51, and the phones baked from them. And the logo.
    for (const [line] of body.matchAll(/^.*\.(?:png|jpe?g|webp|avif|gif|glb|gltf|hdr|mp4|mp3)\b.*$/gm)) {
      assert.match(line, /\/screenshots\/build-51\/|\$\{CAPTURES\}\/|"\/logos\/yo-voice-symbol\.png"/, `${file} names a picture of its own: ${line.trim()}`);
    }
    for (const [, name] of body.matchAll(/^(?:import\b.*|\} )from "([^".@][^"]*)";$/gm)) {
      assert.ok(["react", "next/image", "next/link", "ogl"].includes(name), `${file} imports ${name}`);
    }
    if (/from "ogl"/.test(body)) assert.ok(file.startsWith(`${HOME}/scene/`), `${file} loads 3D with the page`);
    // The scene is reached only through the stage's dynamic import.
    if (!file.startsWith(`${HOME}/scene/`)) assert.doesNotMatch(body, /import (?!type)[^;]*from "\.\/scene\//, `${file} loads the scene with the page`);
  }
  assert.match(await read(STAGE), /await import\("\.\/scene\/director"\)/);
});

// ------------------------------------------------------------------ still first, moving where it may

test("the still page hides nothing: only the moving one takes parts away", async () => {
  const css = withoutComments(await read(CSS));
  // Off-stage parts are marked by the scene, and count only while it runs.
  for (const [, selector] of css.matchAll(/([^{};]*\[data-(?:off|now)\][^{};]*)\{/g)) {
    const at = css.indexOf(selector);
    const before = css.slice(0, at);
    const live = before.lastIndexOf(".home[data-live]");
    assert.ok(selector.includes("[data-live]") || live > -1, `${selector.trim()} works without the scene`);
  }
  // What the entrance animates, it animates only while the page is still, and never with reduced motion.
  const moving = [...css.matchAll(/([^{};]+)\{[^{}]*\banimation: (?!none)/g)];
  assert.ok(moving.length > 4);
  for (const { 1: selector, index } of moving) {
    const query = css.slice(0, index).lastIndexOf("@media");
    const allowed = css.startsWith("@media (prefers-reduced-motion: no-preference)", query);
    // Rules of the running scene need no query: the scene itself never runs with reduced motion.
    assert.ok(allowed || css.lastIndexOf(".home[data-live] {", index) > query, `${selector.trim()} moves with reduced motion`);
  }
});

test("the moving page keeps every word for whoever reads with the ears", async () => {
  const css = withoutComments(await read(CSS));
  const live = css.slice(css.indexOf(".home[data-live] {"), css.indexOf("@keyframes press"));
  // A colour that is not open is shut and hidden; the words in it are not.
  assert.match(live, /\.hot, \.cyan, \.type, \.closing \{ clip-path: circle\(0\); visibility: hidden; \}/);
  assert.match(live, /\.hot > \[data-words\], \.cyan > \[data-words\], \.type \.drop \{ visibility: visible; \}/);
  const hidden = [...live.matchAll(/([^{};]+)\{[^{}]*(?:visibility: hidden|display: none)/g)].map((match) => match[1].trim());
  assert.deepEqual(hidden, [".rimCool, .rimHot, .rimPale, .hot, .cyan, .type, .closing", ".part", ".device, .typePhone, .stillRibbon"]);
  const elements = await read(`${HOME}/scene/elements.ts`);
  // Shut again means shut: otherwise those words would stand in the colour before them.
  assert.match(elements, /none\(\) \{[\s\S]{0,320}write\(this\.node, "clipPath", ""\);\s*write\(this\.node, "visibility", "hidden"\);/);
  const show = elements.slice(elements.indexOf("export class Words"), elements.indexOf("export class Hop"));
  assert.doesNotMatch(show, /visibility|display|aria-hidden|inert/, "words out of sight are only transparent");
  // The copies the scene draws are for the eye alone.
  assert.match(await read(`${HOME}/scene/acts/get.ts`), /inked\.inert = true;/);
});

test("the scene starts only where it may", async () => {
  const stage = await read(STAGE);
  assert.match(stage, /const CALM = "\(prefers-reduced-motion: reduce\)";/);
  assert.match(stage, /const mayMove = \(\) => !failed && !calm\.matches && room\.matches && !tooLow\(\) && !saveData\(\);/);
  assert.match(stage, /if \(loading \|\| live \|\| waiting \|\| !mayMove\(\)\) return;/);
  assert.match(stage, /if \(gone \|\| !mayMove\(\)\) \{\s*director\.stop\(\);/);
  // After the first paint, and only where both versions look the same.
  assert.match(stage, /requestIdleCallback\(start, \{ timeout: \d+ \}\)/);
  assert.match(stage, /const place = landing\(root, back && [^;]+\);\s*if \(!place\) return;\s*\/\/[^\n]*\n\s*if \(asked !== place\.s && !waiting\.ready\(place\.s\)\)/);
  // Without WebGL 2 the still page stays.
  assert.match(stage, /catch \{[\s\S]{0,140}failed = true;/);
  // Nor does it start with a hole where a graphics driver refused a shader: ogl itself only warns.
  const engine = await read(`${HOME}/scene/engine.ts`);
  assert.match(engine, /this\.scene\.traverse\([\s\S]{0,160}gl\.LINK_STATUS\)\) throw new Error/);
});

test("the scene hands the page back when it has to", async () => {
  const stage = await read(STAGE);
  // Also when the context is lost before the takeover: a lost canvas would cover the headline in white.
  const lost = stage.slice(stage.indexOf('addEventListener("webglcontextlost"'), stage.indexOf('await import("./scene/director")'));
  assert.match(lost, /if \(gone \|\| !\(live \|\| waiting \|\| loading\)\) return;\s*failed = true;/);
  for (const line of ['root.dataset.still = "";', "waiting?.stop();", "waiting = null;", "handBack();"]) assert.ok(lost.includes(line), line);
  assert.match(stage, /calm\.addEventListener\("change", onChange\)/);
  assert.match(stage, /room\.addEventListener\("change", onChange\)/);
  const back = stage.slice(stage.indexOf("const handBack ="), stage.indexOf("const takeOver ="));
  assert.match(back, /live\.stop\(\);/);
  assert.match(back, /delete root\.dataset\.live;/);
  // Leaving the page leaves nothing running, and the sound knows.
  const leave = stage.slice(stage.indexOf("return () => {\n      gone = true;"));
  for (const line of ["live = null;\n      running?.stop();", "stopListening();", "sizes.disconnect();", 'signals.setScene("page");']) assert.ok(leave.includes(line), line);
});

test("one loop, which sleeps when nobody can see it or nothing moves", async () => {
  const loops = (await homeOnly()).filter(([file, source]) => file.startsWith(`${HOME}/scene/`) && source.includes("requestAnimationFrame("));
  assert.deepEqual(loops.map(([file]) => file), [DIRECTOR]);
  const director = await read(DIRECTOR);
  assert.match(director, /if \(!this\.running \|\| document\.hidden\) return;/);
  // One request at a time, and none after `stop`: a frame drawn then would move the still page.
  assert.match(director, /if \(this\.running && !this\.request\) \{/);
  assert.match(director, /stop\(\) \{\s*this\.running = false;\s*cancelAnimationFrame\(this\.request\);/);
  assert.match(director, /const covered = y >= this\.tops\.rules \+ SPARE \* page\.height && y \+ \(1 \+ SPARE\) \* page\.height <= this\.tops\.get;/);
  assert.match(director, /if \(paused && place === this\.drew && !this\.engine\.dirty\) \{/);
  assert.match(director, /const SHARPNESS = \[1\.75, 1\.25, 1\];/);
  // A phone that saves power draws 30 frames a second. That is its clock, not a slow graphics card.
  const slowest = Number(/const SLOW_FRAME = 1000 \/ (\d+);/.exec(director)?.[1]);
  assert.ok(slowest > 0 && slowest < 25, `${slowest} frames a second`);
  // Nor are the few it misses: what counts is how many frames are slow, not their average.
  assert.match(director, /this\.slow \+= \(Number\(passed > SLOW_FRAME\) - this\.slow\) \* 0\.03;/);
});

test("the deck's switch pauses everything, and there is no second one", async () => {
  const [director, stage, css] = await Promise.all([read(DIRECTOR), read(STAGE), read(CSS)]);
  assert.match(stage, /signals\.listen\(\{ paused: \(\) => live\?\.wake\(\) \}\)/);
  assert.match(director, /if \(!paused\) this\.time \+= dt;/);
  // The two loops the stylesheet runs by itself: the light on the seam and the dots of the typing bubble.
  const loops = [...withoutComments(css).matchAll(/([^{};]+)\{ animation: [^;]*\binfinite;/g)].map((match) => match[1].trim());
  assert.equal(loops.length, 2);
  for (const loop of loops) for (const one of loop.split(", ")) assert.ok(css.includes(`:global([data-motion="paused"]) ${one}`), `${one} goes on while paused`);
  for (const [file, source] of await homeOnly()) {
    assert.doesNotMatch(source, /<button|Pause motion|Play motion|setPaused/, `${file} has a switch of its own`);
  }
});

// ------------------------------------------------------------------ the light and the sound

test("the light on the phone's edge is the light of the header", async () => {
  const strip = (await read("src/components/brand/light-bar.module.css")).match(/linear-gradient\(90deg, transparent, ([^)]*), transparent\)/)![1];
  const stops = strip.split(", ").flatMap((stop) => {
    const [hex, ...at] = stop.split(" ");
    const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, "$&$&") : hex;
    return at.map((share) => [full, Number.parseFloat(share) / 100]);
  });
  assert.deepEqual(LIGHT_STOPS.slice(1, -1).map(([hex, at]) => [hex, at]), stops);
});

test("the page dances to whatever plays: the beat is measured, not written down", async () => {
  const [voice, director, elements] = await Promise.all([read(`${HOME}/scene/voice.ts`), read(DIRECTOR), read(`${HOME}/scene/elements.ts`)]);
  assert.match(voice, /this\.music = pulse\.on && !paused;/);
  assert.match(voice, /this\.gap \+= \(this\.since - this\.gap\)/);
  // The light goes round the phone once a bar.
  assert.match(director, /voice\.music \? dt \/ \(4 \* voice\.gap\)/);
  // Without music there is no beat, and a headline without a beat has no transform left on it.
  assert.match(voice, /if \(!this\.music\) \{\s*this\.beat = 0;/);
  assert.match(elements, /node\.style\.transform = next \? `[^`]+` : "";/);
  for (const act of ["record", "chats", "servers", "get"]) assert.match(await read(`${HOME}/scene/acts/${act}.ts`), /this\.hop\.draw\(/, act);
});

test("the scene and the sound meet only in src/lib/pulse.ts, and nothing listens", async () => {
  const sources = await homeOnly();
  for (const [file, source] of sources) {
    const body = withoutComments(source);
    assert.doesNotMatch(body, /getUserMedia|AudioContext|MediaRecorder|createAnalyser|new Audio\(|components\/sound/, file);
  }
  const all = sources.map(([, source]) => source).join("\n");
  for (const moment of ["land", "open", "pick", "send", "reply", "join", "mic"]) assert.ok(all.includes(`cue("${moment}"`), `the sound never hears "${moment}"`);
  const scenes = [...(await read(STAGE)).matchAll(/^\s+\['[^']+', "([a-z]+)"\],$/gm)].map((match) => match[1]);
  assert.deepEqual(scenes, ["start", "record", "chats", "live", "rules", "questions", "get"]);
  const { default: config } = await import("../next.config.ts");
  const policies = (await config.headers!()).flatMap(({ headers }) => headers).filter(({ key }) => key.toLowerCase() === "permissions-policy");
  assert.ok(policies.length > 0);
  for (const { value } of policies) assert.match(value, /microphone=\(\)/);
});

// ------------------------------------------------------------------ the header over the homepage

test("the header has no ground at the top, a dark one after it, and stays solid without scripts", async () => {
  const [header, css] = await Promise.all([read("src/components/layout/site-header.tsx"), read("src/app/globals.css")]);
  assert.match(header, /data-home=\{isHome \? \(isOpen \? "open" : isScrolled \? "pill" : "top"\) : undefined\}/);
  const block = css.slice(css.indexOf("/* The header on the homepage"));
  // Every rule for it stands under the scripting query.
  assert.ok(block.indexOf("@media (scripting: enabled) {") < block.indexOf("header[data-home="));
  // Before that block only the column knows the page: header, headlines and footer stand on one left edge.
  const before = css.slice(0, css.indexOf("/* The header on the homepage"));
  assert.match(before, /\n:root:has\(header\[data-frame="home"\]\) \{ --frame: var\(--home-frame\); \}/);
  // By what never changes: the header's own attribute does with the first scroll, and would style the whole page again.
  assert.doesNotMatch(css, /:root:has\(header\[data-home/);
  assert.match(header, /px-\[var\(--edge\)\]/);
  assert.match(await read(CSS), /--cw: min\(100cqw - 2 \* var\(--gutter\), var\(--home-frame\)\);/);
});
