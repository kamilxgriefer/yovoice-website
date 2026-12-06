import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

/**
 * The homepage after the 1.0 decision (app ADR-268): sketch A "Scena", which
 * the owner chose on 2026-12-06. Like the rest of the suite these tests read
 * source. They pin the three things the owner asked for: the story is a voice
 * messenger for small groups, nothing promised is missing from the app, and
 * the surfaces that left the app's navigation are not sold here.
 */

const HOME_FILES = [
  "src/app/page.tsx",
  "src/components/hero/hero-section.tsx",
  "src/components/hero/start-phone.tsx",
  "src/components/sections/home-scene.tsx",
];
const CHROME_FILES = ["src/components/layout/site-header.tsx", "src/components/layout/site-footer.tsx", "src/config/site.ts"];

function withoutComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, " ")
    .replace(/^\s*\/\/.*$/gm, " ");
}

const read = async (files: string[]) =>
  new Map(await Promise.all(files.map(async (file) => [file, withoutComments(await readFile(file, "utf8"))] as const)));

test("the homepage, header and footer do not sell what left the app in 1.0", async () => {
  const sources = await read([...HOME_FILES, ...CHROME_FILES]);
  const retired = /\b(?:Premium|Achievements?|Reels?|Yeels?|Creators?|Creator Studio|Clubs?)\b/;
  const retiredRoutes = /["'`]\/(?:premium|achievements|community|features|clubs)\b/;
  for (const [file, source] of sources) {
    assert.doesNotMatch(source, retired, `${file} still names a surface that left the 1.0 navigation`);
    assert.doesNotMatch(source, retiredRoutes, `${file} still links to a retired surface`);
  }
});

test("the homepage promises nothing the app's main branch does not do yet", async () => {
  const sources = await read(HOME_FILES);
  // ADR-268 stages 2-6: the play-all queue, text under voice messages, the
  // question of the day, the weekly recap and the voice greeting.
  const planned =
    /play all|listen to (?:them )?all|one after another|in a row|transcri|text under|read (?:it|them) instead|question of the day|weekly recap|voice greeting/i;
  for (const [file, source] of sources) {
    assert.doesNotMatch(source, planned, `${file} promises planned work as if it shipped`);
  }
});

test("the phone is a labelled illustration that invents no people, counts or live state", async () => {
  const phone = withoutComments(await readFile("src/components/hero/start-phone.tsx", "utf8"));
  assert.match(phone, /<figcaption[^>]*>\s*Illustration of the Start screen/);
  assert.match(phone, /role="img" aria-label="Illustration of the YO Voice Start screen/);
  // The quiet state every new account sees, in the app's own words.
  assert.match(phone, />Quiet\.</);
  assert.match(phone, /Record something for your friends/);
  // No unread count, durations, audience or live card.
  assert.doesNotMatch(phone, /\b\d+\s*(?:new|people|members|online|listening|voices?)\b/i);
  assert.doesNotMatch(phone, /\b0:\d\d\b|\blive\b|na żywo/i);
});

test("the two ways in go where they say", async () => {
  const sources = await read(["src/components/hero/hero-section.tsx", "src/components/sections/home-scene.tsx"]);
  for (const [file, source] of sources) {
    for (const match of source.matchAll(/<Link href=\{?"?([^"}\s]+)"?\}?[^>]*>[\s\S]*?<\/Link>/g)) {
      const [whole, href] = match;
      if (/Get the app/.test(whole)) assert.equal(href, "/download", `${file}: Get the app`);
      if (/Open in your browser/.test(whole)) assert.equal(href, "APP_ENTRY_PATH", `${file}: Open in your browser`);
    }
    assert.match(source, /Get the app/);
    assert.match(source, /Open in your browser/);
  }
  // Phone apps are in testing: the hero says so next to the button.
  const hero = await readFile("src/components/hero/hero-section.tsx", "utf8");
  assert.match(hero, /phone apps in testing/);
});

test("an age on the homepage matches the Terms, or there is none", async () => {
  const [sources, terms] = await Promise.all([
    read(HOME_FILES),
    readFile("src/app/(marketing)/terms/page.tsx", "utf8"),
  ]);
  const termsAge = terms.match(/at least (\d+) years old/)?.[1];
  assert.ok(termsAge, "the Terms state a minimum age");
  for (const [file, source] of sources) {
    for (const match of source.matchAll(/\b(\d{2})\s*\+|\b(?:aged?|over|from) (\d{2})\b|\b(\d{2}) years\b/gi)) {
      const age = match[1] ?? match[2] ?? match[3];
      assert.equal(age, termsAge, `${file} names age ${age}, the Terms say ${termsAge}`);
    }
  }
});

test("the homepage is server-rendered and moves only on hover or focus", async () => {
  const sources = await read(HOME_FILES);
  for (const [file, source] of sources) {
    assert.doesNotMatch(source, /^\s*["']use client["']/m, `${file} became a client component`);
    assert.doesNotMatch(source, /framer-motion|requestAnimationFrame|setInterval/, `${file} moves on its own`);
  }
  const css = await readFile("src/app/globals.css", "utf8");
  const scene = css.slice(css.indexOf("Scene homepage"));
  assert.doesNotMatch(scene, /@keyframes|animation:/);
  assert.match(scene, /@media \(prefers-reduced-motion: reduce\) \{\s*\.scene-cta, \.scene-live-action \{ transition: none; \}/);
  assert.match(scene, /@media \(forced-colors: active\)/);
});
