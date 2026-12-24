import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

// The /updates walkthrough shows the web app, which reads 3.9.5 (51), as the
// app's own widgets draw it (tools/capture-app-screens.md). These replaced three frames of 3.0.0 (34) on
// 2026-12-22, and those had replaced four Polish Build 26 frames.
const CAPTURES = "public/screenshots/build-51";

/** What a visitor reads: the source without its comments. */
function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
}

/** Every capture a page names, through AppShot (`name`, `image`, `shot`) or a path. */
function captureNames(source: string): string[] {
  return [
    ...[...source.matchAll(/(?:\bname=|\bimage: |\bshot: )"((?:window|record|thread|start|quiet|mic|chats|send|servers?|friends|stopped|studio|quick)-[a-z-]+)"/g)].map((m) => m[1]),
    ...[...source.matchAll(/"\/screenshots\/build-51\/([a-z-]+)\.webp"/g)].map((m) => m[1]),
  ];
}

test("the /updates walkthrough shows only labelled 3.9.5 captures", async () => {
  const experience = await readFile(
    "src/components/sections/tester-build-experience.tsx",
    "utf8",
  );

  const images = [...experience.matchAll(/image: "([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(images, ["window-start", "window-chat", "window-server-friends"]);
  for (const image of images) await access(`${CAPTURES}/${image}.webp`);
  // No picture reaches the walkthrough by another way.
  assert.doesNotMatch(experience, /"\/screenshots\//);

  const labels = [...experience.matchAll(/label: "([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(labels, ["Home", "Chats", "Servers"]);

  // Labelled with the version they were captured in, on the page and for a
  // screen reader, and nothing older or later.
  assert.match(experience, /Screens of the web app, version 3\.9\.5 \(51\), in English, with sample people\./);
  const alts = [...experience.matchAll(/alt: "([^"]+)"/g)].map((m) => m[1]);
  assert.equal(alts.length, images.length);
  for (const alt of alts) assert.match(alt, /YO Voice 3\.9\.5/);
  const words = withoutComments(experience);
  assert.doesNotMatch(words, /3\.0\.0|Build \d+|3\.9\.[6-9]|3\.10|4\.0|GIPHY|f71a2ae2|89ce6a47/);
  assert.doesNotMatch(words, /Hub preserved|real desktop Hub|real Hub|Yeel|tester build|preview harness/i);
  // The label belongs to the pictures, so it may not follow the current build.
  assert.doesNotMatch(experience, /currentRelease/);
  assert.doesNotMatch(experience, /active users|people online/i);

  // The Build 26 frames are gone from disk, not merely unreferenced.
  for (const retired of ["home", "chats", "friends", "servers", "yeels"]) {
    await assert.rejects(() => access(`public/screenshots/build-26/${retired}-desktop.jpg`), retired);
  }
});

test("no page of the tour shows an older design as today's app, and every capture exists", async () => {
  for (const file of [
    "src/app/(marketing)/download/page.tsx",
    "src/app/(marketing)/features/page.tsx",
    "src/app/(marketing)/updates/page.tsx",
    "src/components/sections/latest-release-spotlight.tsx",
    "src/components/sections/tester-build-experience.tsx",
  ]) {
    const source = await readFile(file, "utf8");
    assert.doesNotMatch(source, /screenshots\/(?!build-51\/)[a-z0-9-]+\//, file);
    for (const name of captureNames(source)) await access(`${CAPTURES}/${name}.webp`);
    // Wherever there are people on a screen, the page says they are samples.
    if (captureNames(source).length > 0) assert.match(withoutComments(source), /sample people/i, file);
  }
  for (const id of ["friends", "community", "podcast", "family", "company"]) {
    await access(`${CAPTURES}/server-${id}-phone.webp`);
  }
});

test("tester-build experience keeps the three surfaces keyboard accessible", async () => {
  const experience = await readFile(
    "src/components/sections/tester-build-experience.tsx",
    "utf8",
  );

  for (const expected of [
    'role="tablist"',
    'role="tab"',
    'role="tabpanel"',
    "aria-controls=",
    "aria-labelledby=",
    "aria-selected=",
    "tabIndex={index === selectedIndex ? 0 : -1}",
    "buttons.current[next]?.focus()",
    "hidden={index !== selectedIndex}",
  ]) {
    assert.ok(experience.includes(expected), expected);
  }

  assert.match(experience, /ArrowLeft/);
  assert.match(experience, /ArrowRight/);
  assert.match(experience, /Home/);
  assert.match(experience, /End/);
  // Tabs, keys and panels all follow the one list.
  assert.match(experience, /% surfaces\.length/);
  assert.equal(experience.match(/surfaces\.map\(/g)?.length, 2);
});

test("walkthrough copy matches what the 3.9.5 frames show", async () => {
  const experience = await readFile(
    "src/components/sections/tester-build-experience.tsx",
    "utf8",
  );

  assert.match(experience, /a headline that says 3 new messages, and a wide button that says Listen, Mia/);
  assert.match(experience, /Chats selected, five conversations with unread counts, and an open chat with Mia/);
  assert.match(experience, /a Lounge that is live with four sample people, and the Lounge chat beside it/);
  // Claims of earlier designs that no frame shows any more.
  assert.doesNotMatch(experience, /All, Online, Requests and Blocked|Add friend and New message|navigation rail with More selected/i);
  assert.doesNotMatch(experience, /call setup and recovery changes are being exercised by internal testers/i);
  assert.doesNotMatch(experience, /Premium|Creator/i);
  assert.doesNotMatch(experience, /flawless|zero latency|publicly available/i);
});

test("feature copy keeps current capabilities honest", async () => {
  const features = await readFile(
    "src/app/(marketing)/features/page.tsx",
    "utf8",
  );
  const words = withoutComments(features);

  assert.match(features, /Friends, Community, Podcast, Family or Company/i);
  assert.doesNotMatch(words, /Build \d+|backend release gate/i);
  assert.match(features, /Episode recording is still switched off/i);
  assert.match(features, /on a private Server invites stay with its admins and moderators/i);
  assert.doesNotMatch(features, /sending invites and using its voice/i);
  assert.match(features, /responsive full-screen viewer/i);
  assert.doesNotMatch(features, /Yeel|Creator|Premium(?!-button)|Achievement|\/community/i);
  // The wheel of people is a phone screen; a computer asks after Stop.
  assert.match(features, /On a phone, your people come up around it while you talk/);
  // Calls work and are still being checked on real phones; both are said.
  assert.match(features, /We are still checking calls on real phones/i);
  assert.match(
    features,
    /quality still depends on the devices and network involved/i,
  );
  // GIFs shipped in Build 30 as a first-party catalogue of sixteen originals.
  assert.match(features, /Sixteen original YO Voice GIF animations ship in the app and can be sent in private Chats\./i);
  assert.doesNotMatch(features, /not available in any build/i);
  assert.doesNotMatch(features, /GIPHY|Android session continuity|Velvet Prism/i);
  assert.match(
    features,
    /English fallback where specialist screens are still being translated/i,
  );
  assert.doesNotMatch(
    features,
    /one (?:click|prompt).*(?:camera|microphone|notification)/i,
  );
  assert.equal(features.match(/On the web today\. Phone apps are in testing\./g)?.length, 1);
});

test("the pages about the app announce no plan the app team keeps to itself", async () => {
  for (const file of [
    "src/app/(marketing)/download/page.tsx",
    "src/app/(marketing)/features/page.tsx",
    "src/app/(marketing)/about/page.tsx",
    "src/app/(marketing)/roadmap/page.tsx",
    "src/app/(marketing)/updates/page.tsx",
    "src/components/sections/latest-release-spotlight.tsx",
  ]) {
    const words = withoutComments(await readFile(file, "utf8"));
    assert.doesNotMatch(
      words,
      /transcri|listen queue|question of the day|weekly recap|voice greeting|Yeel|YO Moments|\bcreators?\b/i,
      file,
    );
    assert.doesNotMatch(words, /end-to-end|encrypt|\d[\d,.]*\s*(?:users|downloads|people use)|tester build|release boundary|account contract/i, file);
    // No store badges, and nobody is invited to join the testing.
    assert.doesNotMatch(words, /apps\.apple\.com|play\.google\.com|testflight\.apple\.com|join (?:the )?(?:beta|testing)|become a tester/i, file);
  }
  // The roadmap gives no dates.
  const roadmap = withoutComments(await readFile("src/app/(marketing)/roadmap/page.tsx", "utf8"));
  assert.doesNotMatch(roadmap, /\b20\d\d\b|\bQ[1-4]\b|\b(?:January|February|March|April|June|July|August|September|October|November|December)\b|next (?:week|month|year)/);
});

test("the release spotlight on /updates features the confirmed current build without claiming public rollout", async () => {
  const spotlight = await readFile(
    "src/components/sections/latest-release-spotlight.tsx",
    "utf8",
  );

  // The number, the build and the date come from the record and its ledger
  // entry; the opening disappears rather than show a version without one.
  assert.match(spotlight, /mobile-build-\$\{currentRelease\.buildNumber\}-internal-testing/);
  assert.match(spotlight, /currentRelease\.version\.split\(" "\)/);
  assert.match(spotlight, /\{update\.release\.buildNumber\}/);
  assert.match(spotlight, /dateTime=\{update\.updatedOn\}/);
  assert.match(spotlight, /if \(!update\?\.release\) return null;/);
  const words = withoutComments(spotlight);
  assert.doesNotMatch(words, /\b\d+\.\d+\.\d+\b|\bBuild \d+/);

  // What 3.9.7 changed. The two screens beside it are still true of the app.
  assert.match(words, /New sounds, all played on one instrument\./);
  assert.match(words, /On a phone, the account menu grows out of the round button you tap\./);
  assert.match(words, /If an earlier call still counts as open, the app offers to end it\./);
  assert.match(words, /name="quiet-phone"/);
  assert.match(words, /name="mic-phone"/);
  await access(`${CAPTURES}/quiet-phone.webp`);
  await access(`${CAPTURES}/mic-phone.webp`);
  // Stories are not announced (current-release.ts says why).
  assert.doesNotMatch(words, /\bstor(?:y|ies)\b/i);
  assert.match(words, />Sample people</);

  assert.match(words, /On iPhone it is in internal testing, not a public\s+App Store or Google Play release/);
  // The web app is this version; Android testers have an older one, and its
  // number comes from the record, not a typed one.
  assert.match(words, /It is the web app you open today\./);
  assert.match(words, /Android testers still have \{currentRelease\.androidTesterVersion\}\./);
  assert.doesNotMatch(words, /both TestFlight groups|nextReleaseCandidate|Hub preserved/i);
  assert.doesNotMatch(words, /you can (?:now )?delete your account|processed within/i);
  assert.doesNotMatch(
    words,
    /matching web release is live|available to everyone|publicly available|GIPHY/i,
  );
});

test("the Servers page shows real 3.9.5 screens, never a drawing or an older frame", async () => {
  const [landing, explorer] = await Promise.all([
    readFile("src/components/servers/servers-landing.tsx", "utf8"),
    readFile("src/components/servers/server-explorer.tsx", "utf8"),
  ]);
  const source = `${landing}${explorer}`;

  assert.match(source, /\/screenshots\/build-51\//);
  assert.doesNotMatch(source, /screenshots\/(?:current|build-26|build-35)\//);
  for (const id of ["friends", "community", "podcast", "family", "company"]) {
    await access(`${CAPTURES}/window-server-${id}.webp`);
    await access(`${CAPTURES}/server-${id}-phone.webp`);
  }
  const words = withoutComments(source);
  assert.match(words, /Screens show sample people\./);
  // "Hub" is an internal component name, and no picture claims a live account.
  assert.doesNotMatch(words, /\bHub\b|Rooms destination|preview harness|fixture-fed/i);
  assert.doesNotMatch(words, /CSS mockup|concept render|87a2f996|\(35\)/i);
});

test("no visitor page describes Servers as gated or switched off", async () => {
  // Servers have been open to every signed-in account since 16 September 2026
  // (app ADR-197); only Podcast recording is still off.
  for (const file of [
    "src/components/servers/servers-welcome.tsx",
    // The scroll cinema (2026-09-26) moved the homepage copy into these.
    "src/components/servers/servers-welcome-parts.tsx",
    "src/components/servers/servers-welcome-cinema.tsx",
    "src/components/sections/welcome-features.tsx",
    "src/components/sections/welcome-features-parts.tsx",
    "src/components/sections/welcome-features-cinema.tsx",
    "src/components/story/story-chapters.ts",
    "src/app/(marketing)/community/page.tsx",
    "src/app/(marketing)/safety/page.tsx",
    "src/app/(marketing)/help-center/page.tsx",
    "src/components/premium/premium-plans-view.tsx",
  ]) {
    assert.doesNotMatch(
      await readFile(file, "utf8"),
      /backend release gate|not switched on yet|activation (?:remains |is )?gated|activation boundary|remains gated/i,
      file,
    );
  }
});
