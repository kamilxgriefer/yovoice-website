"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Mic, Pause, Play } from "lucide-react";

import { ORB_FRAGMENT, ORB_VERTEX } from "@/components/hero/voice-orb-shader";

/**
 * The living voice orb at the top of the homepage ("Żywy głos", V1 · Kula,
 * owner's choice 2026-12-19). It breathes and "speaks" with a speech-like
 * envelope, leans toward the pointer, and while the visitor holds it, it
 * follows their own voice level.
 *
 * Hold to talk analyses the microphone in the browser only (an AnalyserNode
 * reads the level); nothing is recorded, stored or sent, and the stream is
 * closed on every way out: release, cancel, leaving the button, the window
 * losing focus, unmount.
 *
 * Gates: reduced motion draws one still frame; the loop runs only while the
 * orb is on screen, the tab is visible and the Pause button is off (WCAG
 * 2.2.2); without WebGL, or when the GPU drops the context, the CSS orb
 * underneath shows instead. The pixel ratio is capped at 1.5.
 */

type MicState = "idle" | "on" | "off";

/** A finger has to rest this long before the orb asks for the microphone, so a swipe scrolls instead. */
const HOLD_DELAY_MS = 180;
/** A screen reader's click (no pointer, no held key) listens for this long. */
const CLICK_LISTEN_MS = 5000;

function speech(t: number) {
  const phrase = Math.max(0, Math.sin(t * 0.55)) ** 0.6;
  const syllable = 0.5 + 0.5 * Math.sin(t * 9 + Math.sin(t * 2.3) * 3);
  return phrase * (0.35 + 0.65 * syllable) * 0.55;
}

