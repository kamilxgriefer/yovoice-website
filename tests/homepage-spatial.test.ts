import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

/**
 * The spatial homepage (owner's brief and choices of 2026-12-19): one 3D
 * scene with the turning phone, real English build 45 screens on its glass,
 * and every chapter of the story on the one page as hologram panels. Like the
 * rest of the suite these tests read source. They pin what
 * docs/design/design-system.md ("Spatial homepage") promises: a complete
 * static page underneath, a scene that starts only where it may and stops on
 * request, nothing that listens or phones home, and copy that repeats what
 * the site already says.
 */

const HOME = "src/components/spatial/spatial-home.tsx";
const STAGE = "src/components/spatial/spatial-stage.tsx";
const ENGINE = "src/components/spatial/spatial-engine.ts";
const CHAPTERS = "src/components/spatial/spatial-chapters.ts";
const CSS = "src/components/spatial/spatial.module.css";
const IDS = ["start", "inside", "chats", "how-it-works", "servers", "your-rules", "get"];
const CAPTURE_FILES = ["start", "chats", "record", "servers", "friends"].map((name) => `${name}-phone-en.webp`);

const source = (file: string) => readFile(file, "utf8");

function withoutComments(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, " ")
    .replace(/^\s*\/\/.*$/gm, " ");
}

