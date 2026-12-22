# YO Voice Website — Project Status

_Last updated: December 22, 2026_

## Summary

The marketing website at yovoice.app is now feature-complete: every page
referenced from navigation or the footer exists, has real content, and
every link/CTA resolves to something real. This document tracks what
changed in this pass and what's intentionally deferred.

## The homepage no longer shakes on a phone (December 22, 2026)

The owner filmed the live homepage in Chrome on an iPhone: while it scrolled,
the whole pinned picture jumped by up to 10 pixels a frame, and the header did
not. Every layer that jumped was `position: sticky`; the header is `fixed`.

- **Fix**: on touch screens the moving page's frames are `fixed`, and the two
  window heights are held in pixels while the browser's bars come and go.
  Rules: `docs/design/design-system.md`, "Steady under a finger".
- **Fewer long frames**: with the processor slowed four times and the song on,
  the longest frame of a whole scroll fell from 167–250 ms to 67–117 ms (three
  runs of each version, side by side).
- **Found on the way and fixed**: Back from another page now returns to the
  same moment of the homepage; a quick flick no longer shows a strip of an old
  scene at the edge of the ordinary sections.
- **Measured** in Chromium only: with bars that resize the page, 10 to 18 of 40
  steps used to move against the finger, now none. **Not checked**: Safari and
  a real iPhone, where the shaking itself happens; it cannot be reproduced here.

## The whole site in Kinetyka, a new homepage and the owner's song (December 22, 2026) — live since December 22, 2026

Published on the owner's word, from branch `claude/practical-euler-pboaeq`. The
owner asked for a site that is as alive as a big messenger's and led by the
app's new colours, chose direction B ("Loud and colourful") of three
prototypes, and then sent a song made in Suno.

- **Homepage** (`src/components/home/`): the product acts out its own sentence
  with a real 3D phone and the app's own screens. Complete as a still page
  without motion, WebGL or JavaScript. Rules: `docs/design/design-system.md`,
  "The homepage".
- **Every other page**: the app's palette, one typeface (Bricolage Grotesque),
  one headline scale, whole ribbons of light, one motion switch, a new link
  card (`tools/share-card.mjs`).
- **Song** (`public/audio/homepage.mp3`, 3:00, 4.06 MB, no tags): plays whole,
  only after "Keep playing", on every page but sign-in, account and admin.
  Preparation and measurements: `tools/homepage-track.md`.
