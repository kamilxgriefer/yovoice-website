# YO Voice website design system

Last reviewed: 2026-12-22 (the whole site moved to the app's Kinetyka look)

## Source of truth

The website mirrors the semantic Dark palette used by the Flutter application
in `lib/core/theme/app_palette.dart`. Website components consume the tokens in
`src/app/globals.css`; they should not copy raw colours into individual pages.

| Role | Website token | Dark value |
| --- | --- | --- |
| App background | `--background` | `#0B0420` |
| Top background | `--background-top` | `#170A33` |
| Surface | `--surface` | `#160C2E` |
| Muted surface | `--surface-muted` | `#100726` |
| Raised surface | `--surface-raised` | `#21143F` |
| Sunken surface | `--surface-sunken` | `#08031A` |
| Voice, first stop | `--primary` | `#FF3D9A` |
| Voice, middle stop | `--secondary` | `#FF9A3D` |
| Voice, last stop | `--audio` | `#3DE0FF` |
| Text on any of the three | `--ink` | `#211629` |
| Kinetic gradient | `--kinetic` | all three stops, left to right |
| Main action fill | `--action` | the first two stops |
| Links, small accents | `--accent` | `#FF7AB8` |
| Focus | `--focus` | `#3DE0FF` |
| Primary text | `--foreground` | `#F7F3FF` |
| Secondary text | `--text-secondary` | `#BCB3D6` |
| Tertiary text | `--text-tertiary` | `#9A90B8` |
| Decorative hairline | `--border` | `#33275A` |
| Edge of a control | `--border-strong` | `#7A6BA8` |

### Kinetyka on the website (2026-12-22)

The owner asked for a site that is alive and carries the app's new colours as
its leading theme. These rules are the whole look; every page follows them.

- **The night carries the page, the gradient carries the voice.** Magenta to
  orange to cyan appears on the main action, on the ribbon, on a recording or
  a sent voice message, and on the live ring. It is not a decoration for
  borders, icons, cards or headlines.
- **Ink on colour.** Text and icons on magenta, orange, cyan or any gradient
  are `--ink`. White measures 3.29, 2.11 and 1.58 to 1 there; ink measures
  5.27, 8.21 and 10.98.
- **One family.** Bricolage Grotesque, one variable file
  (`src/app/fonts/bricolage-grotesque-latin.woff2`, 132 KB), loaded in the
  root layout. Headlines are narrow and heavy (width 75 %, weight 800); text
  is set at full width, weight 400 to 650, 17 px on pages and never under
  15 px in running text.
- **One headline scale**, in `globals.css` and nowhere else: `.display-hero`
  (homepage), `.display-page` (every other h1), `.display-section` (h2),
  `.display-card` (h3), and `.lead` for the paragraph under a headline.
  Headlines are plain `--foreground`, in sentence case.
- **No small capitals.** The spaced uppercase label over a section is gone.
  If a heading needs a label, the heading is not clear yet.
- **One left edge.** Text, cards and buttons start on `.frame` (1240 px),
  the edge the header's lockup stands on. Nothing is centred on a page that
  reads from left to right.
- **People have colours.** A sample person is a glass avatar: a disc of
  `--surface-raised` tinted with the person's own hue, a thin ring and the
  initial in the light tone of that hue. Mia is teal, Marcus amber, Ada pink,
  Simon blue, Kate violet, Tom green, Zoe red, Leo coral. The same person has
  the same colour everywhere, and near every group of them the page says
  "Sample people".
- **The ribbon** (`PageRibbon`, `AuthRibbon`, the homepage's scene) is always
  eleven strands in the kinetic gradient. It never passes behind words, and
  it never ends in a straight cut: it leaves through the window's right edge,
  and its loose end fades out. The same goes for every glow and blur on the
  site (owner's rule, 2026-12-22): light is shown whole or not at all.
- **The corner of every page** (`SoundDeck`, in the root layout; not on the
  sign-in, account and admin pages) is one small device: the motion switch, a
  screen of dots, and the knob engraved "Keep playing".
  - The switch writes `data-motion="paused"` on `<html>` and tells
    `src/lib/pulse.ts`; everything that loops listens to one of the two, and no
    page draws a switch of its own.
  - The knob plays the owner's song, "Talk the Night Through", whole and again,
    from page to page, and stops it at any moment. Nothing sounds and nothing
    is fetched before the first press, and nothing is remembered afterwards.
    Its title runs through the dots once; then a speaker sends a wave on every
    beat. The screen is also the volume: drag across it, or use the arrow keys.
  - A page changes only how the song sounds, never its place, through
    `signals.setScene` and `signals.moment` (`tools/homepage-track.md`).
  - On phones and tablets (below 64rem, or a window under 30rem high) the
    switch and the screen tuck away while the visitor scrolls down, and come
    back on the way up, on touch and on focus. The knob stays, at least 60 px
    wide and always in the same place. The footer keeps room for the deck
    under its last row.
- **The light bar** (`LightBar`) runs along the header's lower edge in the
  kinetic colours and follows the page's pulse.
- **The link card** (`public/share-card.jpg`) is drawn by
  `tools/share-card.mjs` from the real Start screen and the current logo. Run
  it again when either changes.
- **Main action.** "Open YO Voice" is the one primary action on every page: a
  pill (`.premium-button`) in `--action` with an ink label. Others are
  `.premium-button-secondary`, `.premium-button-ghost` or a link.
- **Say it once, to a friend.** Release status is one plain sentence per page
  at most ("On the web today. Phone apps are in testing."). Version and build
  numbers live on /updates. Copy says what a person does and gets, never
  "release boundary", "account contract" or "tester build carries".

Success, warning, information and danger messages use paired foreground and
surface tokens. Product-update statuses use those pairs through
`.release-status`; colour never carries the status without an icon and label.

### Slim tokens (2026-09-19)

These sit beside the pinned palette above; they are new tokens, never new
values for the pinned ones.

| Role | Token | Value |
| --- | --- | --- |
| Field radius | `--radius-field` | `14px` |
| Card radius | `--radius-card` | `24px` |
| Button, chip and badge radius | `--radius-pill` | `999px` |
| Live state | `--live` / `--on-live` | `#FF335C` / `#16040A` |
| Floating chrome shadow | `--shadow-float` | `0 16px 40px rgba(0,0,0,.42)` |
| Fixed header height | `--header-height` | `max(56px, 3.5rem)` (grows with the visitor's text size) |
| Homepage frame | `--frame`, `--gutter`, `--edge` | `1240px`; `1.25rem` / `2rem` from 40rem / `3rem` from 64rem; `max(var(--gutter), (100% - var(--frame)) / 2)` |
| Homepage opener rhythm | `--opener-top`, `--section-bottom`, `--opener-gap` | header height + `clamp(2rem, 6svh, 4.5rem)`; section foot; opener-to-content gap |
| Homepage display sizes | `--type-scene`, `--type-column` | `clamp(2.5rem, 1rem + 5vw, 6rem)`, `clamp(2.25rem, 1.25rem + 3vw, 4rem)` |
| Story-to-Welcome seam (retired scenes) | `--seam` | `#170a33` |

The `@theme inline` block at the top of `globals.css` maps Tailwind's
`--color-*` namespace onto these tokens through `var()`, so utilities such as
`bg-primary`, `text-accent`, `border-border-strong` and `bg-live` carry the
token itself instead of a copied hex. The old glass and glow compositing
tokens are gone: no card, button, badge or ring glows. Two effects remain on
purpose: the fixed header's `backdrop-blur`, which keeps its links legible
over scrolled content, and the hero's single corner glow (see below). Two
owner-approved exceptions add more, each only where it is documented: the
auth switch's transient per-letter blur (see "Auth switch") and the
homepage's scene lighting and short focus pulls (see "Scroll cinema").

## Components and shape

- Bricolage Grotesque is the one text and display face (see "Kinetyka on the
  website").
- `.panel` is the one card surface: `--surface`, a 1 px `--border` hairline,
  `--radius-card`, no shadow and no blur. The transitional `.glass-panel`
  alias and the `.glass-panel-glow` gradient border were removed once every
  use had moved to `.panel`.
- Global classes in `globals.css` are deliberately unlayered, so they outrank
  any Tailwind utility left on the same element. Only new building blocks that
  must not outrank utilities (`.icon-tile`, `.feature-row`, `.status-alert`)
  live in `@layer components`.
- Primary actions use `.premium-button` (the `--action` pill, ink label, 48 px,
  weight 750); lower-emphasis actions use `.premium-button-secondary`
  (`--surface` with a `--border-strong` hairline) or `.premium-button-ghost`
  (no border). The classes own their geometry, so buttons carry only layout
  utilities (`w-full`, `mt-*`, `shrink-0`), not `min-h-*`, `px-*` or `text-*`.
- Fields use `.glass-field` (52 px, `--surface`, `--border-strong` hairline,
  `--radius-field`, 2 px `--focus` ring without glow). Labels and helper text
  use `--text-secondary` / `--text-tertiary`, not translucent white.
- Every field has a visible label above it, tied with `htmlFor`: on the auth
  forms `Input` / `PasswordField` draw `.field-label` (13 px / 600,
  `--text-secondary`, sentence case); the account pages keep their small
  uppercase label. A placeholder is only an optional example
  (`you@example.com`), never the field's only name: at 200 % text on a phone
  it is cut off inside the field. Hints and errors are linked with
  `aria-describedby`.
- Chips (`.chip`, `.chip-active`) and badges (`.badge-*`) sit on the surface
  with a hairline; the active chip is solid `--primary`, the live badge is
  `--live` / `--on-live`.
- Alerts use `.status-alert` on the paired status tokens
  (`--success`/`--success-surface`, `--warning`/`--warning-surface`,
  `--info`/`--info-surface`, `--error`/`--danger-surface`) and always carry an
  icon and a text label.
- The navigation preview uses the app's navigation surface, outline and inactive
  text tokens. Pearl is intentionally shown only where the product preview
  demonstrates the optional app appearance; the marketing shell remains Dark.
- Release highlights use one shared pattern: `.release-spotlight` for a
  cross-page release summary, `.release-build-orb` for the build identifier and
  `.release-scope-card` for capability groups. The first ledger entry may use
  `.release-card-featured`; ordinary historical cards use `.panel`.
- Decorative icons are hidden from assistive technology. Meaningful icons sit
  beside a visible label or receive an explicit accessible name.

## Slim rules

- Chrome is thin: a 56 px fixed header (`--header-height`, which grows with
  the visitor's text size so its controls and focus rings stay inside it), 14 px links, one
  primary action ("Open YO Voice"). Its actions are 36 px pills
  (`.header-action`), centred above the 4 px strip of light with 8 px of air on
  both sides (owner, 2026-12-22). Pages pad their top by the header height
  rather than by a hard-coded 80 px.
- One accent. Highlighted words in section headings use solid `--accent`.
  Gradient text exists only on the hero headline ("your voice.", see "Scene
  homepage"; before 2026-12-06 "Start talking."), with
  `.text-gradient-descender-safe`; the lockup tagline and every other
  highlight are solid `--accent`, and the scroll cinema's giant words are
  solid or outlined. The premium ring keeps its conic gradient as its one
  ornament, without a glow on the ring itself; on the homepage the scroll
  cinema may light the space around it (see "Scroll cinema").
- No decoration behind content: no deep-space background, blurred blobs,
  grid texture or particles outside the hero, which keeps one calm radial glow
  in its corner. The body's top-to-background gradient is the only page
  gradient. The homepage scroll cinema is the one exception; its decoration
  is listed there and is not reused on other pages.
- No card in a card. A surface either is a `.panel` or sits on one; auth
  pages are a single surface, not a shell around an inner card.
- Feature lists are rows (`.feature-row`: a 40 px `.icon-tile`, title and
  description) in a two-column grid (one on phones), not boxes. With the
  scroll cinema on, the Welcome section's three answers (Talk, Stay, Share)
  stand in three columns and return to `.feature-row` in its static layout.
- Section type scale: eyebrow 11 px / 700 / `.12em` in `--text-tertiary`;
  section title 40 px desktop / 30 px phone, 800, `-0.025em`; copy 16 px / 1.6
  in `--text-secondary`. One `<h1>` per page. The scroll cinema may set a
  scene's title at display size (Inter 800, `-0.04em`, a `clamp()` that fits
  320 px); it is the only place a heading may be larger than the hero's
  `<h1>`. Homepage section openers use the ruled eyebrow (`.opener-eyebrow`:
  12 px / 700 / `.16em`, a 28-40 px rule, in the scene's ink) in both
  layouts, and one lead (`.opener-lead`: 34rem measure, 17 px, 18 px from
  64rem) in both layouts; `.eyebrow` stays for card labels and every other
  page except the Download section that `/servers` shares. Static layouts
  keep the rest of this scale, and an item title (`<h3>`) is never larger
  than its section title.
- Motion (framer-motion) is reserved for the hero rotators, the hero CTA
  spring, the menu and the homepage scroll cinema below. Use Tailwind v4's
  `motion-reduce:` variant for CSS transitions; scroll-driven motion is gated
  by `useCinema()` instead. The auth switch is the one other motion moment;
  it uses CSS and the Web Animations API, not framer-motion.

## Auth switch (Log in / Create account)

The owner-approved exception to "no decoration" and "motion is reserved"
(September 2026). It applies to `/login` and `/register` only; the five
mail-action and recovery pages keep the accounts panel with its three rings.

- **Stage.** The desktop brand panel shows the page's title said large
  (`.auth-spoken--stage`, Inter 800, up to 64 px, two lines for both titles)
  with the page's note under it, and a stylised waveform of that phrase (a
  hand-authored loudness contour) along the bottom edge. The waveform
  (`.auth-wave`, bars graded from `--accent` to `--primary`) is the panel's
  one ornament, in place of the rings, and the one gradient besides the
  body's. Below `lg` the same title, note and a 56 px waveform sit above the
  form. The title sizes against its column (container units), so enlarged
  text shrinks it rather than clipping it.
- **One size for every letter.** The title never varies weight or size per
  letter, at rest or in motion; only opacity, blur and the word's vertical
  position animate. Letters are inline spans so kerning is identical to a
  plain text run. The loudness contour of the phrase (`AUTH_MODE_VOICE` in
  `src/lib/auth/auth-mode.ts`) drives only the waveform.
- **Headings.** The visible title and note are decorative (`aria-hidden`,
  and the stage is not a named region); each page keeps its single `<h1>` and
  note as `sr-only` text from the same copy constants.
- **Switch.** `Log in | Create account` is a `<nav>` of two links with
  `aria-current="page"`, drawn as a segmented control whose pill slides.
  When the column is too narrow for "account" in half of it (200-300 % text
  or page zoom on a phone) the options stack and the pill slides down, so no
  word breaks inside. It
  keeps `?redirect=` (`authModeHref`). In forced-colours mode the current
  option is drawn in `Highlight`. It is hidden during the second-factor step,
  whose only way out is "Back to password" ("Back" when the step follows
  Google or Apple).
- **Transition.** About one second, once per switch, nothing loops: the old
  title blurs out while the new one arrives letter by letter; a front travels
  across the waveform, each bar ducking and springing slightly past its new
  height; rows that belong to one mode unfold (`AuthFold`) while the previous
  form's rows fold away (`AuthFoldAway`), so the email and password fields and
  the submit button start exactly where they were. The two pages have no
  `<Suspense>` around their forms, so the router keeps the old form on screen
  until the new one is ready instead of showing an empty boundary. The
  choreography plays once per switch (not again after the second-factor
  step). With `prefers-reduced-motion` the change is immediate: no fold, no
  label entrance, no pill or note transition.
- While the switch is on screen the auth column is pinned to the top
  (`.auth-shell`, `.auth-pane`) so the taller form never re-centres the page.
  On desktop the whole card is pinned too, at an offset that centres the
  taller Create account card: with the Google / Apple block both forms are
  taller than the brand panel's 640 px minimum, so a centred card would drift
  by half the height difference while the rows unfold.
- **Google / Apple block.** `SocialSignIn` sits first in both forms,
  rendered identically (same props, same probe state from a per-tab cache),
  so the switch never moves it and the fold choreography below it is
  unchanged: two full-width `.premium-button-secondary` buttons (48 px, 12 px
  apart), "Continue with Google" and "Continue with Apple", each with its
  provider mark, then the divider "or with email" in sentence case (hairline
  either side, `--text-tertiary`; not an all-caps eyebrow). The form's alert
  sits under the block, above the first field, so a social or a password
  error appears next to what caused it. A status or progress is a second,
  smaller line under the name (12 px / 600, as in the app), not a pill: the
  social buttons use 4 px block padding so both lines sit inside the 48 px
  minimum at every width down to 320 px, and nothing below moves when the
  probe answers or an attempt starts. While a provider window is open its
  button shows an arc spinner in place of the mark and "Waiting for
  Google…" (or Apple); the other button and the email submit wait. Apple
  mirrors the app's availability probe: "Checking…" with the spinner while it
  runs, "Coming soon" when the provider is not configured, "Couldn't check —
  try again" (probes again on press) when the probe could not confirm it.
- **Unavailable, not disabled.** The two buttons are never `disabled`: an
  unavailable one is `aria-disabled` (the pointer passes through it), so
  keyboard focus stays on the button that was pressed while its window is
  open and after it closes, and "Coming soon" stays reachable with Tab. A
  dimmed button is recoloured, never faded: border `--border`, name
  `--text-secondary` (8.7:1), second line `--text-tertiary` (5.7:1), mark at
  60 %. The button whose window is open keeps full colour. In forced colours
  a dimmed button is `GrayText`, and the spinner is an open arc, so it keeps
  its shape where every border takes one system colour; under reduced motion
  it stops turning and the words carry the state.
- **What is spoken.** A polite status region in the block says "Waiting for
  Google…", "Checking whether Apple sign-in is available…", "Google sign-in
  cancelled." and "Signed in with Google. Continuing…"; errors go to the
  form's alert like every other form error. Leaving the second-factor step
  ("Back", "Back to password") returns focus to the button or the password
  field that led there.

## The homepage (2026-12-22)

The owner chose direction B, "Loud and colourful", of three working
prototypes, and then sent the song that plays behind it. The page lives in
`src/components/home/`.

- **One sentence, acted out.** "Say it with your voice." is followed by the
  product doing it: Press. / Say it. / Send., one thread per person, "Drop in
  live.", the five Server types, "Your people, your rules.", the questions,
  and "Your turn". The words are in `copy.ts`, the people in `people.ts`, the
  Server types in `places.ts`; nowhere else.
- **One phone, always real.** The phone is a lit 3D object (ogl, WebGL 2) with
  the app's own screens on its glass. It turns and moves between scenes and is
  never swapped for a drawing. What steps out of it (a message, a person on
  the wheel, an event card) is a part of that same screen.
- **Colour floods the window** from the thing that was touched: magenta to
  orange out of the microphone, cyan for a live channel, each Server type in
  its app colour. A field opens and closes as a whole circle.
- **The page is complete without any of it.** `home.tsx` is a still page on the
  server; `home-stage.tsx` takes it over only when motion is allowed, WebGL 2
  is there and the pictures have loaded, at the exact pixel the still page
  stands on, and hands it back when motion is switched off. Scrolling is
  always the browser's own.
- **It dances to the song.** Letters, waveforms, rings, friends and the
  phone's light read `src/lib/pulse.ts`. Without music the same parts breathe
  on a quiet clock, so nothing depends on sound.
- **The still phones** (`home-*.webp`) are the scene's own first frames, baked
  by `tools/bake-home-phones.mjs`. Run it again after a pose, a light or a
  capture changes. They are imported in `pictures.ts`, so their address
  changes with their contents.
- **Steady under a finger.** On an iPhone the whole picture shook while it
  scrolled: every `position: sticky` layer was up to 10 px off for a frame,
  and nothing `fixed` was. So on touch screens the frames of the moving page
  (`.pin`) are `fixed`, and the script never writes to a frame, only to what
  is inside it. The first scene's words scroll natively, the last scene is
  moved in by the script. Window heights come only from `--short` and
  `--tall`: on touch screens `screen.ts` holds them in pixels, so a browser's
  bars cannot resize the drawing. With a mouse the frames stay `sticky`.
- **A frame of a scroll writes styles and nothing more.** No new text nodes,
  no attribute or variable that restyles the whole page, no picture sent to
  the graphics card while a colour opens. Before and after a change here,
  record a scroll at 390 px with the processor slowed four times and the song
  playing: at most one gap between two frames over 100 ms.
- Pinned by `tests/homepage.test.ts`, `tests/homepage-touch.test.ts` and
  `tests/homepage-sound.test.ts`. The
  sections below describe earlier homepages; their components are no longer
  rendered and wait for the owner's word before they are deleted.

## Spatial homepage (2026-12-19, superseded)

The owner rejected the living voice orb the evening it shipped ("słabo to
wygląda") and asked for "a futuristic version of the internet", with the
turning 3D phone the site once had and all the information on the one page.
He saw a working prototype, chose three improvements (arrival and speed, a
more real phone, hologram panels) and asked for it to be finished. It
replaces the whole homepage body (`src/components/spatial/`):

- One sticky stage (`spatial-stage.tsx`, engine `spatial-engine.ts`, ogl,
  WebGL 2) behind the whole page: a lit 3D phone with the real English build
  45 captures on its glass (recipe in `tools/capture-app-screens.md`), its
  reflection in the floor, a sea of points that carries voice rings, a
  waveform on the horizon, orbit rings and dust. Scrolling flies through it:
  the phone makes a full turn between chapters and changes its screen, each
  chapter has its own light, and fast scrolling stretches the dust into
  streaks. On arrival the phone flies in from the depth, once.
- Chapters (`spatial-chapters.ts`, `spatial-home.tsx`), in the order of the
  app's tabs: Hello (the `<h1>` "Say it with your voice." and the two ways
  in), Start, Chats, Record ("How it works", the three steps of
  `how-it-works-copy.ts`), Servers, Your rules, Get it (five phones in a
  row), then six questions from `/faq` in `<details>`. Each chapter's words
  sit in a hologram panel that leans toward the phone, follows the pointer
  and is lit by a cone from the screen's edge; on wide screens labels are
  pinned to places on the phone's screen. A rail at the bottom is real
  in-page navigation.
- Copy: the sentences repeat what the previous homepage and `/faq` already
  said; the FAQ answers are verbatim. No product promise or legal text
  changed. Nothing listens: the orb's hold-to-talk is gone and
  `Permissions-Policy` is `microphone=()` on every route again.
- The static page is complete by itself: the server sends every chapter with
  its capture as an image in a drawn phone frame. The scene is added on top
  only without reduced motion and with WebGL 2, through a dynamic import, and
  hands back to the static page on a lost context or when reduced motion is
  switched on. The page has the same length either way.
- Owner-approved motion exception: the scene moves by itself (the idle turn,
  the floor, the scan lines), so the stage has a "Pause motion" button (WCAG
  2.2.2) that stops all of it; it draws only on screen and in a visible tab,
  caps the pixel ratio (1.5, 2 on small screens) and drops to 1 on a device
  that cannot keep up. Canvas, labels and beam are hidden from assistive
  technology.
- Styles live in `spatial.module.css`, not in `globals.css`.
- Pinned by `tests/homepage-spatial.test.ts`.

## Living voice homepage (2026-12-19, superseded)

Superseded the same evening by "Spatial homepage" above; the orb, its
hold-to-talk, its styles and the homepage's `microphone=(self)` policy were
removed. Kept here as history.

The owner called sketch B unprofessional the same day and, from three
working prototypes, chose **V1 · Kula** ("Żywy głos"): design
`docs/superpowers/specs/2026-12-19-home-living-voice-design.md`, plan
`docs/superpowers/plans/2026-12-19-home-living-voice.md`. It replaces sketch
B's top of the page (below):

- Hero (`hero-section.tsx`, `voice-orb.tsx`): a WebGL voice orb that breathes
  and "speaks" with a speech-like envelope and leans toward the pointer; the
  cyan kicker; the `<h1>` "Say it with your voice." over the orb's lower half,
  whose words light up once on load; the sentence, the two actions and the
  availability note. Styles: the `.orb-*` block at the end of `globals.css`.
- Hold to talk: holding the orb (pointer, touch, Space or Enter) analyses the
  microphone level in the browser and drives the orb. Nothing is recorded,
  stored or sent; every way out closes the stream. `Permissions-Policy`
  allows `microphone=(self)` on `/` only; every other route keeps
  `microphone=()`.
- Owner-approved motion exception: the orb runs by itself, so the hero has a
  "Pause animation" button (WCAG 2.2.2); it stops off screen and in hidden
  tabs, draws one still frame under reduced motion, caps the pixel ratio at
  1.5, and falls back to a CSS orb without WebGL or after a lost context. The
  headline's one-time word reveal is the homepage's only keyframes.
- Real screens (`real-screens.tsx`): three English build 45 captures (Start,
  Chats, Servers; the app's preview harness, dark, sample people; recipe in
  `tools/capture-app-screens.md`) in phone frames, captioned "Real screens
  from YO Voice · sample people". Product previews are real captures again;
  the HTML-drawn poster, dock and Chats list of sketch B are gone from the
  page (`start-poster.tsx` stays unused, like `start-phone.tsx`).
- Pinned by `tests/homepage-living-voice.test.ts`.

## Start poster homepage (2026-12-19)

Superseded the same day by "Living voice homepage" above. The owner found the quiet phone of sketch A cheap ("tandetna") and chose
sketch B "Start na plakacie" from three sketches
(`C:/Users/mfvon/dev/yovoice-setup/strona-redesign-2026-12-19/szkice-strony-ABC.jpg`).
It keeps the Scene sections below (How it works stage, live band, trust,
closing call) and changes the top of the page:

- Hero: the app's Start at poster size (`start-poster.tsx`: cyan clock
  kicker, "3 new / voices.", four person tiles, the "Open · Mom" bar) beside
  the `<h1>` "Say it with your voice.", the sentence, the two actions and the
  availability note; under them a live Server card and three Server tiles.
  One column below 64rem (headline first), two from 64rem.
- Owner-approved change to "Product illustrations" for these pictures only:
  they may show people, counts and a live Server because each is one
  `role="img"` with an "Illustration of … with sample content:" label and a
  visible "Sample content" caption, and the people are relationships (Mom,
  Flatmate, Team), never personal names. They draw nothing the app does not
  do (no play-all queue).
- The dock: the five tabs of 1.0 as the page's contents (`HomeDock`), each a
  link to its part of the page (Start → hero, Chats → the Chats chapter,
  Record → How it works, Servers → the live band, Profile → the trust strip,
  now titled "Your people, your rules."). Record is raised in the middle.
- Chapters open with a cyan kicker naming their tab and a display title
  (`.poster-chapter-title`, `--type-column`).
- Styles are the `.poster-*` block at the end of `globals.css`; pinned by the
  sketch B tests in `tests/homepage-scene.test.ts`. `start-phone.tsx` stays
  in the repository, unused, until the owner decides its fate.

## Scene homepage (2026-12-06)

The owner chose sketch A "Scena" from three sketches
(`C:/Users/mfvon/dev/yovoice-setup/koncepcja-2026-12-06/strona-3-szkice.*`)
so the homepage tells the 1.0 story of app ADR-268 and looks like the app's
new Start (app ADR-270). It replaces the scroll cinema below on the homepage;
the cinema's files stay until the owner decides their fate.

- Order: hero (cyan kicker, `<h1>` "Say it with / your voice." with the last
  words in `.scene-gradient`, `--accent`→`--secondary`; one sentence; "Get the
  app" → /download and "Open in your browser" → /app; a one-line availability
  note) beside a phone; How it works (three steps); the red live band to
  /servers; the trust strip; the closing call. Styles are the `.scene-*`
  block at the end of `globals.css`.
- Owner-approved exceptions to the slim rules, on the homepage only: the
  primary action `.scene-cta` is a `--primary`→darkened `--secondary`
  gradient with a soft shadow, the live band is a darkened `--live`→`--secondary`
  gradient, and the closing panel a faint violet gradient. Fills under white
  text are darkened with black so the text keeps at least 4.5:1; the focus
  ring on the live band is white.
- The phone is a labelled illustration of Start in the quiet state every new
  account sees ("Quiet.", "Record something for your friends", Record,
  "+ New server", empty placeholder rows, the 1.0 dock). It shows no names,
  counts, durations, live card or play-all queue. Its sizes follow its own
  width (`cqw`), so one drawing serves every layout.
- Three layouts: one column below 48rem; from 48rem text beside a 16.5rem
  phone with steps and trust in three columns; from 64rem the sketch's
  proportions (21rem phone, 23rem from 80rem). Forced colours drop the
  gradient text and the outlined numerals.
- Scroll cinema 2.0 (owner's choice 2026-12-06), on the cinema layer of the
  section below (`useCinema`, `ScrollProgress`, `CinemaScrollAnchor`,
  `Reveal`, the hero depth layers): the hero comes apart in depth as it
  leaves; How it works is a pinned stage (`.stage`, 340svh) where the steps
  swap beside a giant outlined numeral and the phone's screen follows the
  scroll (`stage-phone.tsx`: Start, the "Send a voice message" picker, the
  recorder drawing its wave, the message landing in the chat, a voice reply
  playing; every person a grey placeholder); the live band floods red from
  its dot; the trust strip and the closing panel rise in. Everything follows
  the scroll and nothing plays on its own. Without the cinema (reduced
  motion, a window under 20rem wide or 32rem tall, before hydration) the
  static layouts above are drawn; all three steps stay in the document in
  both.
- The header and footer carry no Premium, Achievements, Community or Features
  link (ADR-268); "How it works" points at `/#how-it-works`.
- Pinned by `tests/homepage-scene.test.ts`.

## Scroll cinema (homepage, first version, retired 2026-12-06)

Its scenes are not rendered since the Scene homepage above; its shared
layer (the gate, `Reveal`, the hero depth layers, the scroll anchor and the
progress line) carries scroll cinema 2.0. The scenes' files stay until the
owner decides; `tests/homepage-cinema.test.ts` skips the checks that they
are rendered.


The owner-approved exception to "no decoration behind content", "motion is
reserved" and the section type scale (owner request, 2026-09-26: the whole
homepage should move with the scroll the way the reference sites do,
"strictly fitted to YO Voice"). It applies to `src/app/page.tsx` only. The
Download section also renders on `/servers`, where it keeps its entrances
but not the "Be You." finale (`<DownloadSection finale />` is the
homepage's alone). Only patterns are borrowed from the references (pinned
stage, 3D product turn, colour flood, numbered chapter rail, giant type
behind the product, expanding window, stacking cards, word-by-word reveal),
never their names, logos, colours or lines. A second pass (owner,
2026-09-27: "go a step further", plus a last touch and alignment) put every
section on one frame and one opener, brought the colour back later in the
page, and made the story's phone a real 3D object.

- **Frame.** Every homepage section's content starts on one edge: `.frame`
  (1240px plus `--gutter`: 1.25rem, 2rem from 40rem, 3rem from 64rem) and
  `--edge` for full-bleed stages, so text sits at 100px at 1440, 340px at
  1920, 48px at 1280 and 1024, 32px at 834 and 20px on phones. The footer
  and `/servers` sit on the same edge, and so does the header wherever its
  row fits; between about 1160 and 1208px, and at larger text sizes on wide
  windows, its row keeps the room its links need. Section openers are left-aligned; only the
  giant decorative lines, the things that belong to a centred picture (the
  story CTA, the hero phone's tabs) and the hero copy below `lg` are centred.
- **Openers.** Every section opens with `SceneOpener`
  (`src/components/animations/scene-opener.tsx`): a ruled eyebrow in the
  scene's ink (inside and Welcome `#c3a8ff`, What you get `#7de9ed`, Servers
  `#dca6ff`, Download `#d986ff`; Premium keeps its badge), the title in one
  of two display sizes — `.title-scene` clamp(2.5rem, 1rem + 5vw, 6rem) for
  Inside YO Voice, Welcome, What you get and Download; `.title-column`
  clamp(2.25rem, 1.25rem + 3vw, 4rem) for Servers and Premium — and one lead
  measure (34rem). The first time an opener comes into view its rule draws,
  the title's words rise out of their own baseline one after another (the
  move "Be You." closes the page on) and the lead follows; it is triggered,
  always finishes, is drawn in place after a jump (before the next paint)
  and at rest on focus. The words are split into spans only while their
  entrance waits or runs; before and after it the title is one run of text,
  so screen readers, find in page and copy read it as written. Without the
  cinema it is the same markup with `.section-title`. As the opener crosses
  the window it settles the last 32 px, finishing by the time its eyebrow
  reaches the voice line's head.
- **Motion language.** `motion.ts` (server-safe; `cinema.ts` re-exports
  it) holds the tokens every triggered move uses: `DUR` (micro .16, swap .32, text .56, block .9 s), `STAGGER` (word
  .03, line .07, item .08 s), `RISE` (text 16, line 24, block 36 px), `EXIT`
  (.28 s, `EASE_IN`, -16 px, 6 px blur), `SWAP`, `EASE_OUT`, `EASE_IN`,
  `EASE_IN_OUT`. Primary actions other than the hero's use `MagneticCta`
  (lean of at most 6 px toward a fine pointer on top of a 2 px lift, one
  voice ring on arrival that grows 10 px on every side; nothing for touch,
  keyboard or reduced motion); arrows in links
  nudge 3 px (`.arrow-nudge`); secondary links never move; cards stay flat.

- **Gate.** `useCinema()` (`src/components/animations/cinema.ts`) is false
  on the server and in the first client render, and true only while
  `(prefers-reduced-motion: no-preference) and (min-width: 20rem) and
  (min-height: 32rem)` matches. The thresholds are rem, so they follow the
  visitor's text setting: phones at 200 % text and short windows keep the
  static layout. A tall desktop window can keep the cinema at 150-200 %
  text, so every stage sizes its text to its content (What you get sizes its
  caption strip first and the picture from what is left). The value is
  deferred, so arming every scene after hydration is an interruptible
  background render rather than one long task.
- **The static layout is the contract.** It is what the server sends and
  what a visitor gets without JavaScript, with reduced motion or under the
  thresholds, and it reads well on its own. Both layouts of a scene render
  the same section `id` and `aria-labelledby`, the same headings and the same
  copy (`#inside` with `#inside-home|servers|chats|moments`, `#welcome`,
  `#features`, `#servers`, `#premium`, `#download`). `useScroll` and
  `useSceneProgress` run only in components mounted while the cinema is on.
- **Scroll is never taken over.** Pinned stages are `position: sticky`,
  `100svh`, inside a tall track (Inside YO Voice 495svh, 550svh from 64rem;
  What you get 320svh, 240svh on a portrait window); the Servers deck is
  sticky cards in normal flow. No scroll-snap, wheel or touch listeners,
  smooth-scroll libraries or `overflow: hidden` on `html` / `body`. The only
  programmatic scrolls are the story rail's pointer clicks (keyboard
  activation follows the native `#inside-*` link) and `CinemaScrollAnchor`,
  which re-lands a URL fragment, a reload or a back/forward arrival once the
  cinema has grown the page, and puts the visitor back in the same section,
  the same distance in, whenever the layout changes under them (the cinema
  switching on or off mid-visit, a phone rotated, a new window width).
  Restoration is `manual` on the homepage, and every such jump is instant
  and made as a relocation (`relocate`), so scenes draw in place. `<html data-scroll-behavior="smooth">` makes
  Next jump, not sweep, on navigation.
- **Nothing moves on its own.** No timers or loops. Scenes follow the
  scroll through one short spring (`SCENE_SPRING`) and jump, instead of
  fast-forwarding, when the page is relocated (one step of more than one and
  a half windows, or any jump `CinemaScrollAnchor` makes) or a scene mounts
  mid-page. The giant words' lean reads a relocation as standing still.
  Text never rests mid-fade: text blocks enter once and finish (`Reveal`,
  the story's chapter text on each chapter change, the What you get
  captions), and only pictures, floods and decoration are scrubbed. The hero
  tour and the premium ring's sweep are unchanged. Only `transform`,
  `opacity` and `clip-path` animate, plus a blur of at most 8 px on a heading
  entering or leaving, which always completes. The exceptions: the story's
  WebGL canvas; "Start talking." getting louder — its weight rises in coarse
  steps inside a box held at weight 800, so nothing around it reflows; the
  voice line's lit length (a `stroke-dashoffset` on one 2 px path and its
  clip rects); and the `MagneticCta` ring (`outline-offset` on one small
  element, once per pointer arrival). When a scene lands somewhere
  new (a link, a restored position, a scene mounting mid-page) it is drawn
  in place at once, triggered text included, without replaying its way
  there.
- **Scenes.**
  - Hero exit: the copy drifts up and softens to no less than 85 %; the
    device frames recline up to 16° and settle to 92 %; the corner glow
    follows the scroll out and the hero's foot darkens into the page.
  - Inside YO Voice (after the hero): a real 3D phone (WebGL, `ogl`, loaded
    only in the cinema as the story comes near) is lifted and spun into view,
    showing its dark glass back once, then turns through Home, Servers, Chats
    and Moments; its bevel catches the rim light of each destination's dock
    colour. It is refused on software rendering, low memory or save-data,
    drops its resolution and then hands back to the CSS phone if it cannot
    keep up, and hands back at once on context loss; the CSS phone (at most
    24° on Y and 22° on X) stays underneath as the fallback. Each capture
    swipes in behind an edge in the dock colour over a flood of the same hue;
    thin voice rings mark each hand-over; a numbered rail of links follows.
    In the finale "Stop scrolling. / Start talking." slide in behind the
    phone, leaning with the speed of the scroll, "Start talking." getting
    louder; the 3D phone makes one full turn and, on wide screens, the three
    other screens then fan out beside it under the words, while the CSS
    phone instead steps back below the line. "Start talking" and its note
    follow on the seam violet the stage fades into.
  - Welcome: opens with the shared opener on the story's violet, which
    settles into the page ground above the sentence; a waveform under the
    heading moves a little with every scroll step; the sentence lights up
    word by word (`WordReveal`, one copy of the text).
  - What you get: YO Voice in a drawn browser window (three dots, no
    address, no lock) rises from a laptop-lid tilt to nearly full screen and
    wipes Home → Chats → Friends with a caption each; on a portrait window
    the camera fills the stage's height with an honest crop and pans across
    each capture. The room takes the light of the view on screen (the
    story's flood colours with a smaller core; the window covers most of it,
    so overall it reads well under the story's strength, and it never
    reaches the heading), and each wipe carries the next view's light
    across it. The
    feature rows rise in after the stage.
  - Servers: the five kinds stack as cards beside the Channels sheet, which
    turns a step with each card; on short windows the heading scrolls on and
    the sheet alone stays beside the deck. Only uncovered cards move their
    waveform.
  - Premium: opens with the shared opener (its badge in the eyebrow slot);
    the ring grows into place on a Moments-magenta core, ripples spread from
    it, and the crown and pills slide out from behind it.
  - Download: opens with the shared opener, the four cards are dealt from a
    fanned stack (keyboard focus completes the deal), and the homepage ends
    on "Be You." over a violet flood, leaning with the speed of the scroll;
    it fills as the visitor reaches the bottom and stays filled.
    It is sized by the window's height as well as its width, so at the very
    end it sits whole under the header, or, where the footer is taller than
    the room (phones), has scrolled off whole.
  - A 2 px meter under the header shows how far down the homepage the
    visitor is, and from 64rem a thin voice line runs down the gutter just
    outside the frame from the story's end, pulses into each section's ruled
    eyebrow (Premium's badge) and becomes the baseline of the "Be You." wave
    (hidden behind pinned stages, in forced colours, and below 64rem, where
    the gutter is too narrow for it to read as anything but a second card
    edge).
- **Decoration, here only.** Deep full-bleed floods of the dock colours
  behind the story stage; one bright radial core behind a product (phone,
  browser window, Channels sheet, premium ring), never behind text; thin
  voice rings; glowing wipe edges and the rail's lit dot; the browser
  window's glare; the Servers deck's lit top edge and outlined numerals; the
  header meter's violet → magenta gradient; the hero's dusk gradient; the 3D
  phone's rim light and glass glare (at most +0.06 face-on, rising to a
  Fresnel sheen of about +0.2 at grazing angles while it turns); the What you get room
  light; the story-to-Welcome seam violet (`--seam`); the finale flood; the
  voice line. In the cinema sections share one ground and no hairlines
  between them; the static layout keeps its hairlines and the alternating
  grounds, and of all this only the story's soft dock-colour glow behind each
  phone remains there. Every decorative layer is `aria-hidden`.
- **Type.** Scene titles use the two opener sizes above (see "Slim rules"). The only
  giant words are the hero's line ("Stop scrolling. / Start talking.") and
  the site's tagline ("Be You."), solid or outlined, never gradient text,
  and `aria-hidden` because the `<h1>` and the site title already say them.
- **Contrast.** Any text visible at any scroll position meets WCAG AA
  against what is behind it at that moment. `WordReveal`'s unlit words are
  `#7f7689` (4.6:1 on `--background`). The story's chapter labels
  (`#c3a8ff`, `#dca6ff`, `#7de9ed`, `#eba6ff`) and copy read at 5.9:1 or more
  on their floods (`story-chapters.ts` holds each chapter's `ink`, `core` and
  `flood`). The hero copy never drops below 85 % opacity. A covered Servers
  card is shaded at most 0.08 while any of its text shows. Captions change
  by a triggered crossfade, never scrubbed.
- **Screen readers and focus.** In the cinema the story's visible heading
  and chapter text are `aria-hidden` copies; the real `<h2>` and one `<h3>`
  per chapter sit in visually hidden anchors inside the tall track at the
  scroll position where that chapter is shown, so focus-follow, find in page
  and `#inside-chats` land on the chapter that is on screen. The phone and
  its captures are `aria-hidden` there (the hero describes each screen); the
  static layout keeps a short alt per chapter. No link sits in a pinned
  stage except the story rail, which is drawn whenever it has focus;
  "Start talking", "See every feature" and the Servers links follow their
  stages in normal flow. A `Reveal` or dealt card that holds a link is drawn
  at rest the moment focus arrives. In forced colours the rail marks the
  current chapter in `Highlight`, and the scenes leave their decorative
  shades, glows and dimmers out so nothing veils a capture.
- **Captures.** Only `public/screenshots/current/` (provenance, and where
  each is used: `current-screenshots.md`). The story takes its captures and
  labels from the hero's `appScreens`. What you get shows the three /updates
  wide frames, and its note says the people and messages are sample content.
- **Colours.** Tokens wherever CSS can use them. Hex values appear only
  where framer-motion or a scene's script interpolates, or a scene needs a
  tint the palette does not have: the chapter floods, cores and inks and the
  finale tint in `story-chapters.ts` (the story and Servers opener inks in
  `story-shared.tsx` and `servers-welcome-parts.tsx` are chapter inks, and
  the What you get room light, the finale flood and the Premium glow are
  mixed from these with `animations/tint.ts`), the page ground where a
  gradient script fades to it, the story rail's interpolated accent, the
  ripple colours in `premium-identity.tsx`, the unlit words in
  `word-reveal.tsx`, and the greys of the drawn browser window
  (`welcome-features-parts.tsx`) and the hero's device frames
  (`app-screen-rotator.tsx`). The 3D phone's material and the voice line's
  lit colour are numbers in their scripts.

## Legal hygiene

- Borrow patterns, never names, logos, icons or colours of other products
  (for example other social or voice products). Such names may appear only in
  ADRs and code comments, never as a description of our own features in copy
  or UI.
- Exceptions that stay as they are: links to our own accounts (the footer's
  Instagram link to @yovoice.app and the matching `sameAs` entry, where the
  label names the service the link goes to) and historical release-ledger
  text in `src/content/product-updates.ts`, which is a factual record.
- Provider sign-in buttons (2026-09-24). "Continue with Google" and
  "Continue with Apple" on `/login` and `/register` carry the provider's own
  mark because Google's and Apple's branding rules require it on a button
  that signs in with them: the four-colour Google "G" unaltered (the app's
  `assets/icons/icon_google_g.svg`) and the Apple glyph in the label colour
  (`src/components/auth/provider-marks.tsx`). The label names the provider
  in one of the wordings both allow, and the two buttons are the same size
  and emphasis. The marks appear nowhere else: not in copy, feature lists,
  illustrations or any other control.
- App previews are captions on real captures; they never invent member names,
  counts or online states (see below).

## Product illustrations

- App previews are labelled illustrations, not simulated live accounts. They
  never contain fabricated member names, audience totals or online states.
- Room artwork follows the current consent boundary: a passive **Before you
  join** surface comes before **Join conversation**; only the connected state
  shows the room chat. The chat is shown open by default and visibly hideable.
- Account-readiness artwork may show the persistent verification reminder, but
  it must not imply that an email has been sent or verified without a real
  account action.
- A capture drawn inside device or browser chrome is still a labelled
  illustration: the chrome carries no live address, lock or account, and
  its caption says the people and messages are sample content.
- Dark is the website shell. Pearl appears as a clearly bounded application
  preview using the exact light `AppPalette` colours; it is not a second,
  partially implemented website theme.

## Interaction and accessibility

- Pointer and touch targets are at least 44 by 44 CSS pixels.
- Keyboard focus uses a visible two-pixel `--focus` outline with four-pixel
  offset. Do not remove it for mouse styling.
- Motion is optional enrichment. Components respect `prefers-reduced-motion`,
  avoid forced autoplay where possible and expose pause/manual controls.
- Text and controls must reflow at 320 CSS pixels and at 200% text zoom without
  horizontal page scrolling. Use `min-width: 0`, wrapping and `break-words` for
  user- or release-authored strings.
- Gradient display text reserves descender paint space via
  `.text-gradient-descender-safe`; do not place it in an overflow-clipped
  wrapper.

## Release-truth content

`src/content/product-updates.ts` is a release ledger rather than a roadmap.
Use `live` only after production verification, `testing` only when the named
tester channel actually has the build, `ready` when release gates are complete,
and `verification` for source work that still has rollout or physical-device
gates. Unfinished work belongs on the roadmap, not in Updates.

The website may surface a tester release on Home only when that surface reads
from the same ledger entry and repeats its distribution boundary. Build 19 is
labelled **Invited testing** because Google Play Internal Testing and both
TestFlight groups are confirmed; the copy must still say that public App Store
and Google Play release is a separate milestone.
