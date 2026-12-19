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
  "src/components/hero/start-poster.tsx",
  "src/components/sections/home-scene.tsx",
  "src/components/sections/how-it-works.tsx",
  "src/components/sections/how-it-works-copy.ts",
  "src/components/sections/stage-phone.tsx",
  "src/components/sections/live-band.tsx",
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

test("sketch B: the Start poster and the Chats list are labelled sample content with relationships, not invented people", async () => {
  // Owner's choice 2026-12-19 (sketch B "Start na plakacie"): the hero shows
  // the app's Start at poster size with people, counts and a live Server, so
  // every such picture is one labelled image whose caption says it is sample
  // content, and the people are relationships everyone has, never names.
  const [poster, scene, hero] = await Promise.all([
    readFile("src/components/hero/start-poster.tsx", "utf8").then(withoutComments),
    readFile("src/components/sections/home-scene.tsx", "utf8").then(withoutComments),
    readFile("src/components/hero/hero-section.tsx", "utf8").then(withoutComments),
  ]);
  assert.match(hero, /<StartPosterPeople \/>/);
  assert.match(hero, /<StartPosterServers \/>/);
  for (const [file, source] of [["start-poster.tsx", poster], ["home-scene.tsx", scene]] as const) {
    for (const match of source.matchAll(/role="img"\s+aria-label="([^"]+)"/g)) {
      assert.match(match[1], /^Illustration of .+ with sample content: /, `${file}: an unlabelled picture`);
    }
    for (const match of source.matchAll(/\bname: "([^"]+)"|<b>([A-Z][a-z]+)<\/b>/g)) {
      const name = match[1] ?? match[2];
      assert.ok(["Mom", "Flatmate", "Team"].includes(name), `${file}: ${name} is not one of the sample relationships`);
    }
  }
  assert.match(poster, /<figcaption className="poster-caption">\s*Sample content: /);
  assert.match(scene, /<figcaption className="poster-caption">Sample content\.<\/figcaption>/);
  assert.equal(poster.match(/role="img"/g)?.length, 2);
});

test("sketch B: the dock is the page's contents, the five tabs of 1.0, each pointing at its part of the page", async () => {
  const [scene, page, hero, steps, live] = await Promise.all(
    [
      "src/components/sections/home-scene.tsx",
      "src/app/page.tsx",
      "src/components/hero/hero-section.tsx",
      "src/components/sections/how-it-works.tsx",
      "src/components/sections/live-band.tsx",
    ].map((file) => readFile(file, "utf8").then(withoutComments)),
  );
  const tabs = [...scene.matchAll(/\{ href: "#([a-z-]+)", Icon: \w+, label: "(\w+)"/g)].map((m) => [m[2], m[1]]);
  assert.deepEqual(tabs, [
    ["Start", "start"],
    ["Chats", "chats"],
    ["Record", "how-it-works"],
    ["Servers", "servers"],
    ["Profile", "your-rules"],
  ]);
  const all = scene + hero + steps + live;
  for (const [, id] of tabs) assert.match(all, new RegExp(`id="${id}"`), `nothing on the page has id ${id}`);
  assert.match(scene, /<nav className="frame poster-dock-frame" aria-label="Inside YO Voice">/);
  assert.match(page, /<HeroSection \/>\s*<HomeDock \/>\s*<ChatsChapter \/>\s*<HowItWorks \/>/);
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
    for (const match of source.matchAll(/\b(\d{2})\+|\b(?:aged?|over|from) (\d{2})\b|\b(\d{2}) years\b|\b(\d{2}) and over\b/gi)) {
      const age = match[1] ?? match[2] ?? match[3] ?? match[4];
      assert.equal(age, termsAge, `${file} names age ${age}, the Terms say ${termsAge}`);
    }
  }
});

test("scroll cinema 2.0: every moving scene has a static twin and moves only with the scroll", async () => {
  const sources = await read(HOME_FILES);
  // The hero and the closing pieces stay server components.
  for (const file of ["src/app/page.tsx", "src/components/hero/hero-section.tsx", "src/components/hero/start-phone.tsx", "src/components/sections/home-scene.tsx"]) {
    assert.doesNotMatch(sources.get(file)!, /^\s*["']use client["']/m, `${file} became a client component`);
  }
  // Nothing plays on its own: no timers, frames or triggered animations in
  // the new scenes (Reveal and the hero depth layers are the cinema's own).
  for (const [file, source] of sources) {
    assert.doesNotMatch(source, /setInterval|setTimeout|requestAnimationFrame|\banimate\(|autoPlay/, `${file} moves on its own`);
  }
  // Each stage picks its layout with the cinema gate, and both layouts keep
  // the section's id and heading.
  const steps = sources.get("src/components/sections/how-it-works.tsx")!;
  assert.match(steps, /cinema \? <HowItWorksCinema \/> : <HowItWorksStatic \/>/);
  assert.equal(steps.match(/id="how-it-works"/g)?.length, 2);
  assert.equal(steps.match(/id="how-it-works-heading"/g)?.length, 2);
  assert.match(steps, /useSceneProgress\(ref\)/);
  // All three steps stay in the document in the stage, so a screen reader
  // reads them wherever the scroll stops; the numeral is decoration.
  assert.match(steps, /HOW_IT_WORKS_STEPS\.map\(\(step, index\) => \(\s*<li key=\{step\.title\} className="stage-step"/);
  assert.match(steps, /className="stage-numeral" aria-hidden="true"/);
  const live = sources.get("src/components/sections/live-band.tsx")!;
  assert.match(live, /cinema \? <LiveBandCinema \/> :/);
  assert.match(live, /className="scene-live-flood"[^>]*aria-hidden="true"/);
  // The stage phone is a labelled illustration of placeholders.
  const phone = sources.get("src/components/sections/stage-phone.tsx")!;
  assert.match(phone, /role="img"/);
  assert.match(phone, /Illustration: the people are placeholders\./);

  const [page, cinema, css] = await Promise.all([
    readFile("src/app/page.tsx", "utf8"),
    readFile("src/components/animations/cinema.ts", "utf8"),
    readFile("src/app/globals.css", "utf8"),
  ]);
  assert.match(page, /<CinemaScrollAnchor \/>/);
  assert.match(cinema, /CINEMA_QUERY =\s*"\(prefers-reduced-motion: no-preference\)/);
  const scene = css.slice(css.indexOf("Scene homepage"));
  assert.doesNotMatch(scene, /@keyframes|animation:/);
  assert.match(scene, /@media \(prefers-reduced-motion: reduce\) \{\s*\.scene-cta, \.scene-live-action \{ transition: none; \}/);
  assert.match(scene, /@media \(forced-colors: active\)/);
});
