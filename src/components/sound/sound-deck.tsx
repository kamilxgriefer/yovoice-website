"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import { MUSIC } from "@/components/sound/music";
import type { Player } from "@/components/sound/player";
import { primeAudio } from "@/components/sound/player-context";
import { pulse, signals } from "@/lib/pulse";

import { COLUMNS, MARGIN, ROWS, compose, draw, makeDot, type DisplayState } from "./dot-display";
import s from "./sound-deck.module.css";

/** Pages where people work or sign in: no music, no deck. */
const QUIET_PAGES = /^\/(?:login|register|forgot-password|reset-password|verify-email|account|admin|app|auth)(?:\/|$)/;

const VOLUME_START = 0.6;

/** Width of the display in CSS pixels; the same number is in the CSS module. */
const DISPLAY_WIDTH = 86;

/**
 * The deck: one place on every page that starts and stops the music and stops
 * the motion (owner's idea, 2026-12-22, after the corner of their keyboard).
 * Left: the motion switch. Middle: a display of dots with a speaker, which is
 * also the volume. Right: the knob engraved "Keep playing".
 *
 * It lives in the root layout, so the music goes on from page to page. It
 * never starts by itself and remembers nothing between visits; the player and
 * the track are fetched on the first press. Until the site has its song
 * (MUSIC), only the motion switch is there.
 */
export function SoundDeck() {
  // On a quiet page the deck leaves, and takes the music with it.
  return QUIET_PAGES.test(usePathname()) ? null : <Deck />;
}

function Deck() {
  const player = useRef<Player | null>(null);
  const wanted = useRef(false);
  const here = useRef(true);
  const [state, setState] = useState<DisplayState>("off");
  const [volume, setVolume] = useState(VOLUME_START);
  const [paused, setPaused] = useState(false);
  const turned = useRef<{ value: number; up: boolean; at: number } | null>(null);
  const ring = useId();

  const stop = useCallback(() => {
    wanted.current = false;
    player.current?.stop();
    setState("off");
  }, []);

  const start = useCallback(async () => {
    wanted.current = true;
    setState("loading");
    try {
      if (!player.current) {
        const { createPlayer } = await import("@/components/sound/player");
        const made = await createPlayer();
        // The visitor went to a quiet page while it was loading.
        if (!here.current) return made.dispose();
        player.current = made;
      }
      // Pressed again while it was loading: stay silent.
      if (!wanted.current) return;
      player.current.setVolume(volume);
      await player.current.play();
      if (wanted.current) setState("playing");
      else player.current.stop();
    } catch {
      wanted.current = false;
      setState("failed");
    }
  }, [volume]);

  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
      wanted.current = false;
      player.current?.dispose();
      player.current = null;
    };
  }, []);

  useEffect(() => signals.listen({ paused: setPaused }), []);

  const playing = state === "playing" || state === "loading";
  return (
    <section className={s.deck} data-state={state} data-music={MUSIC || undefined} aria-label={MUSIC ? "Music and motion" : "Motion"}>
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

      {MUSIC ? (
        <>
          <div className={s.display}>
            <Dots state={state} turned={turned} />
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

          <button
            type="button"
            className={`${s.knob} focus-ring`}
            aria-pressed={playing}
            onClick={() => {
              if (playing) return stop();
              primeAudio();
              void start();
            }}
            title={playing ? "Turn the music off" : "Play music"}
          >
            <span className="sr-only">Keep playing music</span>
            <svg viewBox="0 0 80 80" aria-hidden="true">
              <defs>
                <linearGradient id={`${ring}-body`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#7a3dff" />
                  <stop offset=".55" stopColor="#4a14c9" />
                  <stop offset="1" stopColor="#2b0a86" />
                </linearGradient>
                <linearGradient id={`${ring}-top`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#ff3d9a" />
                  <stop offset=".55" stopColor="#ff9a3d" />
                  <stop offset="1" stopColor="#3de0ff" />
                </linearGradient>
                <path id={`${ring}-circle`} d="M40 40m-26.5 0a26.5 26.5 0 1 1 53 0a26.5 26.5 0 1 1 -53 0" />
              </defs>
              <circle cx="40" cy="40" r="39" fill={`url(#${ring}-body)`} />
              <circle cx="40" cy="40" r="36.5" fill="#0b0420" />
              <g className={s.engraving}>
                <text textLength="160" lengthAdjust="spacing">
                  <textPath href={`#${ring}-circle`}>KEEP PLAYING · KEEP PLAYING ·</textPath>
                </text>
              </g>
              <circle className={s.top} cx="40" cy="40" r="21" fill={`url(#${ring}-top)`} />
              <path className={s.sign} d={playing ? "M35.5 32v16M44.5 32v16" : "M36 31.5v17l13.5-8.5z"} />
            </svg>
          </button>
          <span className={s.strip} aria-hidden="true" />
          <p className="sr-only" role="status">
            {state === "failed" ? "The music could not be loaded. Press the button to try again." : ""}
          </p>
        </>
      ) : null}
    </section>
  );
}

function Dots({
  state,
  turned,
}: {
  state: DisplayState;
  turned: React.RefObject<{ value: number; up: boolean; at: number } | null>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const ratio = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
    const size = (DISPLAY_WIDTH * ratio) / (COLUMNS + 2 * MARGIN);
    element.width = Math.round((COLUMNS + 2 * MARGIN) * size);
    element.height = Math.round((ROWS + 2 * MARGIN) * size);
    const halo = size * 2.3;
    const dot = makeDot(halo);
    const grid = new Float32Array(COLUMNS * ROWS);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const began = performance.now();

    const paint = (now: number) => {
      const recent = turned.current && now - turned.current.at < 900 ? turned.current : null;
      const calm = still || signals.paused;
      compose(grid, {
        state,
        time: calm ? 0 : (now - began) / 1000,
        sinceBeat: calm ? 0.36 : Math.min(1, -Math.log(Math.max(0.001, pulse.beat)) / 3.2),
        energy: pulse.energy,
        volume: recent,
      });
      draw(context, grid, size, dot, halo);
    };

    paint(began);
    if (state === "off" || state === "failed") return;
    // A display of dots does not need 60 frames: about 20 look right.
    let frame = 0;
    let last = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < 48) return;
      last = now;
      paint(now);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [state, turned]);

  return <canvas ref={canvas} className={s.dots} aria-hidden="true" />;
}