test("the page is the spatial homepage between the header and the footer", async () => {
  const page = await source("src/app/page.tsx");
  assert.match(page, /<SiteHeader \/>\s*<main id="main-content">\s*<SpatialHome \/>\s*<\/main>\s*<SiteFooter \/>/);
  // The words are server-rendered; only the stage runs in the browser.
  assert.doesNotMatch(await source(HOME), /^\s*["']use client["']/m);
  assert.match(await source(STAGE), /^"use client";/);
});

test("every chapter of the scene has its section, in the same order", async () => {
  const [home, chapters] = await Promise.all([source(HOME), source(CHAPTERS)]);
  const declared = [...chapters.matchAll(/\bid: "([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(declared, IDS);
  // The hero and the finale are written out; the five between go through Panel.
  const rendered = [...home.matchAll(/<(?:section|Panel)\s+id="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(rendered, IDS);
  assert.equal(home.match(/\bdata-chapter\b/g)?.length, 3, "the hero, Panel and the finale carry data-chapter");
  // The stage refuses to run against a page whose sections do not match.
  assert.match(await source(STAGE), /if \(sections\.length !== CHAPTERS\.length\) return;/);
});

test("the screens are the English build 45 captures, and nothing else is loaded", async () => {
  const chapters = await source(CHAPTERS);
  for (const file of CAPTURE_FILES) {
    const info = await stat(`public/screenshots/build-45/${file}`);
    assert.ok(info.size > 20_000, `${file} is too small to be a capture`);
    assert.ok(chapters.includes(`/screenshots/build-45/${file}`), `${file} is not a chapter's screen`);
  }
  assert.equal(chapters.match(/\/screenshots\//g)?.length, CAPTURE_FILES.length);
  // The stage and the engine take their pictures from that list only.
  for (const file of [STAGE, ENGINE, HOME]) {
    const body = withoutComments(await source(file));
    assert.doesNotMatch(body, /\/screenshots\/|https?:\/\/|\.(?:png|jpe?g|webp|hdr|exr|ktx2?|glb|gltf)\b/, `${file} names a file of its own`);
    assert.doesNotMatch(body, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket/, `${file} talks to a server`);
  }
  assert.match(await source(STAGE), /captures: CAPTURES,/);
});

test("without the scene every chapter still shows its screen and its words", async () => {
  const [home, css] = await Promise.all([source(HOME), source(CSS)]);
  // One captioned picture per chapter with a screen, hidden only once the scene is on.
  // (the hero's own, and one through each Panel; the finale's row has none).
  assert.equal(home.match(/<Shot id=/g)?.length, 2);
  assert.equal(home.match(/\balt="[A-Z][^"]{30,}"/g)?.length, 6);
  assert.match(css, /\.spatial\[data-gl\] \.shot \{ display: none; \}/);
  // Panels wait for their chapter only while the scene runs.
  const hidden = [...css.matchAll(/([^{}]*):not\(\[data-in\]\)([^{]*)\{/g)];
  assert.ok(hidden.length >= 4, "the rules that hold a panel back are gone");
  for (const rule of hidden) {
    assert.match(rule[1], /\.spatial\[data-gl\]/, "a panel hides without the scene");
    // A link that has the keyboard's focus is never invisible.
    assert.match(rule[2], /^:not\(:focus-within\)/, `${rule[0].trim()} can hide the focused link`);
  }
  // The page keeps one length whether or not the scene starts.
  assert.doesNotMatch(css, /\[data-gl\] \.(?:chapter|hero|finale)[^{]*\{[^}]*min-height/);
});

test("the scene starts only where it may", async () => {
  const stage = await source(STAGE);
  const gate = stage.slice(0, stage.indexOf("await import("));
  assert.match(gate, /const motion = window\.matchMedia\(REDUCED_MOTION\);\s*if \(motion\.matches\) return;/);
  assert.match(gate, /getContext\("webgl2"\);\s*if \(!probe\) return;/);
  // React's development double-mount must not leave a dead canvas behind.
  assert.match(stage, /await import\("@\/components\/spatial\/spatial-engine"\);[\s\S]{0,160}if \(cancelled\) return;/);
  // It draws only on screen and in a visible tab, at a capped resolution.
  assert.match(stage, /const shouldRun = !!engine && onScreen && !document\.hidden;/);
  assert.match(stage, /dpr: Math\.min\(window\.devicePixelRatio \|\| 1, small \? 2 : 1\.5\)/);
  assert.match(stage, /engine\.resize\(1\)/);
});

test("the scene hands back to the static page when it has to", async () => {
  const stage = await source(STAGE);
  const off = stage.slice(stage.indexOf("function handBack("), stage.indexOf("function handBack(") + 700);
  assert.ok(stage.includes("function handBack("), "the stage has one way back to the static page");
  assert.match(off, /engine\?\.dispose\(\);/);
  // A context lost while the engine was still loading never switches the scene on.
  assert.match(stage, /const onLost = [\s\S]{0,120}lost = true;/);
  assert.match(stage, /if \(cancelled \|\| lost \|\| motion\.matches\) \{\s*made\.dispose\(\);/);
  assert.match(off, /delete root!\.dataset\.gl;/);
  // Its labels and beam go with it, and a leaning panel is set straight again.
  assert.match(await source(CSS), /\.callouts,\s*\.beam \{ display: none; \}/);
  assert.match(off, /panel\.style\.transform = "";/);
  // A lost GPU, and reduced motion switched on during the visit, both use it.
  assert.match(stage, /addEventListener\("webglcontextlost", onLost\)/);
  assert.match(stage, /const onLost = [\s\S]{0,120}handBack\(\);/);
  assert.match(stage, /motion\.addEventListener\("change", onMotion\)/);
  assert.match(stage, /const onMotion = [\s\S]{0,120}if \(motion\.matches\) handBack\(\);/);
});

test("Pause stops everything that moves by itself", async () => {
  const [stage, css] = await Promise.all([source(STAGE), source(CSS)]);
  // One labelled button; the label says what a press does, so no pressed state.
  assert.match(stage, /\{paused \? "Play motion" : "Pause motion"\}/);
  assert.doesNotMatch(stage, /aria-pressed/);
  // The clock, the idle turn and the flight stop...
  assert.match(stage, /if \(!pausedRef\.current\) time \+= dt;/);
  assert.match(stage, /!pausedRef\.current\) spin \+= /);
  assert.match(stage, /const flight = pausedRef\.current \? 0 :/);
  // ...and so do the panels' scan lines, which CSS runs.
  assert.match(stage, /root\?\.toggleAttribute\("data-paused", pausedRef\.current\)/);
  assert.match(css, /\.spatial\[data-paused\] \.panel \{ animation-play-state: paused; \}/);
  // Every animation in the stylesheet belongs to the running scene.
  const animated = [...css.matchAll(/([^{}]+)\{[^}]*\banimation:/g)];
  assert.ok(animated.length >= 1);
  for (const rule of animated) {
    assert.match(rule[1], /\.spatial\[data-gl\]/, `${rule[1].trim()} animates without the scene`);
  }
});

test("decoration stays out of the accessibility tree, and the rail is real navigation", async () => {
  const stage = await source(STAGE);
  for (const layer of ["<canvas ref={canvasRef} className={s.canvas}", "<div className={s.callouts}", "<svg className={s.beam}"]) {
    const at = stage.indexOf(layer);
    assert.ok(at > -1, `${layer} is missing`);
    assert.ok(stage.slice(at, at + 90).includes('aria-hidden="true"'), `${layer} is exposed`);
  }
  assert.match(stage, /<nav className=\{s\.rail\} aria-label="On this page">/);
  // In forced colours the rail still shows which chapter is the current one.
  const forced = (await source(CSS)).split("@media (forced-colors: active)")[1] ?? "";
  assert.match(forced, /\.rail a\[aria-current\]/);
  assert.match(stage, /<a href=\{`#\$\{chapter\.id\}`\} data-rail className="focus-ring">/);
});

test("the homepage does not listen: no microphone, in code or in policy", async () => {
  for (const file of [HOME, STAGE, ENGINE, CHAPTERS]) {
    assert.doesNotMatch(await source(file), /getUserMedia|AudioContext|MediaRecorder|createAnalyser/, `${file} reaches for audio`);
  }
  const { default: config } = await import("../next.config.ts");
  const entries = await config.headers!();
  const policies = entries.flatMap((entry) => entry.headers).filter(({ key }) => key.toLowerCase() === "permissions-policy");
  assert.ok(policies.length > 0);
  for (const { value } of policies) assert.match(value, /microphone=\(\)/);
});

test("the answers on the homepage are the FAQ's own", async () => {
  const [home, faq] = await Promise.all([source(HOME), source("src/app/(marketing)/faq/page.tsx")]);
  const questions = [...home.matchAll(/question: "([^"]+)"/g)].map((match) => match[1]);
  const answers = [...home.matchAll(/answer:\s*"([^"]+)"/g)].map((match) => match[1]);
  assert.equal(questions.length, 6);
  assert.equal(answers.length, questions.length);
  for (const text of [...questions, ...answers]) assert.ok(faq.includes(text), `the FAQ does not say: ${text}`);
  assert.match(home, /<Link href="\/faq"/);
});

test("the trust chapter links to the documents it names", async () => {
  const home = await source(HOME);
  for (const [href, action] of [["/terms", "Terms"], ["/delete-account", "How to delete an account"], ["/privacy", "Privacy Policy"]]) {
    assert.ok(home.includes(`href: "${href}", action: "${action}"`), `${action} does not lead to ${href}`);
  }
});

test("Pause and the rail stay on top of the panels, and reachable", async () => {
  const [stage, css] = await Promise.all([source(STAGE), source(CSS)]);
  // They are not inside the sticky stage, which the chapters paint over.
  const stageBlock = stage.slice(stage.indexOf("<div ref={stageRef} className={s.stage}>"), stage.indexOf("<div className={s.controls}>"));
  assert.ok(stageBlock.length > 0, "the controls follow the stage");
  assert.doesNotMatch(stageBlock, /s\.rail|s\.pause/);
  const layer = Number(css.match(/\.spatial\[data-gl\]\[data-live\] \.controls \{[^}]*position: fixed;[^}]*z-index: (\d+);/)?.[1]);
  const chapters = Number(css.match(/\.chapters \{[^}]*z-index: (\d+);/)?.[1]);
  assert.ok(layer > chapters, "the controls are below the chapters");
  // Shown only while the scene is on screen, so they never sit over the rest of the page.
  assert.match(css, /\.controls \{ display: none; \}/);
  assert.match(stage, /root\.toggleAttribute\("data-live", onScreen\)/);
  // The layer itself lets clicks through to the panels.
  assert.match(css, /\.spatial\[data-gl\]\[data-live\] \.controls \{[^}]*pointer-events: none;/);
  assert.match(css, /\.controls > \* \{ pointer-events: auto; \}/);
});

test("nothing in the scene draws across the phone's screen", async () => {
  const engine = withoutComments(await source(ENGINE));
  const ring = engine.slice(engine.indexOf("const RING_FRAGMENT"), engine.indexOf("const linear"));
  // The orbit rings fade where they pass in front of the phone (owner's
  // report of 2026-12-19: a bright line ran over the app's heading).
  assert.match(ring, /uniform vec4 uCover;/);
  assert.match(ring, /step\(vClip\.w, uNear\)/);
  assert.match(ring, /color = vec4\(c \* uStrength \* clear, 1\.0\);/);
  assert.match(engine, /uCover\.value = \[/);
  assert.match(engine, /uNear\.value = depth;/);
});
