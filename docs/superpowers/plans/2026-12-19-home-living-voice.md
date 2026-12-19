# Homepage "Żywy głos" (V1 · Kula) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the homepage hero and the drawn illustrations with a living WebGL voice orb (hold to talk) and real English build 45 captures.

**Architecture:** One client component `VoiceOrb` owns the canvas, its gates (reduced motion, visibility, pause, no-WebGL fallback) and hold-to-talk; the hero stays a server component around it. Real captures are static `.webp` files in `public/screenshots/build-45/`, shown by a server component `RealScreens` that replaces `HomeDock` and `ChatsChapter`. The Permissions-Policy allows the microphone for our own origin only.

**Tech Stack:** Next.js 16 (app router), React 19, raw WebGL 1, Web Audio `AnalyserNode`, Tailwind 4 + `globals.css`, `node --test` source tests; captures from Flutter `lib/dev/redesign_preview.dart` in a detached worktree of `yovoice`.

**Spec:** `docs/superpowers/specs/2026-12-19-home-living-voice-design.md`

## Global Constraints

- `Permissions-Policy` microphone becomes `microphone=(self)`; every other entry unchanged.
- Hold-to-talk copy promises exactly: nothing is recorded, stored or sent.
- Reduced motion: orb drawn once, still; headline lit at once. No WebGL: CSS orb.
- Visible "Pause animation" control in the hero (WCAG 2.2.2); 44 px targets; `--focus` ring.
- Orb pauses off screen and in hidden tabs; device pixel ratio capped at 1.5.
- No new npm dependency. No Premium / Reels / Creator copy. `/download` and `APP_ENTRY_PATH` targets unchanged; "phone apps in testing" stays in the hero.
- Captures: English, dark, populated, 390 px wide at 2x; caption "Real screens from YO Voice · sample people".
- Conventional Commits in English; nothing pushed or deployed without the owner.

## Review Focus

1. Microphone denied or unavailable (no `mediaDevices`, insecure context): the orb keeps speaking on its own and the button shows "Microphone is off" — test pins the message.
2. Pointer released outside the button or the tab losing focus while holding: the stream stops and the mic light goes off — test pins `pointercancel` / `blur` stop wiring.
3. Keyboard user: Space/Enter held on the orb button talks, release stops — test pins `onKeyDown`/`onKeyUp`.
4. Phone at 320–390 px and 200 % text: headline, actions and note reflow without horizontal scroll — checked in the browser at 375 px and by the existing large-text rules.
5. WebGL context lost (GPU reset): the CSS orb comes back instead of a blank hole — test pins `webglcontextlost`.

---

### Task 1: English build 45 captures

**Files:**
- Create: `public/screenshots/build-45/start-phone-en.webp`, `chats-phone-en.webp`, `servers-phone-en.webp`
- Create: `tools/capture-build45-en.md` (how they were made, one page)
- Test: `tests/homepage-living-voice.test.ts`

- [ ] **Step 1: Write the failing test** `the real screens exist, are English captures and are captioned`: for each of the three files assert it exists and is > 20 kB; assert `real-screens.tsx` references each and contains `Real screens from YO Voice · sample people`.
- [ ] **Step 2: Run** `node --test --experimental-strip-types tests/homepage-living-voice.test.ts` → FAIL (files missing).
- [ ] **Step 3: Make the captures**: `git -C ../yovoice worktree add --detach C:/Users/mfvon/dev/yo-zrzuty HEAD`; there `flutter build web -t lib/dev/redesign_preview.dart --dart-define=YO_PREVIEW_LOCALE=en --dart-define=YO_PREVIEW_THEME=dark --dart-define=YO_PREVIEW_STATE=populated --dart-define=YO_PREVIEW_TAB=<home|chats|servers>`, serve `build/web` on 127.0.0.1, screenshot 390×844 at device scale 2 with headless Chrome (swiftshader), convert to `.webp` (quality 88). Write the recipe in `tools/capture-build45-en.md`.
- [ ] **Step 4: Commit** the captures and recipe (the test passes after Task 4).

### Task 2: Microphone for our own origin

**Files:**
- Modify: `next.config.ts:59`
- Test: `tests/homepage-living-voice.test.ts`

- [ ] **Step 1: Failing test** `the site allows the microphone for itself only`: `next.config.ts` matches `/microphone=\(self\)/` and does not match `/microphone=\(\)/` or `/microphone=\*/`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3:** change `microphone=()` to `microphone=(self)`.
- [ ] **Step 4: Run** → PASS. **Commit** `feat(security): allow the microphone for the site's own origin`.

### Task 3: `VoiceOrb` client component