- **The app next to it**: the new look is with testers in 3.9.6 (52) (Google
  Play internal testing and the internal TestFlight group; the external group
  was waiting for Apple's review) and in the web app, whose version still reads
  3.9.5 (51). `src/content/current-release.ts` holds both numbers and says what
  may be claimed; "My story" is in the app and is not announced here.
- **Where the captures are ahead of the app**: the recording screen without the
  straight line above the microphone (fixed on the app's main branch, after
  build 52 and the web release) and the dock's circle without its thin pale rim
  (still in the app). See `tools/capture-app-screens.md`.
- **Checked** in Chromium at 360 to 1920 px, moving, still, without
  JavaScript, in forced colours and at 200 % text. **Not checked**: Safari,
  Firefox, a real phone, smoothness on a real graphics card, and how the song
  sounds by ear.
- **Left for the owner**: whether to delete the components of the earlier
  homepages (nothing renders them), and the roadmap lines about Firefox
  recording and desktop apps.

## Sign-in pages in the app's look, and one sign-in for both (December 21, 2026) — live since December 22, 2026 (`e5a540e`)

Owner's choices of 2026-12-21: look "C · Wstęga" and a one-time code for the
sign-in (app repo ADR-286).

- **Look.** The seven pages under `src/app/(auth)/` use the app's Kinetyka
  palette and Bricolage Grotesque (`src/app/(auth)/fonts/`), scoped to the
  auth layout by the `.auth-kinetic` block in `globals.css`: one left-aligned
  column and a ribbon of eleven strands (`src/components/auth/auth-ribbon.tsx`),
  no card and no split stage. Sign-in logic, redirects and TOTP are unchanged.
  Looked at in a browser at 375, 768, 1280 and 1920 px for `/login`,
  `/register` and `/forgot-password`; `/verify-email`, the TOTP step and the
  error states need an account and were not looked at.
- **One sign-in.** `/app` (`src/app/app/page.tsx`) calls `resolveAppLaunchUrl`
  (`src/lib/auth/session-handoff-client.ts`): when the visitor signed in
  within the last five minutes it asks `createSessionHandoffV1` for a code,
  stores the verifier in the cookie `yo_handoff_v` (60 seconds,
  `Domain=yovoice.app`, `SameSite=Lax`, `Secure`) and opens the app with
  `#yo_handoff=<code>`. Any failure, a wait over four seconds, an older
  session or a preview domain gives the plain launch. Pure helpers and their
  tests: `src/lib/auth/session-handoff.ts`, `tests/session-handoff.test.ts`.
- **Shipped** after the backend and the app (record in the app repo's
  `docs/DEPLOYMENT.md`, "Sign-in hand-off"). `/cookies` describes
  sign-in storage in general terms and does not mention carrying the sign-in
  to `app.yovoice.app`; the owner decides whether to add a sentence. Not
  yet tested end to end with a real sign-in on production.

## Weather on Start: policy and the search switch (December 20, 2026)

App build 51 (3.9.5) has "Weather on Start" (off by default; the person types
a city, no device location). The privacy policy now says so in sections 3 and
5: the typed text and app language go to OpenStreetMap's Nominatim, the
picked city's coordinates rounded to two decimals go to MET Norway, both see
the IP address, neither gets an account identifier, and the city stays on the
device. Facts were checked against `lib/features/home/data/start_weather.dart`
in the app repo; `tests/start-weather.test.ts` pins them.

The apps read `https://yovoice.app/app-config/start-weather.json` before a
city search (`public/app-config/start-weather.json`, served with
`Access-Control-Allow-Origin: *` and five minutes of caching, set in
`next.config.ts`). To switch the city search off in every installed app,
change the file to `{"citySearch": false}` and deploy; to move it to another
server that speaks Nominatim's API, add `"citySearchHost": "host.example.org"`
(a bare lower-case host name). Nominatim's usage policy requires this switch:
https://operations.osmfoundation.org/policies/nominatim/

Not part of this change: the data declarations in App Store Connect and
Google Play (the owner's consoles).

## Spatial homepage (December 19, 2026, night)

The owner rejected the voice orb and asked for a futuristic 3D homepage with
the turning phone and all the information on one page. The homepage is now
one WebGL scene (a 3D phone with real English build 45 screens, flown through
by scrolling) with every chapter of the story in hologram panels and six FAQ
answers; a complete static page stays underneath for reduced motion and no
WebGL. The orb and its microphone access are removed (`microphone=()` on
every route again). No product promise or legal text changed. Details:
`docs/design/design-system.md`, "Spatial homepage". Deployed from `main`
(`498fa05`). Owner's report after the deploy: the screens looked cut off in
the phone and showed Polish sample names. The five captures were retaken with
English sample people and Servers, a phone's safe areas, a status bar and a
home indicator (`tools/capture-app-screens.md`), and the orbit rings now fade
where they pass in front of the phone. Branch `fix/home-captures-en`.

## Homepage "Żywy głos" (December 19, 2026, evening; superseded)

The owner found sketch B unprofessional and chose V1 · Kula of three working
prototypes: the hero is a living WebGL voice orb you can hold and talk to
(audio stays in the browser; the microphone is allowed on `/` only, with a
Pause animation button and reduced-motion, visibility and no-WebGL gates),
followed by three real English build 45 screens. No product promise or legal
text changed. Details: `docs/design/design-system.md`, "Living voice
homepage".

## Homepage sketch B "Start na plakacie" (December 19, 2026)

The owner found the homepage cheap and chose sketch B of three: the hero is
the app's Start drawn at poster size (sample content, labelled), the app's
dock of five tabs is the page's contents, and a Chats chapter joins How it
works, the live band and the trust strip ("Your people, your rules."). No
product promise or legal text changed. Details: `docs/design/design-system.md`,
"Start poster homepage".

## Homepage scroll cinema (September 2026)

At the owner's request (2026-09-26: the whole site should have the scroll
effect from a reference video, "strictly fitted to YO Voice") every homepage
section now moves with the scroll. A new "Inside YO Voice" story follows the
hero: a pinned phone turns through Home, Servers, Chats and Moments over
floods of their dock colours, a numbered rail of chapter links follows, and
"Stop scrolling. / Start talking." arrives behind the phone. The hero leaves
in depth; the Welcome sentence lights up word by word beside a voice wave;
YO Voice in a browser rises to nearly full screen and wipes through Home,
Chats and Friends (panning across each on a phone); the five Server kinds
stack as cards; the Premium ring spreads ripples; the Download cards are
dealt from a stack; and the homepage closes on "Be You." (/servers keeps the
plain Download section). No product claim changed.

It is progressive enhancement: `useCinema()` keeps the static layout on the
server, without JavaScript, under reduced motion and below 20rem x 32rem
(rem, so large text on phones and short windows get the static layout).
There is no scroll-snap, wheel handling, scroll library or timer;
`CinemaScrollAnchor` re-lands URL fragments, reloads and back/forward
arrivals once the cinema has grown the page. Rules, scope and contrast
guarantees: `docs/design/design-system.md`, "Scroll cinema"; where each
capture is used: `docs/design/current-screenshots.md`; pinned by
`tests/homepage-cinema.test.ts`.

The first cut was reviewed on four dimensions (visual QA at nine sizes,
accessibility, engineering and performance, truth and repository rules),
every finding was checked by an independent verifier, and the confirmed
findings were fixed; a final check re-verified every fix and its new
findings (a finale re-layout loop, restored positions after Back / Forward
and after following the hero arrow, a deep-link sweep, stale text after a
jump, forced-colour veils) were fixed too. Known limits: on phones the site
footer is taller than the screen, so at the very bottom "Be You." has
already scrolled off whole rather than resting under the header; arming the
cinema after load still ends in one commit of about 220-270 ms on a 4x
throttled phone (it was about 360 ms before it was deferred); the Welcome
wave and sentence drive one motion value per bar or word; native
find-in-page scrolling to a story chapter could not be exercised in
headless Chromium (the chapter text it would find sits at that chapter's
scroll position).

### Next-level pass (2026-09-27)

At the owner's request ("go a step further", plus a "last touch" and
alignment) the homepage was tightened and taken further:

- **One frame.** Every section, the header and the footer start on one edge
  (`.frame`, 1240 px plus gutters: 100 px at 1440, 340 px at 1920, 48 px at
  1280 and 1024, 20 px on phones); `/servers` moved onto it too. The header
  row joins the frame wherever it fits and switches to the menu below
  72.5rem; the bar grows with the visitor's text size
  (`--header-height: max(56px, 3.5rem)`), so its controls and focus rings
  stay inside it at 150-200 % text.
- **One opener.** Every section opens the same way (`SceneOpener`): a ruled
  eyebrow in the scene's ink, a title in one of two display sizes whose
  words rise out of their baseline once, and one lead. The words are split
  only while they rise, so screen readers and find in page read each title
  as written.
- **A real 3D phone.** The story's phone is WebGL (the new dependency
  `ogl` ^1.0.11, Unlicense, about 18 KB gzip with the engine, loaded lazily
  and only in the homepage cinema), textured with the same four captures.
  It is refused on software rendering, under 4 GB of device memory, with
  Save-Data and in forced colours, and hands back to the CSS phone (which
  stays mounted underneath) if it cannot keep up or loses its context. On
  wide screens the finale fans all four screens out under "Start talking.".
- **Motion language.** Shared durations, staggers and distances
  (`src/components/animations/motion.ts`), a pointer-leaning `MagneticCta`
  for primary actions, kinetic giant words that lean with the scroll speed
  (never after a jump), a voice line down the frame's edge on wide screens,
  and colour brought back later in the page (the story's violet seam into
  Welcome, the What you get room light, the finale flood).
- **Keeping the visitor's place.** Any jump the page makes (a fragment, a
  restored position) draws the scenes in place before the next paint, and
  when the layout changes under the visitor (reduced motion toggled, a
  phone rotated, a new window width) `CinemaScrollAnchor` puts them back in
  the same section, the same distance in.

The pass was reviewed again on the same four dimensions with an independent
verifier per finding, and the confirmed findings were fixed. Known limits:
the 3D phone is refused on software rendering, so headless browsers and
machines without GPU acceleration always see the CSS phone; between about
1160 and 1208 px, and at large text on wide windows, the header row keeps
the room its links need instead of sitting on the frame edge.

## Continue with Google / Apple (September 2026)

