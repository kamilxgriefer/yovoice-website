import assert from "node:assert/strict";
import { access, readdir, readFile } from "node:fs/promises";
import test from "node:test";

import { nextTemplateIndex, serverChannelKinds, serverLaunchPolicy, serverTemplates } from "../src/content/server-templates.ts";

test("server types preserve approved order, ownership allowance and what is not possible yet", () => {
  assert.deepEqual(serverTemplates.map(({ id }) => id), ["friends", "community", "podcast", "family", "company"]);
  assert.deepEqual(serverLaunchPolicy, {
    stage: "Internal testing · open to every signed-in account",
    backendStage: "Open to every signed-in account",
    freeOwnedServers: 5,
    premiumOwnedServers: 30,
    unlimitedServerJoins: true,
    familyOwnerLimit: 1,
    preservesExistingEntitlements: true,
  });
  for (const template of serverTemplates) {
    assert.equal(template.tools.length, 3);
    assert.ok(template.scene && template.description && template.privacy);
  }
  for (const id of ["friends", "family", "company"]) {
    // The app refuses to make these public, and /safety says so.
    assert.equal(serverTemplates.find((template) => template.id === id)!.privacy, "Invite-only, never public");
  }
  // An event shows how many are coming, not their names.
  assert.doesNotMatch(serverTemplates.flatMap((template) => template.tools).join(" "), /\bwho is coming\b/i);
  const podcast = serverTemplates.find((template) => template.id === "podcast");
  assert.ok(podcast);
  // Podcast recording is still switched off in the app. The page says so in
  // its own line, never as one of the things that work, and only there.
  assert.match(podcast.limit, /episodes cannot be recorded yet/i);
  assert.match(podcast.scene, /Episodes cannot be recorded yet/i);
  assert.doesNotMatch(podcast.tools.join(" "), /record|replay|archive|episode/i);
  for (const template of serverTemplates) {
    if (template.id !== "podcast") assert.equal(template.limit, null, template.id);
    // `tools` is what works today, so no plan may be worded into it.
    assert.doesNotMatch(
      [template.headline, template.description, ...template.tools].join(" "),
      /\b(?:soon|planned|roadmap|will be able|in development)\b/i,
      template.id,
    );
  }
});

test("starter channels are real seeded channels from the app's server templates", () => {
  // English seed labels from the app's functions/servers/templates.js
  // (commit e8f0e0ce). The page calls them "Channels it starts with", so it
  // shows all of them, in the app's order, and never an invented name.
  const seeded: Record<string, string[]> = {
    friends: ["general", "memes", "Lounge", "Gaming", "Events", "Rules"],
    community: ["Announcements", "Rules", "general", "Questions", "Lounge", "LIVE Stage", "Events"],
    podcast: ["LIVE Studio", "Episodes", "Program", "discussion", "Questions", "Announcements", "Rules"],
    family: ["family", "Lounge", "Calendar", "Memories", "Shopping list"],
    company: ["general", "Announcements", "team", "projects", "HR", "Management", "Meetings", "Whiteboard", "Files"],
  };
  for (const template of serverTemplates) {
    assert.deepEqual([...template.channels], seeded[template.id], template.id);
    for (const channel of template.channels) {
      assert.ok(serverChannelKinds[channel], `${template.id}: ${channel} has a kind`);
    }
    assert.ok(seeded[template.id].includes(template.channel), `${template.id}: ${template.channel}`);
  }
  // Channels only some members can open are drawn with a lock.
  assert.equal(serverChannelKinds.HR, "restricted");
  assert.equal(serverChannelKinds.Management, "restricted");
});

test("preview keyboard navigation wraps in both directions and supports Home and End", () => {
  for (let index = 0; index < serverTemplates.length; index += 1) {
    assert.equal(nextTemplateIndex(index, "ArrowRight"), (index + 1) % 5);
    assert.equal(nextTemplateIndex(index, "ArrowLeft"), (index + 4) % 5);
    assert.equal(nextTemplateIndex(index, "Home"), 0);
    assert.equal(nextTemplateIndex(index, "End"), 4);
    assert.equal(nextTemplateIndex(index, "Tab"), index);
    assert.equal(nextTemplateIndex(index, "Escape"), index);
  }
});

