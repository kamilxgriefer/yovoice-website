"use client";

import { useEffect, useRef } from "react";

import { signals, type Scene } from "@/lib/pulse";

import s from "./home.module.css";
import type { Director } from "./scene/director";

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
 * becomes too small or the graphics context is lost.
 *
 * It also tells the sound which section the visitor is in, in both versions.
 */

const CALM = "(prefers-reduced-motion: reduce)";
const ROOM = "(min-width: 20rem) and (min-height: 32rem)";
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
/** The scenes that change shape between the two versions. */
const PINNED = 4;
const MEMORY = "yo-home-scroll";

const saveData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
const tops = (root: HTMLElement) => SECTIONS.map(([selector]) => (root.querySelector(selector)?.getBoundingClientRect().top ?? 0) + scrollY);
const jump = (top: number) => scrollTo({ top, behavior: "instant" });

/** Keeps the place in the moving page for a visitor who comes back; `null` forgets it. */
function remember(y: number | null) {
  try {
    if (y !== null) sessionStorage.setItem(MEMORY, String(Math.round(y)));
    else sessionStorage.removeItem(MEMORY);
  } catch {
    // Without storage, Back lands on the still page's place instead.
  }
}
function remembered(): number | null {
  try {
    const value = sessionStorage.getItem(MEMORY);
    return value === null ? null : Number(value);
  } catch {
    return null;
  }
}

/** Where the visitor would be in the moving page, or null while the swap would show. */
function landing(root: HTMLElement, restored: number | null): ((root: HTMLElement) => number) | null {
  if (restored !== null) return () => restored;
  const y = scrollY;
  const window_ = innerHeight;
  if (y < window_ * 0.08) return () => y;
  const before = tops(root);
  let index = 0;
  while (index < before.length - 1 && before[index + 1] <= y + window_ * 0.12) index++;
  const past = y - before[index];
  // A pinned scene and its still picture are the same only where they start.
  if (index < PINNED) return Math.abs(past) <= window_ * 0.12 ? (now) => tops(now)[index] : null;
  return (now) => tops(now)[index] + past;
}

export function HomeStage({ className }: { className?: string }) {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = layer.current?.closest<HTMLElement>("[data-home]");
    if (!layer.current || !root) return;
    const holder = layer.current;
    const calm = matchMedia(CALM);
    const room = matchMedia(ROOM);

    let gone = false;
    let live: Director | null = null;
    let waiting: Director | null = null;
    let loading = false;
    let failed = false;
    let idle = 0;
    let queued = 0;
    let marks = tops(root);
    let size = "";
    let lastY = scrollY;
    const here = location.pathname;

    const mayMove = () => !failed && !calm.matches && room.matches && !saveData();

    // -------------------------------------------------------------- the section, for the sound
    const report = () => {
      queued = 0;
      const middle = scrollY + innerHeight * 0.5;
      let index = 0;
      while (index < marks.length - 1 && marks[index + 1] <= middle) index++;
      signals.setScene(SECTIONS[index][1]);
    };

    // -------------------------------------------------------------- handing over and back
    const handBack = () => {
      if (!live) return;
      const before = tops(root);
      let index = 0;
      while (index < before.length - 1 && before[index + 1] <= scrollY + 1) index++;
      const past = index < PINNED ? 0 : scrollY - before[index];
      live.stop();
      live = null;
      delete root.dataset.live;
      jump(tops(root)[index] + past);
      marks = tops(root);
      remember(null);
    };

    const takeOver = () => {
      idle = 0;
      if (!waiting || live || !mayMove()) return;
      const saved = remembered();
      const limit = document.documentElement.scrollHeight - innerHeight;
      // The browser has put a returning visitor back where they were in the moving page.
      const restored = saved !== null && scrollY > 0 && Math.abs(scrollY - Math.min(saved, limit)) < 8 ? saved : null;
      const place = landing(root, restored);
      if (!place) return;
      const loud = root.querySelector('[data-part="loud"]');
      const played = !loud || getComputedStyle(loud).opacity !== "0";
      root.dataset.live = "";
      const target = place(root);
      if (Math.abs(target - scrollY) > 1) jump(target);
      live = waiting;
      waiting = null;
      live.start({ played });
      size = live.size;
      marks = tops(root);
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
        if (live) {
          failed = true;
          handBack();
        }
      });
      try {
        const { Director } = await import("./scene/director");
        const director = await Director.create(root, canvas);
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
      whenIdle();
      if (!queued) queued = requestAnimationFrame(report);
    };
    const onChange = () => {
      if (!mayMove()) {
        waiting?.stop();
        waiting = null;
        handBack();
      } else void load();
    };
    const sizes = new ResizeObserver(() => {
      if (live) {
        const next = live.size;
        if (next !== size) {
          size = next;
          live.layout();
        } else {
          live.measure();
          live.wake();
        }
      }
      marks = tops(root);
    });
    /** Tabbing to a link of a scene that is not on screen brings the scene along. */
    const onFocus = (event: FocusEvent) => {
      const words = (event.target as Element).closest?.("[data-words]")?.getAttribute("data-words");
      if (!live || !words || !(event.target as Element).closest("[data-off]")) return;
      const index = { start: 0, look: 3, get: 6 }[words];
      if (index === undefined) return;
      const top = index === 6 ? root.querySelector('[data-mark="get"]')!.getBoundingClientRect().top + scrollY : marks[index];
      jump(top);
    };
    const onHide = () => remember(live ? scrollY : null);

    const stopListening = signals.listen({ paused: () => live?.wake() });
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("pagehide", onHide);
    root.addEventListener("focusin", onFocus);
    calm.addEventListener("change", onChange);
    room.addEventListener("change", onChange);
    sizes.observe(root);
    sizes.observe(holder);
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
      cancelAnimationFrame(queued);
      if (live) remember(lastY);
      stopListening();
      removeEventListener("scroll", onScroll);
      removeEventListener("pagehide", onHide);
      root.removeEventListener("focusin", onFocus);
      calm.removeEventListener("change", onChange);
      room.removeEventListener("change", onChange);
      sizes.disconnect();
      waiting?.stop();
      // Stopping gives the graphics context back, which must not count as losing it.
      const running = live;
      live = null;
      running?.stop();
      delete root.dataset.live;
      holder.replaceChildren();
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