`/login` and `/register` now open with the same block the app has: "Continue
with Google" and "Continue with Apple", then "or with email". Behaviour
mirrors the app's `AuthService` on the web: Google is a popup with
`prompt=select_account`; Apple is a popup for `apple.com` with the `email` and
`name` scopes, gated by the app's `createAuthUri` availability probe (fails
closed; not configured = "Coming soon", unconfirmed = "Couldn't check — try
again", which probes again). A first sign-in bootstraps `users/{uid}` with the same
rule-safe `planUserProfileBootstrap` transaction as email registration
(non-fatal, reported to the console); the page's signed-in redirect is held
until that write settles. An account with an authenticator gets the TOTP step
on either page. Social accounts skip `/verify-email` and go where a login
would. Errors are worded in `getSocialAuthErrorMessage` (closing the window
says nothing). The block is identical on both forms, so the mode switch keeps
it still; the desktop card is now pinned at a stable offset so it no longer
re-centres when the taller form arrives. Branding exception for the two
provider marks: `docs/design/design-system.md`, "Legal hygiene"; providers and
owner steps: `docs/security/security-notes.md`, "Sign-in providers".

Verified with `npm run lint`, `npx tsc --noEmit`, `npm test` (228 tests) and
`npm run build`, then on the production build with Playwright at 1440, 834
and 390 px (plus 320 px): every Apple probe state forced by intercepting
`createAuthUri`; the Google and Apple windows opening with the right
provider, parameters and scopes; the switch keeping the block, email,
password and submit at the same Y at t=0 in both directions (and the block
and card still after); and, with Firebase's popup plumbing stubbed, the TOTP
step after Google on both pages, the "account exists", "popup blocked" and
"window closed" outcomes, and a new account's `users/{uid}` commit (keys
inside the plan only, redirect held until it settled). Real Google / Apple
OAuth cannot be completed in that environment and was not exercised.

### Production pass (same day)

- **Popup handler domain.** Google rejects
  `https://auth.yovoice.app/__/auth/handler` with `redirect_uri_mismatch`
  (checked live through `createAuthUri`; the app hit the same bug and moved,
  ADR-068 in the app repository). The SDK's `authDomain` is now derived from
  the project id, `<projectId>.firebaseapp.com`
  (`src/lib/firebase/auth-domain.ts`), so production needs no Vercel edit and
  `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` is no longer read (not required by
  `isFirebaseConfigured` either; every other key still is). The Report-Only
  CSP `frame-src` allows `https://yovoice-ec54a.firebaseapp.com` (the SDK's
  `/__/auth/iframe`); `auth.yovoice.app`, which the page no longer loads
  anything from, left the policy. Password sign-in and emailed action links
  never used the client `authDomain`.
- **Keyboard and screen readers.** The buttons are `aria-disabled`, never
  `disabled`, so focus stays on the pressed button through the popup and
  after it closes, and "Coming soon" is reachable with Tab. A polite status
  region says "Waiting for Google…", "Checking whether Apple sign-in is
  available…", "Google sign-in cancelled." and "Signed in with Google.
  Continuing…"; errors stay in the form's alert. The status is a second line
  under the name (≥ 4.5:1 when dimmed: recoloured, not faded), and the
  spinner is an open arc that keeps its shape in forced colours and stops
  under reduced motion, with the words carrying the state. "Back" from the
  second-factor step returns focus to the button (or password field) that
  led there.
- **Honest wording.** Apple's unconfirmed state says what failed:
  "Couldn't check — try again"; the pending state says "Checking…".
- **One attempt per tab** (`src/lib/auth/social-sign-in-flow.ts`). Switching
  Log in ↔ Create account while a window is open keeps the new form's block
  busy and its email submit off; the outcome (second factor, error,
  cancellation) lands on the form on screen, and a completed sign-in is
  navigated once, by that page's `RedirectIfAuthenticated`, when the
  profile-write hold is released. Forms no longer navigate after Google or
  Apple themselves.
- **320 px.** Both lines fit inside 48 px, so nothing moves when the Apple
  check answers (the "Coming soon" button used to grow to 56 px).
- **`/account/security`** shows a Google- or Apple-only account an honest
  panel (no YO Voice password; email change via support) instead of forms it
  could never complete, like `/account/delete`.
- **Pre-registered addresses**: the decision to rely on Firebase's
  authoritative-provider takeover of unverified password accounts, and its
  limits, is in `docs/security/security-notes.md`.
- New node tests: the Apple availability cache and probe (10), the per-tab
  flow and the derived auth domain (13), and the block's accessibility,
  wording and security-page contracts.

