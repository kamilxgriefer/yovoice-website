import type { Moment } from "@/lib/pulse";

import { scale, type Song } from "./player-score";

/** Never more than one small sound in this many seconds. */
export const BETWEEN = 0.25;

/**
 * The small sounds: a message landing, a send, someone joining. Drawn with
 * oscillators in the key of the song, quiet, and gone within a second.
 */
export function createMoments(context: BaseAudioContext, key: Song["key"], to: AudioNode) {
  const note = scale(key);
  // About 12 dB under the song: there when you listen for it, never over a word.
  const out = context.createGain();
  out.gain.value = 1.5;
  out.connect(to);
  const air = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = air.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  /** A gain that opens fast and dies away, connected and cleaned up. */
  function shape(at: number, attack: number, hold: number, level: number, pan = 0) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + attack);
    gain.gain.setTargetAtTime(0, at + attack, hold);
    const place = context.createStereoPanner();
    place.pan.value = pan;
    gain.connect(place).connect(out);
    return { gain, end: at + attack + hold * 7, off: () => place.disconnect() };
  }

  /** A soft wooden bar: a sine, its octave, and a trace of the fourth partial. */
  function bar(at: number, degree: number, level: number, pan = 0, hold = 0.11) {
    const f = note(degree);
    [
      [1, level, hold],
      [2, level * 0.24, hold * 0.6],
      [3.93, level * 0.12, hold * 0.22],
    ].forEach(([ratio, loud, long], i) => {
      const { gain, end, off } = shape(at, 0.004, long, loud, pan);
      const tone = context.createOscillator();
      tone.frequency.value = f * ratio;
      tone.detune.value = i === 1 ? 4 : 0;
      tone.connect(gain);
      tone.start(at);
      tone.stop(end);
      tone.onended = off;
    });
  }

  /** Moving air: noise through a band that slides from one pitch to another. */
  function wind(at: number, from: number, to: number, length: number, level: number, pan = 0) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + length * 0.6);
    gain.gain.linearRampToValueAtTime(0, at + length);
    const band = context.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 1.1;
    band.frequency.setValueAtTime(from, at);
    band.frequency.exponentialRampToValueAtTime(to, at + length);
    const place = context.createStereoPanner();
    place.pan.setValueAtTime(-pan, at);
    place.pan.linearRampToValueAtTime(pan, at + length);
    const source = context.createBufferSource();
    source.buffer = air;
    source.connect(band).connect(gain).connect(place).connect(out);
    source.start(at, 0, length + 0.05);
    source.onended = () => place.disconnect();
  }

  /** A soft thump under a landing. */
  function thump(at: number, level: number) {
    const { gain, end, off } = shape(at, 0.003, 0.045, level);
    const tone = context.createOscillator();
    tone.frequency.setValueAtTime(150, at);
    tone.frequency.exponentialRampToValueAtTime(72, at + 0.07);
    tone.connect(gain);
    tone.start(at);
    tone.stop(end);
    tone.onended = off;
  }

  /** "Yo", small and far away: a buzz through three resonances of a mouth. */
  function yo(at: number, degree: number, level: number, pan = 0) {
    const { gain, end, off } = shape(at, 0.03, 0.085, level, pan);
    const voice = context.createOscillator();
    voice.type = "sawtooth";
    const f = note(degree);
    voice.frequency.setValueAtTime(f * 0.88, at);
    voice.frequency.exponentialRampToValueAtTime(f, at + 0.07);
    voice.frequency.setValueAtTime(f, at + 0.2);
    voice.frequency.exponentialRampToValueAtTime(f * 0.96, at + 0.45);
    // From the "y" to the "o": the second resonance falls from 2300 to 900 Hz.
    for (const [from, to, q, loud] of [
      [320, 540, 5, 1],
      [2300, 920, 7, 0.75],
      [3100, 2700, 8, 0.22],
    ]) {
      const mouth = context.createBiquadFilter();
      mouth.type = "bandpass";
      mouth.Q.value = q;
      mouth.frequency.setValueAtTime(from, at);
      mouth.frequency.setValueAtTime(from, at + 0.03);
      mouth.frequency.exponentialRampToValueAtTime(to, at + 0.12);
      const part = context.createGain();
      part.gain.value = loud;
      voice.connect(mouth).connect(part).connect(gain);
    }
    voice.start(at);
    voice.stop(end);
    voice.onended = off;
  }

  const sounds: Record<Moment, (at: number, step: number) => void> = {
    land(at) {
      thump(at, 0.16);
      bar(at, 5, 0.07, -0.15);
    },
    open(at, step) {
      wind(at, 500, 4200, step * 4, 0.05, 0.4);
      bar(at + step, 4, 0.05, -0.2);
      bar(at + step * 2, 7, 0.055, 0.2);
    },
    pick(at) {
      bar(at, 8, 0.075, 0.15, 0.08);
    },
    send(at, step) {
      wind(at, 700, 5200, step * 3, 0.055, 0.5);
      bar(at, 5, 0.06, -0.3);
      bar(at + step, 7, 0.065);
      bar(at + step * 2, 10, 0.07, 0.3);
    },
    reply(at) {
      yo(at, 5, 0.28, 0.3);
      bar(at, 8, 0.035, 0.3);
    },
    join(at, step) {
      bar(at, 8, 0.06, -0.25);
      bar(at + step * 2, 10, 0.065, 0.25, 0.16);
    },
    mic(at) {
      yo(at, 2, 0.17, -0.1);
      bar(at, 5, 0.06, 0.1, 0.2);
    },
  };

  let last = -1;
  /** Plays a moment at `at` (a time on the grid); `step` is a sixteenth note. */
  return (moment: Moment, at: number, step: number) => {
    if (at - last < BETWEEN) return false;
    last = at;
    sounds[moment](at, step);
    return true;
  };
}
