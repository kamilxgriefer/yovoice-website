import type { Scene } from "@/lib/pulse";

/**
 * The arithmetic of the player: where the bar lines are and which passage a
 * scene wants. No audio in here, so it can be tested on its own. All times
 * are seconds of the audio clock.
 */

/** One looping stretch of the track, cut by tools/prepare-homepage-track.py. */
export interface Passage {
  /** Its first beat in the file, and its length: whole bars. */
  start: number;
  length: number;
  bars: number;
  /** Bars since the song's last eight-bar line where it was cut: 0, or 4. */
  phase: number;
  /** The loop jumps back this long before its bar line. */
  wrap: number;
  gain: number;
}

export interface Plan {
  /** Passages played one after the other, round and round. */
  play: string[];
  /** On top of the passage's own gain; 1 when missing. */
  level?: number;
  /** A soft low-pass in Hz; open when missing. */
  cut?: number;
}

export interface Track {
  file: string;
  bpm: number;
  /** Seconds. */
  beat: number;
  sampleRate: number;
  /** Where the pulse that measures the decoder's delay stands in the file. */
  mark: number;
  /** How much of the file before each passage leads into it. */
  lead: number;
  key: { tonic: string; mode: "major" | "minor" };
  passages: Record<string, Passage>;
  scenes: Record<Scene, Plan>;
}

/** The bar lines: one of them, and the length of a beat. */
export interface Grid {
  origin: number;
  beat: number;
}

/** Something that is playing or about to: a passage that entered at a bar line. */
export interface Cue {
  name: string;
  /** The bar line where it came in. */
  at: number;
  /** The bar of the passage that was played first. */
  entry: number;
}

/** These start from their first bar: a build and a drop make no sense halfway. */
const FROM_THE_TOP = new Set(["build", "drop"]);

const TINY = 1e-6;

/** The first bar line that is at least `ahead` seconds away. */
export function nextBar(now: number, { origin, beat }: Grid, ahead: number) {
  const bar = beat * 4;
  return origin + Math.max(0, Math.ceil((now + ahead - origin) / bar - TINY)) * bar;
}

/** 1 on the beat, falling until the next one. `beats` counts from any beat. */
export function fall(beats: number) {
  return Math.exp(-3.2 * (beats - Math.floor(beats)));
}

/** Which bar of its passage a cue has reached at a bar line. */
export function barAt(cue: Cue, passage: Passage, at: number, beat: number) {
  return (cue.entry + Math.round((at - cue.at) / (beat * 4))) % passage.bars;
}

/** The next time after `now` that a passage comes to its end. */
export function endAfter(cue: Cue, passage: Passage, now: number, beat: number) {
  const first = cue.at + (passage.bars - cue.entry) * beat * 4;
  return first + Math.max(0, Math.ceil((now - first) / passage.length - TINY)) * passage.length;
}

/**
 * The bar where the next passage comes in. The chords go round in eight bars,
 * so a passage takes over at the bar where the other one stopped and the
 * harmony goes on as if nothing had happened.
 */
export function entryBar(track: Track, from: Cue, to: string, at: number) {
  const next = track.passages[to];
  if (FROM_THE_TOP.has(to)) return 0;
  const last = track.passages[from.name];
  const reached = barAt(from, last, at, track.beat) + last.phase - next.phase;
  return (((reached % 8) + 8) % 8) % next.bars;
}

/** What a scene wants to hear, given what is playing now. */
export function wanted(plan: Plan, playing: string | null) {
  // Already in one of its passages: nothing has to change.
  return playing !== null && plan.play.includes(playing) ? playing : plan.play[0];
}

/** What follows when a passage has been played to its end, or null to loop it. */
export function following(plan: Plan, playing: string) {
  if (plan.play.length < 2) return null;
  const next = plan.play[(plan.play.indexOf(playing) + 1) % plan.play.length];
  return next === playing ? null : next;
}

/** The notes for the small sounds: a five-note scale, safe over any chord of the key. */
export function scale({ tonic, mode }: Track["key"]) {
  const names = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
  const place = Math.max(0, names.indexOf(tonic));
  const root = 60 + (place > 6 ? place - 12 : place);
  const steps = mode === "minor" ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
  /** The frequency of a degree of the scale; 0 is the tonic near middle C, 5 its octave. */
  return (degree: number) => {
    const octave = Math.floor(degree / 5);
    return 440 * 2 ** ((root + 12 * octave + steps[degree - 5 * octave] - 69) / 12);
  };
}
