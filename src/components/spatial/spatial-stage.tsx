"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

import { CAPTURES, CHAPTERS, type Chapter } from "@/components/spatial/spatial-chapters";
import type { SpatialEngine } from "@/components/spatial/spatial-engine";

import s from "./spatial.module.css";

/**
 * The stage behind the spatial homepage: one sticky WebGL canvas, the labels
 * pinned to the phone's screen, the page's rail and the Pause button.
 *
 * Scrolling decides everything that matters: which chapter's pose the phone
 * takes, which capture its screen shows, the light, how far the visitor has
 * flown over the sound floor. Time adds only the idle life (the hero's slow
 * turn, the swell, the rings), and the Pause button stops time (WCAG 2.2.2).
 *
 * Gates: reduced motion and browsers without WebGL 2 keep the static page
 * (every panel then shows its capture as an image); the loop runs only while
 * the stage is on screen and the tab is visible; the pixel ratio is capped
 * and drops to 1 on a device that cannot keep up.
 */

type Pose = { x: number; y: number; rx: number; ry: number; rz: number; scale: number };

const smooth = (a: number, b: number, t: number) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function poseOf(chapter: Chapter, halfWidth: number, narrow: boolean): Pose {
  const side = chapter.phone === "left" ? -1 : chapter.phone === "right" ? 1 : 0;
  const x = narrow ? 0 : side * Math.min(1.4, halfWidth * 0.45);
  const y = narrow ? 0.56 : 0;
  const size = narrow ? 0.56 : 1.05;
  switch (chapter.attitude) {
    case "spin":
      return { x: narrow ? 0 : side * Math.min(1.55, halfWidth * 0.52), y: narrow ? 0.6 : -0.05, rx: 7, ry: 0, rz: -5, scale: size * 1.06 };
    case "lying":
      return { x, y: y - 0.05, rx: -34, ry: -side * 26 + (narrow ? 18 : 0), rz: side * 7, scale: size * 1.02 };
    case "row":
      return { x: 0, y: narrow ? 0.56 : 0, rx: 0, ry: 0, rz: 0, scale: size * 0.94 };
    default:
      return { x, y, rx: -2, ry: -side * 20, rz: side * 1.5, scale: size };
  }
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export function SpatialStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const root = stage?.closest<HTMLElement>("[data-spatial]");
    if (!stage || !canvas || !root) return;
    const motion = window.matchMedia(REDUCED_MOTION);
    if (motion.matches) return;
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) return;
    probe.getExtension("WEBGL_lose_context")?.loseContext();

    const sections = Array.from(root.querySelectorAll<HTMLElement>("[data-chapter]"));
    const railLinks = Array.from(root.querySelectorAll<HTMLElement>("[data-rail]"));
    const callouts = Array.from(stage.querySelectorAll<HTMLElement>("[data-callout]"));
    const panels = sections.map((section) => section.querySelector<HTMLElement>("[data-panel]"));
    const beam = stage.querySelector<SVGPolygonElement>("[data-beam]");
    const beamFill = stage.querySelector<SVGLinearGradientElement>("[data-beam-fill]");
    if (sections.length !== CHAPTERS.length) return;

    let engine: SpatialEngine | null = null;
    let cancelled = false;
    let lost = false;
    let frame = 0;
    let running = false;
    let onScreen = true;

    const last = CHAPTERS.length - 1;
    const now = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, scale: 1, energy: 0, r: 0.48, g: 0.18, b: 0.97, fan: 0, rings: 1, travel: 0, px: 0, py: 0, speed: 0 };
    let primed = false;
    let spin = 0;
    let time = 0;
    let reveal = 0;
    let before = performance.now();
    let aimX = 0;
    let aimY = 0;
    let active = -1;
    let slow = 0;
    let frames = 0;
    let scrolled = window.scrollY;

    function progress() {
      const middle = window.innerHeight / 2;
      let previous = 0;
      for (let index = 0; index < sections.length; index++) {
        const box = sections[index].getBoundingClientRect();
        const centre = box.top + box.height / 2;
        if (middle <= centre) return index === 0 ? 0 : index - 1 + (middle - previous) / (centre - previous || 1);
        previous = centre;
      }
      return last;
    }

    function tick() {
      frame = requestAnimationFrame(tick);
      if (!engine) return;
      const stamp = performance.now();
      const dt = Math.min(0.05, (stamp - before) / 1000);
      before = stamp;
      if (!pausedRef.current) time += dt;
      reveal = Math.min(1, reveal + dt / 2.6);
      const arrived = 1 - Math.pow(1 - reveal, 3);

      // How fast the visitor flies: scroll speed in screens per second, and
      // the arrival itself counts as flight.
      const flown = Math.abs(window.scrollY - scrolled) / window.innerHeight / Math.max(dt, 0.001);
      scrolled = window.scrollY;
      const flight = pausedRef.current ? 0 : Math.max(Math.min(1, flown / 2.4), Math.sin(reveal * Math.PI) * 0.6);

      const narrow = window.innerWidth < 900 || window.innerWidth / window.innerHeight < 1.05;
      const p = progress();
      const index = Math.min(last - 1, Math.floor(p));
      const f = p - index;
      const e = smooth(0.2, 0.8, f);
      const from = CHAPTERS[index];
      const to = CHAPTERS[index + 1];
      const a = poseOf(from, engine.halfWidth, narrow);
      const b = poseOf(to, engine.halfWidth, narrow);

      // The hero's slow turn runs only while the visitor rests there; leaving
      // it, the phone carries on forward to the next time it faces the front.
      if (index === 0 && e === 0 && !pausedRef.current) spin += dt * 22;
      const carried = index === 0 ? mix(spin, Math.ceil(spin / 360) * 360, e) : Math.ceil(spin / 360) * 360;
      const turn = 360 * (index + e);

      const target = {
        x: mix(a.x, b.x, e),
        y: mix(a.y, b.y, e) + Math.sin(time * 0.8) * 0.03,
        z: -24 * (1 - arrived) + Math.sin(e * Math.PI) * -0.6,
        rx: mix(a.rx, b.rx, e),
        ry: mix(a.ry, b.ry, e) + carried + turn - 420 * (1 - arrived),
        rz: mix(a.rz, b.rz, e),
        scale: mix(a.scale, b.scale, e),
        energy: mix(from.energy, to.energy, e),
        r: mix(from.tint[0], to.tint[0], e),
        g: mix(from.tint[1], to.tint[1], e),
        b: mix(from.tint[2], to.tint[2], e),
        fan: narrow ? 0 : to.attitude === "row" ? e : 0,
        rings: to.attitude === "row" ? mix(0.6, 0, e) : mix(from.attitude === "spin" ? 1 : 0.6, to.attitude === "spin" ? 1 : 0.6, e),
        travel: ((window.scrollY - root!.offsetTop) / window.innerHeight) * 7,
        px: aimX,
        py: aimY,
        speed: flight,
      };
      const k = primed ? 1 - Math.exp(-dt * 7) : 1;
      primed = true;
      for (const key of Object.keys(now) as (keyof typeof now)[]) now[key] += (target[key] - now[key]) * k;

      engine.draw({
        time,
        travel: now.travel,
        reveal: arrived,
        energy: now.energy,
        tint: [now.r, now.g, now.b],
        phone: { x: now.x, y: now.y, z: now.z, rx: now.rx, ry: now.ry, rz: now.rz, scale: now.scale },
        from: from.capture,
        to: to.capture,
        wipe: smooth(0.42, 0.58, f),
        fan: now.fan,
        rings: now.rings,
        speed: now.speed,
        pointerX: now.px,
        pointerY: now.py,
      });

      // The rail follows the chapter nearest the middle of the window.
      const nearest = Math.round(p);
      if (nearest !== active) {
        active = nearest;
        railLinks.forEach((link, at) => (at === nearest ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current")));
      }

      // Labels pinned to the screen: only once the phone has settled, faces
      // the visitor and there is room beside it.
      const settled = (1 - smooth(0.06, 0.2, Math.abs(p - nearest))) * arrived;
      const room = !narrow && window.innerWidth >= 1180 && window.innerWidth / window.innerHeight >= 1.45;
      // Read layout first: nothing below may be measured after a style is written.
      const panel = panels[nearest];
      const side = CHAPTERS[nearest].phone;
      const leaning = !!panel && room && side !== "centre";
      const box = leaning && settled > 0.02 ? panel.getBoundingClientRect() : null;
      for (const label of callouts) {
        const owner = Number(label.dataset.callout);
        if (!room || owner !== nearest || settled < 0.02) {
          if (label.style.opacity !== "0") label.style.opacity = "0";
          continue;
        }
        const left = label.dataset.dir === "left";
        const at = engine.project(left ? 0.03 : 0.97, Number(label.dataset.v));
        const facing = smooth(0.55, 0.85, at.facing);
        label.style.opacity = (settled * facing).toFixed(3);
        label.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0)`;
      }

      // Holograms: the chapter's panel leans toward the phone and follows the
      // pointer, and a cone of light runs to it from the screen's near edge.
      let lit = 0;
      if (panel && leaning) {
        const lean = side === "left" ? -5 : 5;
        panel.style.transform = `perspective(1400px) rotateY(${(lean + now.px * 3.5).toFixed(2)}deg) rotateX(${(-now.py * 2.5).toFixed(2)}deg)`;
        if (box && beam && beamFill && sections[nearest].hasAttribute("data-in")) {
          const u = side === "left" ? 0.985 : 0.015;
          const top = engine.project(u, 0.1);
          const bottom = engine.project(u, 0.9);
          const edge = side === "left" ? box.left : box.right;
          lit = settled * smooth(0.5, 0.85, top.facing);
          beam.setAttribute(
            "points",
            `${top.x.toFixed(1)},${top.y.toFixed(1)} ${edge.toFixed(1)},${(box.top + 14).toFixed(1)} ${edge.toFixed(1)},${(box.bottom - 14).toFixed(1)} ${bottom.x.toFixed(1)},${bottom.y.toFixed(1)}`,
          );
          beamFill.setAttribute("x1", top.x.toFixed(1));
          beamFill.setAttribute("x2", edge.toFixed(1));
        }
      } else if (panel && panel.style.transform) {
        panel.style.transform = "";
      }
      const glow = lit.toFixed(3);
      if (beam && beam.style.opacity !== glow) beam.style.opacity = glow;

      // A device that cannot keep up gets a lower resolution, once.
      if (arrived === 1 && frames < 90) {
        frames += 1;
        if (dt > 0.03) slow += 1;
        if (frames === 90 && slow > 45 && engine.dpr > 1) engine.resize(1);
      }
    }

    function schedule() {
      const shouldRun = !!engine && onScreen && !document.hidden;
      if (shouldRun && !running) {
        running = true;
        before = performance.now();
        frame = requestAnimationFrame(tick);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(frame);
      }
    }

    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      root.toggleAttribute("data-live", onScreen);
      schedule();
    });
    watcher.observe(root);
    const arrivals = new IntersectionObserver(
      (entries) => {
        // A panel is projected each time its chapter comes up, and switched off behind it.
        for (const entry of entries) entry.target.toggleAttribute("data-in", entry.isIntersecting);
      },
      { threshold: 0.28 },
    );
    sections.forEach((section) => arrivals.observe(section));

    const onResize = () => engine?.resize();
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      aimX = (event.clientX / window.innerWidth - 0.5) * 2;
      aimY = -(event.clientY / window.innerHeight - 0.5) * 2;
    };
    // Back to the static page: the scene stops and the words stand as written.
    function handBack() {
      running = false;
      cancelAnimationFrame(frame);
      engine?.dispose();
      engine = null;
      delete root!.dataset.gl;
      for (const panel of panels) if (panel) panel.style.transform = "";
    }
    const onLost = (event: Event) => {
      event.preventDefault();
      lost = true;
      handBack();
    };
    const onMotion = () => {
      if (motion.matches) handBack();
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("visibilitychange", schedule);
    canvas.addEventListener("webglcontextlost", onLost);
    motion.addEventListener("change", onMotion);

    (async () => {
      const { createSpatialEngine } = await import("@/components/spatial/spatial-engine");
      // React's development double-mount ends here, before anything touches the canvas.
      if (cancelled) return;
      const small = window.innerWidth < 900;
      const made = await createSpatialEngine(canvas, {
        captures: CAPTURES,
        dpr: Math.min(window.devicePixelRatio || 1, small ? 2 : 1.5),
        floor: small ? { columns: 120, rows: 84 } : { columns: 220, rows: 124 },
        dust: small ? 280 : 640,
      });
      if (cancelled || lost || motion.matches) {
        made.dispose();
        return;
      }
      engine = made;
      root.dataset.gl = "on";
      schedule();
    })().catch(() => {
      // The static page stays.
    });

    return () => {
      cancelled = true;
      running = false;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      arrivals.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", schedule);
      canvas.removeEventListener("webglcontextlost", onLost);
      motion.removeEventListener("change", onMotion);
      handBack();
      root.removeAttribute("data-paused");
      root.removeAttribute("data-live");
    };
  }, []);

  const togglePause = () => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
    const root = stageRef.current?.closest<HTMLElement>("[data-spatial]");
    root?.toggleAttribute("data-paused", pausedRef.current);
  };

  return (
    <>
      <div ref={stageRef} className={s.stage}>
        <canvas ref={canvasRef} className={s.canvas} aria-hidden="true" />
        <div className={s.callouts} aria-hidden="true">
          {CHAPTERS.flatMap((chapter, index) =>
            chapter.callouts.map((callout) => (
              <div
                key={`${chapter.id}-${callout.v}`}
                className={s.callout}
                data-callout={index}
                data-v={callout.v}
                data-dir={chapter.phone === "left" ? "left" : "right"}
              >
                <span className={s.calloutLabel}>{callout.text}</span>
              </div>
            )),
          )}
        </div>
        <svg className={s.beam} aria-hidden="true">
          <defs>
            <linearGradient id="spatial-beam" data-beam-fill gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#5ce1e6" stopOpacity="0.34" />
              <stop offset="0.55" stopColor="#d986ff" stopOpacity="0.1" />
              <stop offset="1" stopColor="#d986ff" stopOpacity="0.03" />
            </linearGradient>
          </defs>
          <polygon data-beam fill="url(#spatial-beam)" style={{ opacity: 0 }} />
        </svg>
      </div>
      <div className={s.controls}>
        <nav className={s.rail} aria-label="On this page">
          <ol>
            {CHAPTERS.map((chapter) => (
              <li key={chapter.id}>
                <a href={`#${chapter.id}`} data-rail className="focus-ring">
                  {chapter.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <button type="button" className={`${s.pause} focus-ring`} onClick={togglePause}>
          {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
          {paused ? "Play motion" : "Pause motion"}
        </button>
      </div>
    </>
  );
}