**Files:**
- Create: `src/components/hero/voice-orb-shader.ts` — `export const ORB_VERTEX: string; export const ORB_FRAGMENT: string` (the prototype's shader, uniforms `r, t, m, lv, sz`).
- Create: `src/components/hero/voice-orb.tsx` — `"use client"; export function VoiceOrb(): JSX.Element`
- Test: `tests/homepage-living-voice.test.ts`

**Interfaces:**
- Produces: `<VoiceOrb />`, which renders `.orb-stage` containing `canvas.orb-canvas[aria-hidden]`, the CSS fallback `.orb-fallback`, `button.orb-talk` (label "Hold to talk", sub-label "Nothing is recorded"), and `button.orb-pause` ("Pause animation" / "Play animation", `aria-pressed`).

- [ ] **Step 1: Failing tests** in one `test(...)` each:
  - `the orb respects reduced motion, visibility and the pause button`: source matches `prefers-reduced-motion: reduce`, `IntersectionObserver`, `visibilitychange`, `aria-pressed`, `Pause animation`, `Math.min(window.devicePixelRatio || 1, 1.5)`.
  - `hold to talk keeps audio in the browser`: matches `getUserMedia({ audio: true })`, `createAnalyser`, `getTracks().forEach`; does not match `/fetch\(|XMLHttpRequest|MediaRecorder|sendBeacon|WebSocket/`; matches `Nothing is recorded` and `Microphone is off`.
  - `hold to talk stops on every way out`: matches `onPointerDown`, `onPointerUp`, `onPointerCancel`, `onPointerLeave`, `onKeyDown`, `onKeyUp`, `"blur"`.
  - `a lost GPU brings the CSS orb back`: matches `webglcontextlost` and `orb-fallback`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** from `zywy-glos/orb.js`: refs for canvas and level; one `useEffect` sets up GL, the RAF loop (runs only while `visible && !paused && !reduced`; reduced → draws one frame at t = 2), the speech envelope, pointer lean; state `failed` shows `.orb-fallback`; hold-to-talk opens the stream on press, RMS × 5 clamped to 1 drives the level, every stop path closes tracks and the `AudioContext`; denied → `micState: "off"` shows "Microphone is off".
- [ ] **Step 4: Run** → PASS. **Commit** `feat(home): living voice orb with hold to talk`.

### Task 4: Hero, real screens and page order

**Files:**
- Modify: `src/components/hero/hero-section.tsx` (orb hero), `src/app/page.tsx`
- Create: `src/components/sections/real-screens.tsx` — `export function RealScreens(): JSX.Element` (server; section `id="inside"`, heading "Inside YO Voice", three `<figure>`s Start / Chats / Servers with `next/image`, one line each, the caption)
- Modify: `src/app/globals.css` (append `.orb-*`, `.real-*` block; headline word keyframes live only in this block)
- Modify: `tests/homepage-scene.test.ts`, `tests/homepage-welcome.test.ts` (drop sketch B pins: poster, dock, Chats chapter; the "nothing plays on its own" rule now exempts `voice-orb.tsx` and the `.orb-` block only)
- Test: `tests/homepage-living-voice.test.ts`

- [ ] **Step 1: Failing tests**: `the hero is the orb`: hero imports `VoiceOrb`, has `<h1 id="hero-heading"` with "Say it with" and "your voice.", keeps `/download`, `APP_ENTRY_PATH`, `phone apps in testing`, and no longer imports `start-poster`; `the page order`: `<HeroSection />\s*<RealScreens />\s*<HowItWorks />\s*<LiveBand />\s*<TrustStrip />\s*<ClosingCall />`; `the headline is lit once`: css `.orb-word` animation has no `infinite` and a `prefers-reduced-motion: reduce` rule sets `animation: none`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** the hero (kicker, orb stage, `<h1>` words in `.orb-word` spans with staggered `animation-delay`, sentence, actions, note), `RealScreens` below it (phones rise from under the hero on wide screens, a horizontal row; one column under 48rem), CSS block, page order; update the two old test files.
- [ ] **Step 4: Run** `npm test` → all pass. **Commit** `feat(home): orb hero and real build 45 screens replace the drawn sketch B`.

### Task 5: Docs, build, look, security

**Files:**
- Modify: `docs/design/design-system.md` (new "Living voice homepage (2026-12-19)" section; Product illustrations: real captures again), `PROJECT_STATUS.md` (top entry)

- [ ] **Step 1:** write the docs.
- [ ] **Step 2:** `npm test` and `npm run build` → exit 0; `npx eslint` on changed files → exit 0.
- [ ] **Step 3:** look in the browser at 1440×900 and 375×812, reduced motion on and off; fix what looks wrong.
- [ ] **Step 4:** `/security-review` on the branch (header + mic code); fix findings.
- [ ] **Step 5:** before/after JPG to the owner; **Commit** `docs(home): living voice homepage`.
