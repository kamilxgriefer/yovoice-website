"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import { pulse, signals } from "@/lib/pulse";

import { COLUMNS, ROWS, compose, draw, makeDots, spell } from "./dot-display";
import { NORMAL_VOLUME, SongPlayer, song, type PlayerState } from "./player";
import s from "./sound-deck.module.css";

/** Pages where people work or sign in: no music, no deck. */
const QUIET_PAGES = /^\/(?:login|register|forgot-password|reset-password|verify-email|recover-email|revert-second-factor|account|admin|app|auth)(?:\/|$)/;

/** Width of the display in CSS pixels; the same number is in the CSS module. */
const DISPLAY_WIDTH = 86;

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** What the display shows for a moment: the volume, just turned. */
type Turned = { value: number; up: boolean; at: number } | null;

/**
 * The deck: one place on every page that starts and stops the music and stops
 * the motion (owner's idea, 2026-12-22, after the corner of their keyboard).
 * Left: the motion switch. Middle: a display of dots with a speaker, which is
 * also the volume. Right: the knob engraved "Keep playing".
 *
 * It lives in the root layout, so the music goes on from page to page. It
 * never starts by itself and remembers nothing between visits; the song is
 * fetched on the first press.
 */
export function SoundDeck() {
  // On a quiet page the deck leaves, and takes the music with it.
  return QUIET_PAGES.test(usePathname()) ? null : <Deck />;
}

