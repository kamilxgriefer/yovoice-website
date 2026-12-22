import { pulse } from "@/lib/pulse";

import { clamp, speech } from "./math";

const MEMORY = 120;

/**
 * What the picture hears: the music while the visitor listens, a drawn speech
 * signal the rest of the time. The last two seconds are kept, so a waveform
 * can show the sound travelling through it.
 */
export class Voice {
  /** True while the letters and waves follow the music. */
  music = false;
  /** Loudness now, 0 to 1. */
  level = 0;
  /** 1 on the beat, falling. Always 0 without music. */
  beat = 0;
  /** Which beat of the bar this is, 0 to 3, and seconds since it fell. */
  count = 0;
  since = 9;

  private readonly memory = new Float32Array(MEMORY);
  private head = 0;
  private time = 0;
  private lastBeat = 0;
  private lastBar = 0;

  tick(time: number, dt: number, paused: boolean) {
    this.time = time;
    this.music = pulse.on && !paused;
    this.level = this.music ? pulse.voice : speech(time);
    this.head = (this.head + 1) % MEMORY;
    this.memory[this.head] = this.level;
    if (!this.music) {
      this.beat = 0;
      this.since = 9;
      return;
    }
    // Both fall from 1; a rise means one has just been struck.
    this.since += dt;
    if (pulse.beat > this.lastBeat + 0.25) {
      this.count = pulse.bar > this.lastBar + 0.25 ? 0 : (this.count + 1) % 4;
      this.since = 0;
    }
    this.lastBeat = pulse.beat;
    this.lastBar = pulse.bar;
    this.beat = clamp(pulse.beat);
  }

  /** Loudness `ago` seconds back: the drawn signal, or what the music did. */
  at(ago: number, rate = 1): number {
    if (!this.music) return speech(this.time * rate - ago);
    const back = Math.min(MEMORY - 1, Math.round(ago * 60));
    return this.memory[(this.head - back + MEMORY) % MEMORY];
  }
}
