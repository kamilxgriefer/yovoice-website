"use client";

import { useEffect, useRef } from "react";

import { pulse } from "@/lib/pulse";

import s from "./light-bar.module.css";

/**
 * The light strip (owner's reference, 2026-12-22: the strip of light on their
 * keyboard). A white-hot light runs along it from left to right with a
 * magenta head and a cyan tail, and spills onto whatever is next to it.
 *
 * At rest it runs on its own (CSS, a pass and a breath). While the music
 * plays it runs once per bar and flares on every beat. Paused motion, reduced
 * motion and forced colours leave a still line.
 */
export function LightBar({ className }: { className?: string }) {
  const root = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const bar = root.current;
    if (!bar || !matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    const light = bar.querySelectorAll<HTMLElement>("[data-light]");
    let frame = 0;
    let last = 0;
    let playing = false;
    let runs: Animation[] = [];

    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (pulse.on !== playing) {
        playing = pulse.on;
        bar.toggleAttribute("data-music", playing);
        if (!playing) {
          for (const run of runs) run.cancel();
          runs = [];
          bar.style.removeProperty("--beat");
        }
      }
      if (!playing) return;
      bar.style.setProperty("--beat", pulse.beat.toFixed(2));
      // `bar` jumps back to 1 on the first beat: that is the moment to run.
      if (pulse.bar > last + 0.3 && !document.documentElement.dataset.motion) {
        runs = [...light].map((part) =>
          part.animate([{ transform: "translateX(-100%)" }, { transform: "translateX(260%)" }], {
            duration: 1250,
            easing: "cubic-bezier(.42,.06,.36,1)",
          }),
        );
      }
      last = pulse.bar;
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      for (const run of runs) run.cancel();
    };
  }, []);

  return (
    <span ref={root} className={className ? `${s.bar} ${className}` : s.bar} aria-hidden="true">
      <span className={s.clip}>
        <span className={s.light} data-light />
      </span>
      <span className={s.spill}>
        <span className={s.glow} data-light />
      </span>
    </span>
  );
}