function Deck() {
  const player = useRef<SongPlayer | null>(null);
  const [state, setState] = useState<PlayerState>("off");
  const [volume, setVolume] = useState(NORMAL_VOLUME);
  // Back from a page without the deck, motion may still be paused.
  const [paused, setPaused] = useState(() => signals.paused);
  /** On a phone or a tablet, while the visitor reads on: only the knob stays out. */
  const [tucked, setTucked] = useState(false);
  const turned = useRef<Turned>(null);
  /** How often the music was switched on: the song's title runs once each time. */
  const [starts, setStarts] = useState(0);
  const engraving = useRef<SVGSVGElement>(null);
  const id = useId();

  useEffect(() => {
    const unlisten = signals.listen({ paused: setPaused });
    // Down 24 pixels tucks the deck away, up 24 pixels brings it back.
    let turn = window.scrollY;
    const scrolled = () => {
      const y = Math.max(0, window.scrollY);
      const way = y - turn;
      if (Math.abs(way) < 24 && y > 24) return;
      setTucked(way > 0 && y > 24);
      turn = y;
    };
    window.addEventListener("scroll", scrolled, { passive: true });
    return () => {
      unlisten();
      window.removeEventListener("scroll", scrolled);
      player.current?.dispose();
      player.current = null;
    };
  }, []);

  // The engraving turns with the song, once in eight bars, and comes to rest
  // upright: it says the same thing twice, so every half turn is upright.
  const turning = state === "playing" && !paused;
  useEffect(() => {
    const ring = engraving.current;
    if (!turning || !ring || reducedMotion()) return;
    const lap = song.beat * 32_000;
    const turn = ring.animate({ transform: ["rotate(0deg)", "rotate(360deg)"] }, { duration: lap, iterations: Infinity });
    return () => {
      const angle = ((Number(turn.currentTime ?? 0) / lap) % 1) * 360;
      turn.cancel();
      ring.animate({ transform: [`rotate(${angle}deg)`, `rotate(${Math.ceil(angle / 180) * 180}deg)`] }, { duration: 1100, easing: "cubic-bezier(.16, .7, .2, 1)" });
    };
  }, [turning]);

  const playing = state === "playing" || state === "loading";
  const press = () => {
    if (playing) return player.current?.stop();
    setStarts(starts + 1);
    try {
      // All of it inside this press: Safari on iPhone starts sound nowhere else.
      player.current ??= new SongPlayer(setState);
      player.current.setVolume(volume);
      player.current.play();
    } catch {
      setState("failed");
    }
  };

  return (
    <section className={s.deck} data-state={state} data-tucked={tucked || undefined} data-deck="" aria-label="Music and motion" onPointerDown={() => setTucked(false)}>
      <span className={s.plate} aria-hidden="true" />
      <button
        type="button"
        className={`${s.motion} focus-ring`}
        onClick={() => signals.setPaused(!signals.paused)}
        title={paused ? "Play motion" : "Pause motion"}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {paused ? <path d="M3 12h18" /> : <path d="M3 12c2.2-7 4.4-7 6 0s3.8 7 6 0 3.6-7 6 0" />}
        </svg>
        <span className="sr-only">{paused ? "Play motion" : "Pause motion"}</span>
      </button>

      <div className={s.display}>
        <Dots state={state} turned={turned} starts={starts} />
        {playing ? (
          <input
            type="range"
            className={s.volume}
            min={0}
            max={1}
            step={0.05}
            value={volume}
            aria-label="Music volume"
            aria-valuetext={`${Math.round(volume * 100)} percent`}
            onChange={(event) => {
              const next = Number(event.target.value);
              turned.current = { value: next, up: next >= volume, at: performance.now() };
              setVolume(next);
              player.current?.setVolume(next);
            }}
          />
        ) : null}
      </div>

      <button type="button" className={`${s.knob} focus-ring`} aria-pressed={playing} onClick={press} title={playing ? "Turn the music off" : `Play “${song.title}”`}>
        <span className="sr-only">Keep playing music</span>
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7a3dff" />
              <stop offset=".55" stopColor="#4a14c9" />
              <stop offset="1" stopColor="#2b0a86" />
            </linearGradient>
            <linearGradient id={`${id}-top`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ff3d9a" />
              <stop offset=".46" stopColor="#ff9a3d" />
              <stop offset=".68" stopColor="#ffd9ac" />
              <stop offset=".95" stopColor="#3de0ff" />
            </linearGradient>
          </defs>
          <circle cx="40" cy="40" r="39" fill={`url(#${id}-body)`} />
          <circle cx="40" cy="40" r="36.5" fill="#0b0420" />
          <circle className={s.top} cx="40" cy="40" r="21" fill={`url(#${id}-top)`} />
          <path className={s.sign} d={playing ? "M35.5 32v16M44.5 32v16" : "M36 31.5v17l13.5-8.5z"} />
        </svg>
        {/* A picture of its own, so that turning it draws nothing again. */}
        <svg ref={engraving} className={s.engraving} viewBox="0 0 80 80" aria-hidden="true">
          <path id={`${id}-circle`} fill="none" d="M40 40m-26.5 0a26.5 26.5 0 1 1 53 0a26.5 26.5 0 1 1 -53 0" />
          <text textLength="160.9" lengthAdjust="spacing" transform="rotate(12 40 40)">
            <textPath href={`#${id}-circle`}>KEEP PLAYING · KEEP PLAYING ·</textPath>
          </text>
        </svg>
      </button>
      <span className={s.rim} aria-hidden="true" />
      <p className="sr-only" role="status">
        {state === "playing" ? `Now playing: ${song.title}, by YO Voice.` : state === "failed" ? "The music did not start. Press the button to try again." : ""}
      </p>
    </section>
  );
}

function Dots({ state, turned, starts }: { state: PlayerState; turned: React.RefObject<Turned>; starts: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const titled = useRef(0);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const ratio = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
    const dots = makeDots(DISPLAY_WIDTH * ratio);
    element.width = dots.board.width;
    element.height = dots.board.height;
    const grid = new Float32Array(COLUMNS * ROWS);
    const reduced = reducedMotion();
    const columns = spell(state === "failed" ? "Try again" : song.title);
    let step = 0;
    let words = state === "failed" || (state === "playing" && titled.current !== starts) ? 0 : -1;

    const paint = (now: number) => {
      const still = reduced || signals.paused;
      if (words >= 0) {
        titled.current = starts;
        // One column at a time; standing still, it would be three letters of a word.
        if (still || words++ > columns.length + COLUMNS) words = -1;
      }
      compose(grid, {
        state,
        words: words < 0 ? null : { columns, at: words },
        step: step++,
        sinceBeat: Math.min(1, -Math.log(Math.max(0.001, pulse.beat)) / 3.2),
        energy: pulse.energy,
        still,
        volume: turned.current && now - turned.current.at < 900 ? turned.current : null,
      });
      draw(context, grid, dots);
    };

    paint(performance.now());
    if (state === "off") return;
    // A display of dots does not need 60 frames: about 20 look right.
    let frame = 0;
    let last = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < 48) return;
      last = now;
      paint(now);
      if (state === "failed" && words < 0) cancelAnimationFrame(frame);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [state, turned, starts]);

  return <canvas ref={canvas} className={s.dots} aria-hidden="true" />;
}
