# Homepage "Żywy głos" (V1 · Kula): design

Date: 2026-12-19. Owner: Kamil. Status: approved by the owner 2026-12-19.

## Intent

The owner called the live homepage (sketch B "Start poster") unprofessional:
he wants a product that amazes from the first second. Asked what should amaze
in the first three seconds, he picked "a living voice"; of three working
prototypes (`C:/Users/mfvon/dev/yovoice-setup/strona-redesign-2026-12-19/zywy-glos/`)
he picked **V1 · Kula**: a glowing voice orb that breathes and speaks, leans
toward the pointer, and answers your own voice while you hold it.

What made the current page look cheap, and what this design removes:
1. app screens drawn in HTML that read as a mock-up,
2. an entry where nothing happens,
3. a template layout (headline, buttons, cards stacked).

## Goals

- **Hero = the orb.** A full-viewport WebGL orb (violet → magenta body,
  cyan/lilac rim, soft rings) that "speaks" on its own with a speech-like
  envelope and leans toward the pointer. Centered cyan kicker above, the
  `<h1>` "Say it with your voice." over the orb's lower half, one sentence,
  "Get the app" and "Open in your browser", the availability note.
- **Hold to talk.** Pressing and holding the orb (pointer, touch, or Space /
  Enter on its button) asks for the microphone and drives the orb with the
  visitor's voice level. Audio is analysed in the browser only: nothing is
  recorded, stored or sent, and the button says so.
- **One load moment.** The headline's words light up one after another as if
  spoken, once, about 1.4 s. No other entrance animations.
- **Real screens.** Under the orb three real build 45 captures in English
  (Start, Chats, Servers; 390 px, dark, sample people) rise in phone frames
  and continue into a "Inside YO Voice" row with one line each. They replace
  the HTML-drawn poster, dock and Chats list of sketch B. Caption: real
  screens, sample people.
- The sections that follow stay (How it works stage, the live band, trust,
  closing), restyled only where needed to match the hero.

## Non-goals

Other pages, the header and footer, new product claims, Premium / Reels /
Creator tools (still not on the site), the legal pages.

## Anti-goals

Anything that reads as a template or a mock-up; dropped frames or a page
that is slow on a mid-range phone; microphone audio leaving the browser;
motion that ignores reduced motion or cannot be paused.

## Constraints

- **Microphone header.** `next.config.ts` sends `Permissions-Policy:
  microphone=()`, which blocks hold-to-talk. It changes to
  `microphone=(self)` (only our own origin); `/security-review` runs on it.
- **Accessibility.** The orb moves for more than 5 seconds, so the hero gets
  a visible "Pause animation" button (WCAG 2.2.2). Reduced motion: the orb is
  drawn once, still, and the headline is lit at once. No WebGL: a CSS orb.
  The hold button has a label, a 44 px target and a visible focus ring;
  denied microphone shows a short message, not an error.
- **Performance.** The orb pauses when the hero is off screen or the tab is
  hidden, caps the pixel ratio at 1.5, and the server render shows the CSS
  orb so nothing jumps. Raw WebGL in one small client component (no new
  dependency).
- **Tests.** `homepage-scene.test.ts` forbids motion that plays on its own;
  that rule changes for the orb only (its file, behind the reduced-motion,
  visibility and pause gates), and new tests pin the gates, the microphone
  promise and the captions.
- **Captures** come from the app's own preview harness
  (`lib/dev/redesign_preview.dart`, `YO_PREVIEW_LOCALE=en`,
  `YO_PREVIEW_THEME=dark`, `YO_PREVIEW_STATE=populated`) run in a separate
  git worktree of `yovoice`, so the checkout used for the build 45 release is
  not touched. Fixture names stay as the harness has them (sample people).

## Approaches considered

| Way | Trade-off | Picked |
| --- | --- | --- |
| V1 · Kula (orb, hold to talk) | Most memorable, lets you try voice at once; needs WebGL, a mic header change and a pause control | **Yes, owner's choice** |
| V2 · Fala (full-width wave) | Calmer, cheap to render; less of a "wow", no interaction beyond the pointer | No |
| V3 · Przelot (message flies between phones) | Explains the product best; the motion is a loop to watch, not to touch | No |
| V1 + V3 combined | Richest story; twice the build and test surface | No |

## Left to the builder

Exact orb sizes per breakpoint, the phone row's layout below 48rem, copy of
the one-line captions (plain, true, from the app's own words).
