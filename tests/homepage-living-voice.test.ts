import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

/**
 * The homepage "Żywy głos" (V1 · Kula), the owner's choice of 2026-12-19
 * (`docs/superpowers/specs/2026-12-19-home-living-voice-design.md`): a living
 * voice orb you can talk to, then real English build 45 screens. These tests
 * read source, like the rest of the suite.
 */

const ORB = "src/components/hero/voice-orb.tsx";
const SCREENS = "src/components/sections/real-screens.tsx";
const CAPTURES = ["start-phone-en.webp", "chats-phone-en.webp", "servers-phone-en.webp"];

const source = (file: string) => readFile(file, "utf8");

test("the real screens exist, are English captures and are captioned", async () => {
  const screens = await source(SCREENS);
  for (const file of CAPTURES) {
    const info = await stat(`public/screenshots/build-45/${file}`);
    assert.ok(info.size > 20_000, `${file} is too small to be a capture`);
    assert.match(screens, new RegExp(`/screenshots/build-45/${file.replace(".", "\\.")}`));
  }
  assert.match(screens, /Real screens from YO Voice · sample people/);
});

test("only the homepage may use the microphone, and only for itself", async () => {
  const { default: config } = await import("../next.config.ts");
  const entries = await config.headers!();
  const policy = (source: string) =>
    entries
      .filter((entry) => entry.source === source)
      .flatMap((entry) => entry.headers)
      .filter(({ key }) => key.toLowerCase() === "permissions-policy")
      .at(-1)?.value ?? "";
  // Every other route keeps the microphone off (tests/auth-action-headers.test.ts).
  assert.match(policy("/:path*"), /microphone=\(\)/);
  // The homepage entry comes after the global one, so its value wins there.
  const home = policy("/");
  assert.match(home, /microphone=\(self\)/);
  assert.ok(entries.findIndex((e) => e.source === "/") > entries.findIndex((e) => e.source === "/:path*"));
  // Everything else in the homepage policy is the global one, unchanged.
  assert.equal(home.replace("microphone=(self)", "microphone=()"), policy("/:path*"));
});

test("the orb respects reduced motion, visibility and the pause button", async () => {
  const orb = await source(ORB);
  assert.match(orb, /^"use client";/);
  for (const needle of [
    "prefers-reduced-motion: reduce",
    "IntersectionObserver",
    "visibilitychange",
    "aria-pressed",
    "Pause animation",
    "Math.min(window.devicePixelRatio || 1, 1.5)",
  ]) {
    assert.ok(orb.includes(needle), `the orb lacks ${needle}`);
  }
});

test("hold to talk keeps audio in the browser", async () => {
  const orb = await source(ORB);
  assert.ok(orb.includes("getUserMedia({ audio: true })"));
  assert.ok(orb.includes("createAnalyser"));
  assert.ok(orb.includes("getTracks().forEach"));
  assert.doesNotMatch(orb, /fetch\(|XMLHttpRequest|MediaRecorder|sendBeacon|WebSocket/);
  assert.match(orb, /Nothing is recorded/);
  assert.match(orb, /Microphone is off/);
});

test("hold to talk stops on every way out", async () => {
  const orb = await source(ORB);
  for (const handler of ["onPointerDown", "onPointerUp", "onPointerCancel", "onPointerLeave", "onKeyDown", "onKeyUp", '"blur"']) {
    assert.ok(orb.includes(handler), `hold to talk misses ${handler}`);
  }
});

test("a lost GPU brings the CSS orb back", async () => {
  const orb = await source(ORB);
  assert.match(orb, /webglcontextlost/);
  assert.match(orb, /orb-fallback/);
});

test("the hero is the orb", async () => {
  const hero = await source("src/components/hero/hero-section.tsx");
  assert.match(hero, /import \{ VoiceOrb \} from "@\/components\/hero\/voice-orb";/);
  assert.match(hero, /<VoiceOrb \/>/);
  assert.match(hero, /<h1 id="hero-heading"/);
  assert.match(hero, /Say/);
  assert.match(hero, /voice\./);
  assert.match(hero, /href="\/download"/);
  assert.match(hero, /href=\{APP_ENTRY_PATH\}/);
  assert.match(hero, /phone apps in testing/);
  assert.doesNotMatch(hero, /start-poster/);
});

test("the page order", async () => {
  const page = await source("src/app/page.tsx");
  assert.match(page, /<HeroSection \/>\s*<RealScreens \/>\s*<HowItWorks \/>\s*<LiveBand \/>\s*<TrustStrip \/>\s*<ClosingCall \/>/);
});

test("the headline is lit once", async () => {
  const css = await source("src/app/globals.css");
  const block = css.slice(css.indexOf("Living voice homepage"));
  assert.ok(block.length > 100, "the living voice CSS block is missing");
  const word = block.match(/\.orb-word\s*\{[^}]*\}/)?.[0] ?? "";
  assert.match(word, /animation:/);
  assert.doesNotMatch(word, /infinite/);
  assert.match(block, /@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.orb-word[^}]*animation: none/);
});
