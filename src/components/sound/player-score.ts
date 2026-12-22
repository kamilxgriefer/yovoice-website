import type { Scene } from "@/lib/pulse";

/**
 * The arithmetic of the player: where the song's beats and bar lines are, and
 * how each part of a page lets it sound. No audio in here, so it can be tested
 * on its own. All times are seconds.
 */

/** What tools/prepare-homepage-track.py measured (song.json). */
export interface Song {
  /** The address of the MP3, with a mark of its contents. */
  file: string;
  title: string;
  seconds: number;
  beat: number;
  /** The first beat of the first bar. */
  downbeat: number;
  /** Its first sound: where both channels together pass `level`. */
  sound: { at: number; level: number };
  key: { tonic: string; mode: string };
  /** Brings it to the site's level at the deck's normal volume. */
  gain: number;
}

/** How the song sounds in one place. The song itself never changes. */
export interface Room {
  /** 1 is the song as it is. */
  level: number;
  /** Everything above fades away, in Hz; 20000 is open. */
  cut: number;
  /** Decibels more, or less, below 110 Hz. */
  floor: number;
}

export const ROOMS: Record<Scene, Room> = {
  start: { level: 0.89, cut: 20000, floor: 0 },
  // The visitor is speaking: the music goes behind a door, until they send.
  record: { level: 0.8, cut: 620, floor: -2 },
  chats: { level: 0.89, cut: 20000, floor: 0 },
  live: { level: 1, cut: 20000, floor: 1.5 },
  rules: { level: 0.74, cut: 6500, floor: 0 },
  questions: { level: 0.7, cut: 5600, floor: 0 },
  get: { level: 1, cut: 20000, floor: 1.5 },
  page: { level: 0.63, cut: 4600, floor: 0 },
};

const TINY = 1e-6;

/** The first beat (or bar line, with `beats` 4) at least `ahead` seconds away. `zero` is when the song began. */
export function next(now: number, zero: number, song: Song, beats: number, ahead: number) {
  const step = song.beat * beats;
  const first = zero + song.downbeat;
  return first + Math.ceil((now + ahead - first) / step - TINY) * step;
}

/** From the song's last sample to its first when it starts over: the bar it ends in, one silent bar, and it goes on in time. */
export function breath({ seconds, beat, downbeat }: Song) {
  const bar = beat * 4;
  return (Math.ceil((seconds - downbeat) / bar - TINY) + 1) * bar - seconds;
}

/** 1 on the beat, falling until the next one. `beats` counts from any beat. */
export function fall(beats: number) {
  return Math.exp(-3.2 * (beats - Math.floor(beats)));
}

/** A straight line through a clock that moves in steps: it follows slowly, and jumps only when the clock did. */
export class Steady {
  private offset = 0;
  private seen = 0;

  at(time: number, reading: number) {
    const off = reading - time - this.offset;
    if (Math.abs(off) > 0.06) this.seen = 0;
    this.offset += off * Math.max(0.02, 1 / ++this.seen);
    return time + this.offset;
  }
}

/** The notes for the small sounds: a five-note scale, safe over any chord of the key. */
export function scale({ tonic, mode }: Song["key"]) {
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
