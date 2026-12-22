"use client";

import { useEffect, useRef } from "react";

import { signals, type Scene } from "@/lib/pulse";

import s from "./home.module.css";
import type { Director } from "./scene/director";
import { TOUCH, keepScreen } from "./screen";

/**
 * The one client part of the homepage. The server's page is complete; this
 * decides whether it may move, loads the scene after the first paint, and
 * hands the page over when nobody can notice:
 *
 * - not with reduced motion, Save-Data, a very small window or no WebGL 2;
 * - only when the phone has finished driving in and the visitor stands where
 *   both versions look the same (the top, the start of a scene, or anywhere in
 *   the sections that never move). Someone who is reading in between keeps the
 *   still page until they get to such a place.
 *
 * It hands back just as quietly when reduced motion is switched on, the window
 * becomes too small or the graphics context is lost. Whoever comes back to the
 * page, or turns the device, stands where they stood: places are kept as a
 * section and how far into it, because the two versions, and two windows, are
 * not equally long.
 *
 * It also tells the sound which section the visitor is in, in both versions.
 */

const CALM = "(prefers-reduced-motion: reduce)";
const ROOM = "(min-width: 20rem) and (min-height: 32rem)";
/** The same height in pixels, for the one a touch screen keeps. */
const LOWEST = 512;
/** Sections in page order: the element that starts each, and what the sound calls it. */
const SECTIONS: readonly [selector: string, scene: Scene][] = [
  ['[data-mark="start"]', "start"],
  ['[data-mark="how-it-works"]', "record"],
  ['[data-mark="chats"]', "chats"],
  ['[data-mark="servers"]', "live"],
  ['[data-flow="rules"]', "rules"],
  ['[data-flow="questions"]', "questions"],
  ['[data-flow="get"]', "get"],
];
/** The scenes that change shape between the two versions, and where the stylesheet puts them in the moving one. */
const PINNED = 4;
const AT = ["", "--at-how-it-works", "--at-chats", "--at-servers"];
/** Sections whose colour is bright: over them the light under the header is only a line. */
const BRIGHT: readonly Scene[] = ["record", "live", "rules", "questions"];
const MEMORY = "yo-home-place";
/** How many pixels a pinned scene may be off its start for the swap to pass unseen. */
const UNSEEN = 16;
const HANDS = ["wheel", "touchstart", "pointerdown", "keydown"];

const saveData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
const tops = (root: HTMLElement) => SECTIONS.map(([selector]) => (root.querySelector(selector)?.getBoundingClientRect().top ?? 0) + scrollY);
const jump = (top: number) => scrollTo({ top, behavior: "instant" });
/** The last section that has begun at `y`. */
const sectionAt = (marks: readonly number[], y: number) => marks.reduce((last, top, i) => (top <= y ? i : last), 0);

/** Where a visitor stands in the moving page: `y` in pixels and `s` in screens, and the same as a section, the type of Server and pixels into it. */
type Spot = { y: number; s: number; section: number; type: number; past: number };

/** Keeps the place for a visitor who comes back; `null` forgets it. */
function remember(spot: Spot | null) {
  try {
    if (spot) sessionStorage.setItem(MEMORY, JSON.stringify(spot));
    else sessionStorage.removeItem(MEMORY);
  } catch {
    // Without storage, Back lands on the still page's place instead.
  }
}
function remembered(): Spot | null {
  try {
    const spot = JSON.parse(sessionStorage.getItem(MEMORY) ?? "null") as Spot | null;
    return spot && [spot.y, spot.s, spot.section, spot.type, spot.past].every(Number.isFinite) && spot.section < SECTIONS.length ? spot : null;
  } catch {
    return null;
  }
}
/** The same place in the still page. */
function inStill(root: HTMLElement, { section, type, past }: Spot): number {
  const block = type >= 0 ? root.querySelectorAll("[data-type]")[type] : undefined;
  if (block) return block.getBoundingClientRect().top + scrollY;
  return tops(root)[section] + (section < PINNED ? 0 : past);
}

/** Where the visitor will be in the moving page, or null while the swap would show. */
type Landing = { s: number; top: (root: HTMLElement) => number };
function landing(root: HTMLElement, back: Spot | null): Landing | null {
  if (back) return { s: back.s, top: (now) => tops(now)[back.section] + back.past };
  const y = scrollY;
  if (y < innerHeight * 0.08) return { s: 0, top: () => y };
  const before = tops(root);
  const section = sectionAt(before, y + UNSEEN);
  const past = y - before[section];
  const top = (now: HTMLElement) => tops(now)[section] + (section < PINNED ? 0 : past);
  if (section >= PINNED) return { s: Infinity, top };
  // A pinned scene and its still picture are the same only where they start.
  return Math.abs(past) <= UNSEEN ? { s: Number.parseFloat(getComputedStyle(root).getPropertyValue(AT[section])) || 0, top } : null;
}