Verified with `npm run lint`, `npx tsc --noEmit`, `npm test` (258 tests) and
`npm run build`, then on the production build (dummy `.env.local` with the
production project id, so the derived handler is the real one) with
Playwright at 1440, 834, 390 and 320 px: the Google and Apple windows open on
`https://yovoice-ec54a.firebaseapp.com/__/auth/handler` and the SDK frames
`…firebaseapp.com/__/auth/iframe`; keyboard Tab + Enter keeps focus on the
button while the window is open and after it is closed, with "Waiting for
Google…" and then "Google sign-in cancelled." announced; every Apple state at
every width is 48 px, focusable, named, and ≥ 4.5:1; the fields do not move
when the probe answers (12 of 12 combinations); the switch keeps email,
password and submit at the same Y at t=0 in both directions (24 of 24 runs);
a switch mid-popup keeps the new form busy and delivers the second factor,
the error or the sign-in there, with exactly one router navigation; forced
colours and reduced motion as above; `/account/security` for a Google-only
and a password account. Real Google / Apple OAuth cannot be completed in that
environment (firebaseapp.com, apis.google.com, gstatic and appleid are
blocked by its egress proxy): the popup plumbing was stubbed.

Owner steps (consoles, not code): Firebase Authorized domains must list
`yovoice.app` and `www.yovoice.app`; the Google provider enabled (its OAuth
client already accepts the `firebaseapp.com` handler); the Apple provider
enabled with Services ID `app.yovoice.web`, whose return URL is the Firebase
callback `https://yovoice-ec54a.firebaseapp.com/__/auth/handler` the app
already registered. `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` can be deleted from
Vercel. A real new-account and returning-account sign-in with each provider
on production remains the release evidence.

Known gaps: at 200 % text-only zoom on phone widths the email and password
inputs (not the new block) still force a horizontal scroll. On `/login` a
password sign-in (and a completed second factor) still calls
`router.replace` twice for the same destination, once from the form and once
from `RedirectIfAuthenticated`; it predates this work and lands on the same
page.

## Auth switch (September 2026)

`/login` and `/register` now share one animated surface: the page title said
large in the brand panel with a stylised waveform of that phrase, and a `Log in |
Create account` switch. Switching modes blurs the old title out, says the new
one letter by letter at one even size, runs a front across the waveform and
unfolds only the rows that differ, so shared fields never jump. The other auth
pages are unchanged. Rules and the documented exception:
`docs/design/design-system.md`, "Auth switch". Verified with `npm run lint`,
`npx tsc --noEmit`, `npm test`, `npm run build` and screenshots plus seeked
animation frames at 1440, 834 and 390 px; real sign-in is not exercised by
that local check (dummy Firebase config).

## Slim redesign (September 2026, branch `slim/website`)

The site now speaks the app's "Slim" visual language: presentation changed,
content and behaviour did not.

- **Tokens**: new `--radius-field`, `--radius-card`, `--live` / `--on-live`,
  `--shadow-float` and `--header-height` beside the 21 palette tokens pinned
  by `tests/design-system.test.ts`; an `@theme inline` block exposes them as
  Tailwind colour utilities.
- **Surfaces**: `.panel` (flat surface, hairline, 16 px radius) replaced the
  blurred, glowing `.glass-panel`; buttons, fields, chips and badges lost their
  gradients, glows and sheen. The hero keeps its rotators, gradient headline and
  one calm radial glow; every other section sat flat until the homepage
  scroll cinema (see "Homepage scroll cinema").
- **Chrome**: 56 px header, full-screen mobile menu with focus trap and scroll
  lock, four-column footer.
- **Auth and account**: one surface instead of a card in a card; one `<h1>` per
  page; alerts on the semantic status tokens with icon and label.
- **Cleanup**: removed the `.glass-panel` alias, `.glass-panel-glow`, unused
  glass/glow tokens and background textures, 17 zero-import components and
  hooks (old hero orbit/deep-space art, `ui/card|chip|badge|loader|tooltip|
  avatar-portrait`, `stats-section`, `product-experience-section` and its
  showcase/room previews) and the five scaffold SVGs from `public/`. Each was
  confirmed to have no import in `src` or `tests`; `src/lib/public-showcase.ts`,
  `hooks/use-public-stats.ts` and `public/logos/yovoice-logo.png` (linked from
  Firebase emails) stay.