export function VoiceOrb() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const voiceRef = useRef<number | null>(null);
  const pausedRef = useRef(false);
  const talkingRef = useRef(false);
  const scheduleRef = useRef<() => void>(() => {});
  const micRef = useRef<{ stream: MediaStream; context: AudioContext; frame: number } | null>(null);
  const requestRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [mic, setMic] = useState<MicState>("idle");

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", { premultipliedAlpha: false, alpha: true, antialias: true });
    if (!canvas || !gl) {
      setFailed(true);
      return;
    }
    const compile = (type: number, text: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      return shader;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, ORB_VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, ORB_FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setFailed(true);
      return;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const u = (name: string) => gl.getUniformLocation(program, name);
    const [uR, uT, uM, uL, uS] = ["r", "t", "m", "lv", "sz"].map(u);

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let still = motion.matches;
    setReduced(still);
    let onScreen = true;
    let frame = 0;
    let running = false;
    let level = 0;
    let leanX = 0, leanY = 0, aimX = 0, aimY = 0;
    const start = performance.now();

    const draw = (t: number) => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      leanX += (aimX - leanX) * 0.06;
      leanY += (aimY - leanY) * 0.06;
      const target = voiceRef.current ?? (still ? 0.25 : speech(t));
      level += (target - level) * 0.12;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uR, width, height);
      gl.uniform1f(uT, t);
      gl.uniform2f(uM, leanX, leanY);
      gl.uniform1f(uL, level);
      gl.uniform1f(uS, 0.2);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const loop = () => {
      draw(still && !talkingRef.current ? 2 : (performance.now() - start) / 1000);
      frame = requestAnimationFrame(loop);
    };
    const schedule = () => {
      const shouldRun =
        onScreen && !document.hidden && (talkingRef.current || (!still && !pausedRef.current));
      if (shouldRun && !running) {
        running = true;
        frame = requestAnimationFrame(loop);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(frame);
      }
    };
    scheduleRef.current = schedule;

    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      schedule();
    });
    observer.observe(canvas);
    const onVisibility = () => schedule();
    const onMotion = () => {
      still = motion.matches;
      setReduced(still);
      draw(2);
      schedule();
    };
    const onPointer = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      aimX = ((event.clientX - box.left) / box.width - 0.5) * 2;
      aimY = -((event.clientY - box.top) / box.height - 0.5) * 2;
    };
    const onLost = (event: Event) => {
      event.preventDefault();
      running = false;
      cancelAnimationFrame(frame);
      setFailed(true);
    };
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", onMotion);
    window.addEventListener("pointermove", onPointer, { passive: true });
    canvas.addEventListener("webglcontextlost", onLost);

    draw(2);
    setReady(true);
    schedule();
    return () => {
      running = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
      window.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("webglcontextlost", onLost);
    };
  }, []);

  const stopTalking = useCallback(() => {
    // A newer number makes any request still waiting for the microphone stale.
    requestRef.current += 1;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    const open = micRef.current;
    micRef.current = null;
    if (open) {
      cancelAnimationFrame(open.frame);
      open.stream.getTracks().forEach((track) => track.stop());
      void open.context.close();
    }
    voiceRef.current = null;
    talkingRef.current = false;
    setMic((state) => (state === "on" ? "idle" : state));
    scheduleRef.current();
  }, []);

  const startTalking = useCallback(async () => {
    if (micRef.current || talkingRef.current) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setMic("off");
      return;
    }
    const request = ++requestRef.current;
    talkingRef.current = true;
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (request !== requestRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      const open = { stream, context, frame: 0 };
      micRef.current = open;
      setMic("on");
      scheduleRef.current();
      const listen = () => {
        analyser.getByteTimeDomainData(samples);
        let sum = 0;
        for (const value of samples) sum += ((value - 128) / 128) ** 2;
        voiceRef.current = Math.min(1, Math.sqrt(sum / samples.length) * 5);
        open.frame = requestAnimationFrame(listen);
      };
      listen();
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      if (request === requestRef.current) {
        talkingRef.current = false;
        setMic("off");
      }
    }
  }, []);

  useEffect(() => {
    window.addEventListener("blur", stopTalking);
    return () => {
      window.removeEventListener("blur", stopTalking);
      stopTalking();
    };
  }, [stopTalking]);

  const togglePause = () => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
    scheduleRef.current();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if ((event.key === " " || event.key === "Enter") && !event.repeat) {
      event.preventDefault();
      void startTalking();
    }
  };
  const onKeyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      stopTalking();
    }
  };
  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "touch") {
      // No preventDefault: a swipe stays a scroll and ends in pointercancel.
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        void startTalking();
      }, HOLD_DELAY_MS);
      return;
    }
    event.preventDefault();
    void startTalking();
  };
  const onClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    // detail 0: a click with no pointer and no held key, as a screen reader sends.
    if (event.detail === 0 && !talkingRef.current) {
      void startTalking();
      timerRef.current = setTimeout(stopTalking, CLICK_LISTEN_MS);
    }
  };

  const chip = mic === "off" ? "Microphone is off" : mic === "on" ? "Listening" : "Hold to talk";
  const status = mic === "off" ? "Microphone is off" : mic === "on" ? "Listening" : "";

  return (
    <div className="orb-stage" data-ready={(ready && !failed) || undefined}>
      <div className="orb-fallback" aria-hidden="true" />
      <canvas ref={canvasRef} className="orb-canvas" aria-hidden="true" hidden={failed} />
      <button
        type="button"
        className="orb-talk"
        data-mic={mic}
        onPointerDown={onPointerDown}
        onClick={onClick}
        onBlur={stopTalking}
        onPointerUp={stopTalking}
        onPointerCancel={stopTalking}
        onPointerLeave={stopTalking}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onContextMenu={(event) => event.preventDefault()}
      >
        <span className="orb-talk-chip">
          <Mic className="size-4" strokeWidth={2.4} aria-hidden="true" />
          {chip}
        </span>
        <span className="orb-talk-note">
          Nothing is recorded<span className="sr-only"> or sent</span>
        </span>
      </button>
      <span className="sr-only" aria-live="polite">
        {status}
      </span>
      {reduced ? null : (
        <button type="button" className="orb-pause" aria-pressed={paused} onClick={togglePause}>
          {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
          Pause animation
        </button>
      )}
    </div>
  );
}