export function HomeStage({ className }: { className?: string }) {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = layer.current?.closest<HTMLElement>("[data-home]");
    if (!layer.current || !root) return;
    const holder = layer.current;
    const calm = matchMedia(CALM);
    const room = matchMedia(ROOM);
    const touch = matchMedia(TOUCH);

    let gone = false;
    let live: Director | null = null;
    let waiting: Director | null = null;
    let loading = false;
    let failed = false;
    let idle = 0;
    /** Where the sections begin, and where the page ends. */
    let marks: number[] = [];
    let foot = 0;
    let letGo = keepScreen(root);
    const measure = () => {
      marks = tops(root);
      foot = document.documentElement.scrollHeight;
    };
    measure();
    let size = "";
    let lastY = scrollY;
    /** The same before the window changed: a shorter page pulls the scroll along before anything here can measure. */
    let held: number | null = null;
    const here = location.pathname;
    /** Someone who has been here: the browser puts them back at the moving page's pixel, `put` is where that is in the still one. */
    let back = remembered();
    let put = -1;
    /** The place whose pictures were asked for before a handover. */
    let asked = -1;

    // The kept height is the lowest the window has been, so bars that come and go cannot switch the page back and forth.
    const tooLow = () => Number.parseFloat(root.style.getPropertyValue("--short")) < LOWEST;
    const mayMove = () => !failed && !calm.matches && room.matches && !tooLow() && !saveData();

    if (!mayMove()) root.dataset.still = "";

    // -------------------------------------------------------------- the section, for the sound and for the header's light
    const report = () => {
      const y = scrollY;
      signals.setScene(SECTIONS[sectionAt(marks, y + innerHeight * 0.5)][1]);
      // In the moving page a colour has reached the header a third of a screen before its scene stands; the last one leaves it late.
      const under = SECTIONS[sectionAt(marks, y + (live ? innerHeight * 0.35 : 40))][1];
      const bright = BRIGHT.includes(under) || (live !== null && under === "get" && y < marks[6] + innerHeight * 0.16);
      document.documentElement.toggleAttribute("data-bright", bright);
    };

    // -------------------------------------------------------------- where the visitor stands
    const spot = (y = held ?? lastY): Spot => {
      const section = sectionAt(marks, y + 1);
      return { y, section, past: y - marks[section], ...(live?.at(y) ?? { s: 0, type: -1 }) };
    };
    /** The browser has scrolled a returning visitor to a pixel of the longer page: go to what they saw there. */
    const settle = () => {
      if (!back || put >= 0 || live) return;
      const limit = document.documentElement.scrollHeight - innerHeight;
      const target = inStill(root, back);
      if (scrollY <= 0 || Math.min(Math.abs(scrollY - Math.min(back.y, limit)), Math.abs(scrollY - target)) > 8) return;
      jump(target);
      put = scrollY;
    };
    /** From the first touch on, the scroll is the visitor's own. */
    const onHand = () => {
      if (put < 0) back = null;
    };

    // -------------------------------------------------------------- handing over and back
    const handBack = () => {
      if (!live) return;
      const place = spot();
      live.stop();
      live = null;
      delete root.dataset.live;
      jump(inStill(root, place));
      measure();
      remember(null);
      report();
    };

    const takeOver = () => {
      idle = 0;
      if (!waiting || live || !mayMove()) return;
      const place = landing(root, back && put >= 0 && Math.abs(scrollY - put) < 8 ? back : null);
      if (!place) return;
      // The phone shows this section's screen from its first moment on.
      if (asked !== place.s && !waiting.ready(place.s)) {
        asked = place.s;
        void waiting.prepare(place.s).then(whenIdle);
        return;
      }
      const loud = root.querySelector('[data-part="loud"]');
      // On a phone the still message lies under the fold: nobody has seen it land, so it may.
      const played = !loud || (getComputedStyle(loud).opacity !== "0" && loud.getBoundingClientRect().top < innerHeight);
      root.dataset.live = "";
      const target = place.top(root);
      if (Math.abs(target - scrollY) > 1) jump(target);
      back = null;
      live = waiting;
      waiting = null;
      live.start({ played });
      size = live.size;
      measure();
      lastY = scrollY;
      report();
    };
    /** Not while the page is moving under the visitor. */
    const whenIdle = () => {
      if (!waiting) return;
      clearTimeout(idle);
      idle = window.setTimeout(takeOver, 140);
    };

    const load = async () => {
      if (loading || live || waiting || !mayMove()) return;
      loading = true;
      const canvas = document.createElement("canvas");
      canvas.addEventListener("webglcontextlost", () => {
        // Stopping a scene gives its context back; only one still wanted can be lost, on the page or before it.
        if (gone || !(live || waiting || loading)) return;
        failed = true;
        root.dataset.still = "";
        waiting?.stop();
        waiting = null;
        handBack();
      });
      try {
        const { Director } = await import("./scene/director");
        const director = await Director.create(root, canvas, landing(root, put >= 0 ? back : null)?.s ?? 0);
        await document.fonts.ready;
        // The phone and the first bubbles are still driving in: let them arrive.
        await Promise.all(
          root.getAnimations({ subtree: true }).flatMap((animation) => {
            const timing = animation.effect?.getComputedTiming();
            const ends = Number(timing?.endTime ?? 0);
            return Number.isFinite(ends) && ends < 2500 ? [animation.finished.catch(() => undefined)] : [];
          }),
        );
        if (gone || !mayMove()) {
          director.stop();
          return;
        }
        holder.replaceChildren(canvas);
        waiting = director;
        takeOver();
      } catch {
        // No WebGL 2, or the scene did not arrive: the still page is the page.
        failed = true;
        root.dataset.still = "";
      } finally {
        loading = false;
      }
    };

    // -------------------------------------------------------------- what the page listens to
    const onScroll = () => {
      // The next page scrolls to its own top while this one is still mounted.
      if (location.pathname === here) lastY = scrollY;
      settle();
      whenIdle();
      // Now, before anything of this frame is written: a frame later the page would have to be laid out for it.
      report();
    };
    const onResize = () => {
      held ??= lastY;
      // This frame lays the page out again; in the next one the scroll is the visitor's again.
      requestAnimationFrame(() => requestAnimationFrame(() => (held = null)));
    };
    const onChange = () => {
      if (!mayMove()) {
        waiting?.stop();
        waiting = null;
        handBack();
      } else void load();
    };
    /** A keyboard taken off a tablet: the layers hold to the window in the other way from now on. */
    const onPointer = () => {
      letGo();
      letGo = keepScreen(root);
      live?.layout();
      measure();
    };
    const sizes = new ResizeObserver(() => {
      // Called once more as the page leaves: everything would measure zero, and the visitor's place be lost.
      if (!root.isConnected || !root.offsetWidth) return;
      if (live) {
        const next = live.size;
        if (next !== size) {
          // A turned tablet, another height of the window: the same moment of the same section, by the old measures and then the new.
          const { section, past } = spot();
          const long = () => (marks[section + 1] ?? foot) - marks[section];
          const share = past / long();
          size = next;
          live.layout();
          measure();
          jump(marks[section] + share * long());
        } else {
          live.measure();
          live.wake();
        }
      }
      measure();
    });
    /** Tabbing to a link of a scene that is not on screen brings the scene along. */
    const onFocus = (event: FocusEvent) => {
      const target = event.target as Element;
      const words = target.closest?.("[data-words]")?.getAttribute("data-words");
      if (!live || !words) return;
      // The words of the last scene lie under its colour until that has closed; a mouse goes through it, a focus ring would not show.
      const under = words === "get" && target.matches(":focus-visible");
      if (!under && !target.closest("[data-off]")) return;
      const index = { start: 0, look: 3, get: 6 }[words];
      if (index === undefined) return;
      jump(index === 6 ? root.querySelector('[data-mark="get"]')!.getBoundingClientRect().top + scrollY : marks[index]);
    };
    // Someone who leaves again before the scene has come keeps the place they came back to.
    const onHide = () => remember(live ? spot(scrollY) : put >= 0 && Math.abs(scrollY - put) < 8 ? back : null);

    const stopListening = signals.listen({ paused: () => live?.wake() });
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize);
    addEventListener("pagehide", onHide);
    root.addEventListener("focusin", onFocus);
    calm.addEventListener("change", onChange);
    room.addEventListener("change", onChange);
    touch.addEventListener("change", onPointer);
    sizes.observe(root);
    sizes.observe(holder);
    // The visible height can change alone, where the tallest one already is the screen's.
    sizes.observe(root.querySelector("[data-probe]")!);
    for (const hand of HANDS) addEventListener(hand, onHand, { passive: true, once: true });
    settle();
    report();
    // After the first paint, when the browser has nothing better to do.
    const start = () => void load();
    // Older Safari has no idle callback.
    const patient = typeof requestIdleCallback === "function";
    const soon = patient ? requestIdleCallback(start, { timeout: 600 }) : setTimeout(start, 120);

    return () => {
      gone = true;
      if (patient) cancelIdleCallback(soon as number);
      else clearTimeout(soon);
      clearTimeout(idle);
      if (live) remember(spot());
      stopListening();
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      removeEventListener("pagehide", onHide);
      for (const hand of HANDS) removeEventListener(hand, onHand);
      root.removeEventListener("focusin", onFocus);
      calm.removeEventListener("change", onChange);
      room.removeEventListener("change", onChange);
      touch.removeEventListener("change", onPointer);
      sizes.disconnect();
      letGo();
      waiting?.stop();
      // Stopping gives the graphics context back, which must not count as losing it.
      const running = live;
      live = null;
      running?.stop();
      delete root.dataset.live;
      holder.replaceChildren();
      document.documentElement.removeAttribute("data-bright");
      signals.setScene("page");
    };
  }, []);

  return (
    <div className={className} aria-hidden="true" data-canvas>
      <i className={s.probe} data-probe />
      <div ref={layer} className={s.surface} />
    </div>
  );
}