test("real tabs link to panels and preserve focus without creating server actions", async () => {
  const source = await readFile("src/components/servers/server-explorer.tsx", "utf8");
  for (const expected of ['role="tablist"', 'role="tab"', 'role="tabpanel"', "aria-controls=", "aria-labelledby=", "aria-selected=", "tabIndex={selectedIndex === index ? 0 : -1}", "buttons.current[next]?.focus()", "hidden={index !== selectedIndex}"]) {
    assert.ok(source.includes(expected), expected);
  }
  // Servers have been open to every signed-in account since 2026-09-16 (app
  // ADR-197), so the rooms list what works today; the one thing that does not
  // (Podcast recording) comes from the template's own `limit`.
  assert.match(source, /What you can do there today/);
  assert.match(source, /template\.tools\.map/);
  assert.match(source, /\{template\.limit \? <p className=\{styles\.limit\}>\{template\.limit\}<\/p> : null\}/);
  assert.match(source, /Channels it starts with/);
  assert.doesNotMatch(source, /Build \d+|product direction|stay gated|does not mean server creation/i);
  assert.doesNotMatch(source, /firebase|httpsCallable|getUserMedia|setInterval|autoPlay|fetch\(/);
});

// The homepage welcomes, /servers explains the interface, /updates keeps the
// release ledger. Until 2026-09-16 the homepage did all three at once, which
// is why this test used to require the tester-build walkthrough there; the
// owner's correction moved that content, so the assertion moved with it. The
// truthfulness assertions below are unchanged — they follow the components.
test("the welcome homepage, the server route and the updates ledger each keep their own job", async () => {
  const [home, route, updates, landing] = await Promise.all([
    readFile("src/app/page.tsx", "utf8"),
    readFile("src/app/(marketing)/servers/page.tsx", "utf8"),
    readFile("src/app/(marketing)/updates/page.tsx", "utf8"),
    readFile("src/components/servers/servers-landing.tsx", "utf8"),
  ]);
  // A welcome: the headline and the phone first, then a Servers scene that
  // hands Servers to their own route (direction B, 2026-12-22).
  assert.match(home, /<Home\s*\/>/);
  const scenes = await readFile("src/components/home/home.tsx", "utf8");
  assert.match(scenes, /<Mark id="servers" \/>[\s\S]*?<Link href="\/servers"/);
  // Release-ledger content belongs on /updates, not on the welcome.
  assert.doesNotMatch(home, /<TesterBuildExperience\s*\/>/);
  assert.doesNotMatch(home, /<LatestReleaseSpotlight\s*\/>/);
  assert.match(updates, /<TesterBuildExperience\s*\/>/);
  assert.match(updates, /<LatestReleaseSpotlight\s*\/>/);
  // The full landing is the /servers route's job; the homepage gets the
  // welcome-sized version.
  assert.match(route, /<ServersLanding\s*\/>/);
  assert.doesNotMatch(home, /<ServersLanding\s*\/>/);
  assert.doesNotMatch(home, /<StatsSection\s*\/>/);
  assert.doesNotMatch(landing, /<PublicShowcaseGrid\s*\/>/);
  // Every screen on the page is a real capture that exists on disk, not a drawing.
  const explorer = await readFile("src/components/servers/server-explorer.tsx", "utf8");
  const captures = [
    ...[...landing.matchAll(/"\/(screenshots\/[^"]+)"/g)].map((match) => match[1]),
    ...serverTemplates.flatMap(({ id }) => [`screenshots/build-51/window-server-${id}.webp`, `screenshots/build-51/server-${id}-phone.webp`]),
  ];
  assert.ok(captures.length >= 15, "the captures were found");
  for (const file of captures) await access(`public/${file}`);
  assert.match(explorer, /\/screenshots\/build-51\/window-server-\$\{template\.id\}\.webp/);
  assert.match(explorer, /\/screenshots\/build-51\/server-\$\{template\.id\}-phone\.webp/);
  // The live room is the largest thing on the first screen and loads first;
  // `priority` is deprecated in this version of Next.
  assert.match(landing, /fetchPriority: "high"/);
  assert.doesNotMatch(landing, /\bpriority\b/);
  // The people on the screens are samples, and the page says so.
  assert.match(landing, /Screens show sample people\./);
  assert.match(landing, /Sample people</);
  // One line on what is available, once, and the way into the app.
  assert.equal(landing.match(/On the web today\. Phone apps are in testing\./g)?.length, 1);
  assert.equal(landing.match(/href=\{APP_ENTRY_PATH\}/g)?.length, 2);
  // The limits come from the policy, and the page sells nothing.
  assert.match(landing, /own up to \{serverLaunchPolicy\.freeOwnedServers\} Servers/);
  assert.match(landing, /There is no limit on the Servers you join/);
  assert.match(landing, /Each owner has one\./);
  assert.doesNotMatch(`${landing}${explorer}${route}`, /premium(?!-button)|premiumOwnedServers/i);
  // No build ledger here: that is the job of /updates.
  const words = withoutComments(`${landing}${explorer}${route}`);
  assert.doesNotMatch(words, /Build \d+|\(35\)|87a2f996|tester build|Captured in YO Voice|currentRelease/i);
  assert.doesNotMatch(words, /activation stays gated|backend remains gated|switched off|release boundary/i);
  // The recording limit is stated by the template, once, not repeated here.
  assert.doesNotMatch(words, /recorded yet|recording/i);
  assert.doesNotMatch(landing, /Create server now|Start your server today|end-to-end encrypted|zero latency/i);
});

test("navigation and canonical route use Servers while the legacy marketing URL redirects", async () => {
  const [site, footer, redirect, sitemap] = await Promise.all([
    readFile("src/config/site.ts", "utf8"), readFile("src/components/layout/site-footer.tsx", "utf8"),
    readFile("src/app/(marketing)/clubs/page.tsx", "utf8"), readFile("src/app/sitemap.ts", "utf8"),
  ]);
  for (const source of [site, footer, sitemap]) {
    assert.match(source, /\/servers/);
    assert.doesNotMatch(source, /["']\/clubs["']/);
  }
  assert.match(redirect, /permanentRedirect\("\/servers"\)/);
});

test("Premium and Updates do not turn a planned allowance into a paid or shipped feature", async () => {
  const [premium, updates, faq] = await Promise.all([
    readFile("src/config/premium.ts", "utf8"), readFile("src/app/(marketing)/updates/page.tsx", "utf8"),
    readFile("src/app/(marketing)/faq/page.tsx", "utf8"),
  ]);
  assert.doesNotMatch(premium, /"Create Clubs"|"Create your own Clubs"/);
  // Servers are open (app ADR-197), so the allowance carries no launch
  // qualifier anywhere Premium is sold.
  assert.match(premium, /"Up to 30 Servers"/);
  for (const file of [
    "src/config/premium.ts",
    "src/components/premium/premium-plans-view.tsx",
    "src/components/sections/premium-section.tsx",
    // The homepage identity pills moved here with the scroll cinema.
    "src/components/sections/premium-identity.tsx",
    "src/app/(marketing)/premium/page.tsx",
  ]) {
    assert.doesNotMatch(
      await readFile(file, "utf8"),
      /after (?:Servers )?launch|once Servers launch|inactive while server backend activation is gated/i,
      file,
    );
  }
  assert.match(premium, /Free includes 5 owned Servers/i);
  assert.match(premium, /Premium includes 30/i);
  assert.match(premium, /Joining stays unlimited for everyone/i);
  assert.match(updates, /open to every signed-in account/i);
  assert.match(updates, /Podcast recording remains disabled/i);
  assert.match(faq, /Podcast recording is switched off in the web app and in the phone apps we are testing/i);
  assert.match(faq, /Servers have been open to every signed-in account since 16 September 2026/i);
  assert.match(faq, /the server enforces these allowances/i);
  assert.match(faq, /Yes\. The composer offers 16 original YO Voice GIF animations/i);
  assert.doesNotMatch(faq, /since Build \d+/i);
  // The current build comes from current-release.ts, so the answer cannot
  // name a build the ledger has moved past, and no next step is announced.
  assert.match(faq, /the newest test version is \$\{currentRelease\.version\}/);
  assert.doesNotMatch(faq, /nextReleaseCandidate/);
  // No Room or Club data was migrated, so the answer promises no carry-over.
  assert.match(faq, /Rooms and Clubs were replaced by Servers on 13 September 2026/);
  assert.doesNotMatch(faq, /carried over|data migration/i);
  assert.doesNotMatch(faq, /remains gated|backend gate is cleared|backend release gate|not presented as available|Build 27 is being prepared|gated backend|2\.0\.0 \(26\)/i);
  assert.doesNotMatch(`${faq}${updates}`, /GIPHY|Android session continuity|Build 27 (?:is|are) available/i);
});

test("notification preferences preserve backend IDs and gate follower settings on server eligibility", async () => {
  const source = await readFile(
    "src/app/(account)/account/notifications/page.tsx",
    "utf8",
  );

  for (const id of [
    "follow",
    "clubInvite",
    "clubInviteAccepted",
    "roomInvite",
    "broadcastInvite",
  ]) {
    assert.match(source, new RegExp(`id: "${id}"`), id);
  }

  // Labels mirror the app's notification_preferences_screen.dart.
  for (const [id, label] of [
    ["clubInvite", "Server invitations"],
    ["clubInviteAccepted", "Server invitation accepted"],
    ["roomInvite", "Voice channel invitations"],
    ["broadcastInvite", "Podcast invitations"],
  ]) {
    assert.match(source, new RegExp(`id: "${id}", label: "${label}"`), id);
  }
  assert.doesNotMatch(source, /Community invitation/);

  assert.match(source, /"publicProfiles", user\.uid/);
  assert.match(source, /snapshot\.data\(\)\?\.creatorAudienceVisible === true/);
  assert.match(
    source,
    /!group\.creatorOnly \|\| creatorAudienceVisible/,
  );
  assert.match(source, /Premium Creator/);
  assert.match(source, /age-verified/);
  assert.match(source, /explicitly opted in/);
  assert.match(
    source,
    /public, server-derived eligibility projection[\s\S]*not recomputed here/i,
  );
});

test("server CSS retains visible keyboard focus, selected state, responsive reflow and reduced motion", async () => {
  const css = await readFile("src/components/servers/servers-landing.module.css", "utf8");
  assert.match(css, /:focus-visible.*var\(--focus\)/);
  assert.match(css, /\[aria-selected="true"\]/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /forced-colors: active/);
  // One column first; the wide layouts are only ever added from a width up,
  // in rem, so a larger text size gets the narrow layout too.
  assert.match(css, /@media \(min-width: 48rem\)/);
  assert.match(css, /@media \(min-width: 64rem\)/);
  for (const rule of css.matchAll(/^\.(heroHead|roomGrid|step|owned|joined) \{([^}]*)\}/gm)) {
    assert.doesNotMatch(rule[2], /grid-template-columns|flex-direction: row/, `.${rule[1]} starts as one column`);
  }
  assert.doesNotMatch(css, /@media[^{]*\d+px/);
});

test("the one looping motion on /servers can be paused and is absent with reduced motion", async () => {
  const [css, landing, deck, layout] = await Promise.all([
    readFile("src/components/servers/servers-landing.module.css", "utf8"),
    readFile("src/components/servers/servers-landing.tsx", "utf8"),
    readFile("src/components/sound/sound-deck.tsx", "utf8"),
    readFile("src/app/layout.tsx", "utf8"),
  ]);
  const looping = css.split("\n").filter((line) => /\binfinite\b/.test(line));
  assert.equal(looping.length, 1, "only the ring of the speaking person loops");
  assert.match(looping[0], /^\s*\.speaking i \{ animation:/);
  const moving = css.match(/@media \(prefers-reduced-motion: no-preference\) \{\n\s*\.speaking i \{([\s\S]*?)\n\}/);
  assert.ok(moving, "the ring moves only when motion is welcome");
  // One switch for the whole site, in the corner of every page.
  assert.match(moving[1], /:global\(\[data-motion="paused"\]\) \.speaking i \{ animation-play-state: paused; \}/);
  assert.match(css, /@media \(scripting: none\) \{[\s\S]*?\.speaking i \{ animation: none; \}/);
  assert.doesNotMatch(landing, /Pause motion/);
  assert.match(deck, /onClick=\{\(\) => signals\.setPaused\(!signals\.paused\)\}/);
  // The deck leaves on sign-in pages; when it is back, its switch still tells the truth.
  assert.match(deck, /const \[paused, setPaused\] = useState\(\(\) => signals\.paused\);/);
  assert.match(layout, /<SoundDeck \/>/);
  // Every other animation waits for the same preference.
  for (const match of css.matchAll(/^.*\banimation(?:-name)?: (?!none).*$/gm)) {
    const before = css.slice(0, match.index);
    const query = before.lastIndexOf("@media (prefers-reduced-motion: no-preference) {");
    assert.ok(query > -1 && !/\n\}/.test(before.slice(query)), match[0].trim());
  }
});

test("on a phone the people come in below the words, never across them", async () => {
  const css = await readFile("src/components/servers/servers-landing.module.css", "utf8");
  const circle = css.match(/^\.circle \{([^}]*)\}/m)?.[1] ?? assert.fail(".circle");
  // Room above the circle: 2.5rem and one person. A person starts --from and half their own size above it.
  assert.match(circle, /margin: calc\(2\.5rem \+ var\(--disc\)\) auto/);
  assert.match(circle, /--from: calc\(2rem \+ var\(--disc\) \/ 2\);/);
  assert.match(css, /@keyframes gather \{\s*from \{ translate: calc\(-50% \+ var\(--from\) \* cos\(var\(--a\)\)\) calc\(-50% \+ var\(--from\) \* sin\(var\(--a\)\)\); \}/);
});

test("all five rooms stand open when scripts are off", async () => {
  const css = await readFile("src/components/servers/servers-landing.module.css", "utf8");
  const block = css.match(/@media \(scripting: none\) \{([\s\S]*?)\n\}/);
  assert.ok(block, "scripting: none");
  assert.match(block[1], /\.doorsFrame \{ display: none; \}/);
  // Tailwind hides `[hidden]` with an important rule inside `@layer base`;
  // an unlayered rule loses to it, so the override has to sit in that layer.
  assert.match(block[1], /@layer base \{ \.room\[hidden\] \{ display: grid !important; \} \}/);
  const preflight = await readFile("node_modules/tailwindcss/preflight.css", "utf8");
  assert.match(preflight, /\[hidden\][^{]*\{\s*display: none !important;/);
});

function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
}

test("Premium never sells Build 27-only benefits unless a phrase marks them as not active yet", async () => {
  // Incognito read receipts, typing visibility and the Yeels ranking boost
  // arrived in app commit 379d0934 (not in Build 26), and the Build 27 runbook
  // keeps the Premium privacy setter and listReelsV2 undeployed.
  const files = [
    "src/config/premium.ts",
    "src/app/(marketing)/premium/page.tsx",
    "src/components/sections/premium-section.tsx",
    "src/components/sections/premium-identity.tsx",
    "src/components/premium/premium-plans-view.tsx",
  ];
  const unreleased =
    /Incognito|read receipts?|typing visibility|(?:discovery|recommendation|Yeels) boost|privacy controls?|Presence & privacy/i;
  const qualified = /planned for a later release|not active yet/i;

  for (const file of files) {
    const text = withoutComments(await readFile(file, "utf8")).replace(/\s+/g, " ");
    // String literals and JSX text are split at their delimiters, so a
    // qualifier only counts when it sits in the same phrase as the benefit.
    for (const phrase of text.split(/["`<>{}]/)) {
      if (unreleased.test(phrase)) {
        assert.match(phrase, qualified, `${file}: "${phrase.trim()}"`);
      }
    }
  }
});

test("download surfaces never describe desktop apps that do not exist", async () => {
  // App docs/Roadmap.md §14: Windows/macOS installers — Status: Not started.
  const forbidden =
    /dedicated desktop application|builds prepared|Native desktop build|Apple Silicon and Intel builds/i;
  const sources = (await readdir("src", { recursive: true }))
    .filter((file) => /\.(?:ts|tsx)$/.test(file))
    .map((file) => `src/${file}`);
  assert.ok(sources.length > 50, "source files are scanned");
  for (const file of sources) {
    assert.doesNotMatch(await readFile(file, "utf8"), forbidden, file);
  }

  const [section, selector] = await Promise.all([
    readFile("src/components/sections/download-section.tsx", "utf8"),
    readFile("src/components/download/platform-selector.tsx", "utf8"),
  ]);
  assert.equal(section.match(/Desktop installers are not available yet/g)?.length, 2);
  assert.equal(selector.match(/Desktop installers are not available yet/g)?.length, 2);
  // The repository has no published releases, so no card may send visitors
  // to an empty GitHub Releases page.
  for (const source of [section, selector]) {
    assert.doesNotMatch(source, /\/releases\b|Check releases/);
  }
});

test("server type tabs keep subtitles whole, step text readable, the heading unsqueezed and focus unclipped", async () => {
  const css = await readFile("src/components/servers/servers-landing.module.css", "utf8");
  // Every declaration block that starts with the selector on its own line,
  // joined, so grouped rules such as `.a,\n.b { … }` are included.
  const block = (source: string, selector: string) => {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const matches = [...source.matchAll(new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`, "g"))];
    assert.ok(matches.length > 0, selector);
    return matches.map((match) => match[1]).join(" ");
  };
  const narrow = css.match(/@media \(max-width: 63\.99rem\) \{([\s\S]*?)\n\}/);
  assert.ok(narrow, "the block below the wide layout");

  // A2: subtitles wrap instead of being truncated.
  assert.doesNotMatch(css, /text-overflow:\s*ellipsis/);
  const subtitle = block(css, ".door small");
  assert.match(subtitle, /white-space: normal/);
  assert.doesNotMatch(subtitle, /nowrap|overflow: hidden/);

  // A1: the steps use the secondary text token, not translucent white, and
  // no text on the page is smaller than 17px.
  assert.match(block(css, ".step > p"), /color: var\(--text-secondary\)/);
  assert.doesNotMatch(css, /#ffffff[0-9a-f]{2}\b|rgba?\(255/i);
  for (const [, size] of css.matchAll(/font-size: (?:clamp\()?([\d.]+)rem/g)) {
    assert.ok(Number(size) >= 1.0625, `${size}rem`);
  }

  // V1: the explorer heading stacks above its description at every width, so
  // it is never squeezed beside it.
  assert.match(block(css, ".roomsOpener"), /display: grid/);
  assert.doesNotMatch(block(css, ".roomsOpener"), /grid-template-columns|flex/);

  // Focus clip: the mobile tab scroller reserves the full ring (width + offset)
  // on every side.
  const explorer = await readFile("src/components/servers/server-explorer.tsx", "utf8");
  assertScrollingTablistKeepsFocusVisible({
    label: "Server types",
    css,
    scrollerRules: [block(narrow[1], ".doors")],
    component: explorer,
    globals: await readFile("src/app/globals.css", "utf8"),
  });
});

// A horizontally scrolling tablist clips everything outside its padding box.
// Its padding on every side and its scroll-padding must hold the whole focus
// ring (outline width + offset, parsed from the module's :focus-visible rule),
// nothing may snap a focused edge tab back under the clip, and the component
// must scroll a focused tab fully into the strip.
function assertScrollingTablistKeepsFocusVisible(input: {
  label: string;
  css: string;
  scrollerRules: string[];
  component: string;
  globals: string;
}) {
  const { label, css, scrollerRules, component, globals } = input;
  const focus = css.match(/:focus-visible \{ outline: (\d+)px solid var\(--focus\); outline-offset: (\d+)px; \}/);
  assert.ok(focus, `${label}: focus ring rule`);
  const ring = Number(focus[1]) + Number(focus[2]);
  assert.ok(ring > 0, `${label}: ring size`);

  // The page gutter counts at its narrowest, read from the global styles.
  const gutter = globals.match(/:root \{[^}]*--gutter: ([\d.]+)rem;/);
  assert.ok(gutter, `${label}: --gutter`);
  const scroller = scrollerRules.join(" ").replaceAll("var(--gutter)", `${Number(gutter[1]) * 16}px`);
  assert.match(scroller, /overflow-x: auto/, `${label}: scroller`);
  const paddings = [...scroller.matchAll(/(?:^|[;\s])padding(?:-[a-z]+)*: ([^;]+);/g)];
  assert.ok(paddings.length > 0, `${label}: scroller padding`);
  for (const [declaration, value] of paddings) {
    const sides = value.trim().split(/\s+/);
    assert.ok(sides.length >= 1 && sides.length <= 4, `${label}: ${declaration.trim()}`);
    for (const side of sides) {
      const px = side.match(/^(\d+(?:\.\d+)?)px$/);
      assert.ok(px && Number(px[1]) >= ring, `${label}: scroller ${declaration.trim()} must hold a ${ring}px focus ring on every side`);
    }
  }
  const scrollPadding = scroller.match(/scroll-padding-inline: (\d+)px/);
  assert.ok(scrollPadding && Number(scrollPadding[1]) >= ring, `${label}: scroll-padding reveals the ring`);
  // A snap point would pull a focused edge tab back and clip its ring.
  assert.doesNotMatch(css, /scroll-snap-type/, `${label}: no scroll snapping`);

  assert.match(component, /scrollIntoView\(\{ block: "nearest", inline: "nearest" \}\)/, `${label}: reveal`);
  assert.match(component, /onFocus=\{\(event\) => revealTab\(event\.currentTarget\)\}/, `${label}: reveal on focus`);
}

test("Build app-area tabs keep the keyboard focus ring and the focused tab inside their scroller", async () => {
  const [css, component, globals] = await Promise.all([
    readFile("src/components/sections/tester-build-experience.module.css", "utf8"),
    readFile("src/components/sections/tester-build-experience.tsx", "utf8"),
    readFile("src/app/globals.css", "utf8"),
  ]);
  const rules = (source: string) =>
    [...source.matchAll(/(?:^|\n)\s*\.tabs\s*\{([^}]*)\}/g)].map((match) => match[1]);
  // These tabs scroll at every width, so the base rule (outside any media
  // query) must hold the ring, and no later .tabs rule may shrink it.
  const base = rules(css.slice(0, css.indexOf("@media")));
  assert.equal(base.length, 1, "one base .tabs rule");
  assertScrollingTablistKeepsFocusVisible({ label: "Base app-area tabs", css, scrollerRules: base, component, globals });
  const overrides = rules(css.slice(css.indexOf("@media")));
  for (const override of overrides) {
    assert.doesNotMatch(override, /(?:^|[;\s])padding(?:-[a-z]+)*:|overflow/, "a media query must not change the scroller box");
  }
  assert.match(component, /role="tablist"/);
  assert.match(component, /buttons\.current\[next\]\?\.focus\(\)/);
});

test("screenshot provenance stays out of the publicly served folder", async () => {
  // Everything under public/ is served from the site root, so screenshot
  // provenance notes live in docs/design instead.
  const screenshotFiles = await readdir("public/screenshots", { recursive: true });
  assert.ok(screenshotFiles.some((file) => file.endsWith(".webp")), "the captures were found");
  assert.deepEqual(screenshotFiles.filter((file) => /\.(?:md|mdx)$/i.test(file)), []);
  const provenance = await readFile("docs/design/build-26-screenshots.md", "utf8");
  assert.match(provenance, /source revision `d1c036b7`/);
  assert.doesNotMatch(provenance, /Build 27/);
});