- Rules live in `docs/design/design-system.md` ("Slim rules", "Legal
  hygiene").

## What shipped this pass

### Navigation & footer
- Top nav and footer previously pointed at homepage-only anchors
  (`#experience`, `#community`, etc.) or `mailto:` placeholders. They now
  route to real pages everywhere on the site, not just the homepage.
- The header's global "Download" CTA (desktop + mobile menu) had the same
  anchor bug — fixed to route to `/download`.
- Fixed `<header>`/`<footer>` being nested inside `<main>` across every
  layout (marketing, homepage, account) — invalid landmark structure that
  breaks screen-reader navigation.
- Removed ~20 confirmed-dead, zero-import scaffold files (empty
  `components/ui/*`, `config/*`, `constants/*`, `lib/downloads/*` stubs).

### Pages built from scratch
These routes previously had an empty directory (`.gitkeep` only, no
`page.tsx` — a 404 in production). All now have real, product-accurate
content, SEO metadata, and are in `sitemap.xml`:

- **Legal**: Privacy, Terms, Cookies — grounded in the app's actual data
  practices (Firebase, LiveKit, Resend, no ad tracking today).
- **Support**: FAQ (working accordion), Help Center, Safety, Status,
  Contact.
- **Company**: About, Roadmap, Careers.
- **Product**: Features, Community, Clubs, Achievements — Achievements
  content is grounded in the real 10-track / 6-tier catalog
  (`lib/features/achievements/data/achievement_catalog.dart`) in the
  Flutter app, not invented copy.

`/download` already existed and was extended rather than rebuilt (see
below).

### Download flow
- **Desktop**: Download → Login/Register → Verify email → Download. The
  page now also checks `emailVerified`, not just auth — previously an
  unverified account could reach installer links.
- **Mobile**: Download → App Store / Google Play status ("Coming soon") —
  no login required. Detected client-side via `useIsMobile`
  (`useSyncExternalStore` over `navigator.userAgent`); previously mobile
  visitors hit the same login wall as desktop.
- Fixed Login ↔ Register cross-links dropping the `?redirect=` param —
  previously, a visitor who needed to register (not just log in) at the
  download gate lost their way back to `/download` after verifying.

### Other
- Added a real `/api/health` endpoint; the Status page does a live
  client-side check against it rather than showing fabricated uptime
  numbers.
- Added a branded 404 page (previously the bare Next.js default).
- `sitemap.ts` only listed 4 routes — now lists all public pages.

## Known limitations / honest gaps

- **Contact form**: uses `mailto:` links, not a backend-processed form —
  there's no email-sending infrastructure wired into the website (the
  Resend integration that exists is Firebase Auth's transactional email,
  not a general API key this site can use). Revisit if/when a proper
  support inbox or ticketing flow is wanted.
- **In-app abuse reporting**: doesn't exist yet in the Flutter app (only
  blocking does). The Safety page is explicit about this and gives a real
  email-based reporting path instead of pretending a report button exists.
- **Careers**: no open roles — page says so honestly rather than listing
  fake jobs.
- **Social links**: the footer's destinations live in `siteConfig.social`
  (`src/config/site.ts`). GitHub, Instagram (`@yovoice.app`) and
  `hello@yovoice.app` are real. LinkedIn has no company page yet, so
  `social.linkedin` is unset and the footer renders no LinkedIn icon at all
  — the old `https://www.linkedin.com/` placeholder is gone rather than
  pointing people at LinkedIn's front page. Set the field to bring the icon
  back the day the page exists.
- **`app.yovoice.app` DNS**: live and canonical. The website launch route
  normalizes legacy Firebase Hosting origins to `https://app.yovoice.app`.
- **Blog**: `src/app/(marketing)/blog/` is still an empty directory. Not
  linked from anywhere, so it isn't a broken link — just genuinely out of
  scope for this pass (wasn't in the requested page list).

## Verified

- `npm run lint` and `npm run build` clean after every milestone.
- Manually walked the site in a real browser: homepage, every new page,
  footer/nav link-by-link, FAQ accordion interaction, Status page live
  check, legal page table-of-contents anchors, mobile viewport rendering,
  and both download-flow branches (desktop gated on verification; mobile
  bypassing the gate entirely) using a real unverified test account.

## Deferred (explicit "future roadmap" per prior instruction)

Not touched in this pass — Flutter app UI-consistency pass, micro-
animations/premium polish, full accessibility pass, dark-theme polish,
icon/illustration replacement, premium onboarding flow, "App Store launch
readiness" pass. These remain queued until explicitly re-raised.
