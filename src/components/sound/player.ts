import { pulse, signals, type Moment, type Scene } from "@/lib/pulse";

import { audioContext, claimSpeaker, closeAudio } from "./player-context";
import { createMoments } from "./player-moments";
import { endAfter, entryBar, fall, following, nextBar, wanted, type Cue, type Grid } from "./player-score";
import { loadTrack, type Loaded } from "./player-track";

export interface Player {
  /** Starts from silence. Rejects when the track cannot be loaded or played. */
  play(): Promise<void>;
  /** Fades out and stops. */
  stop(): void;
  /** 0 to 1. */
  setVolume(volume: number): void;
  /** Releases everything. */
  dispose(): void;
}

/** Switching on and off, in seconds. */
const FADE = 0.6;
/** The deck's normal volume: here the drop plays at the track's own -18 LUFS. */
const NORMAL_VOLUME = 0.6;
/** A change of passage is planned at least this long before its bar line. */
const AHEAD = 0.12;
/** After a send the drop stays at least this many bars, wherever the visitor goes. */
const DROP_BARS = 4;
const OPEN = 20000;
/** The limiter looks this far ahead. */
const LIMITER = 0.006;

const gone = () => {};

/** A cue with its sound: one looping source and its own fader. */
interface Voice extends Cue {
  source: AudioBufferSourceNode;
  gain: GainNode;
  echo: GainNode;
  level: number;
  /** When it starts to come in, before its bar line. */
  from: number;
}

/**
 * Plays the track and follows the visitor: every scene of the page has its
 * passages (public/audio/homepage.json), and a change always lands on a bar
 * line. While it plays it writes `pulse` once per frame.
 *
 *   passage -> its fader -> level and low-pass of the scene ─┬─> volume -> on/off -> limiter -> out
 *   small sounds and the echo of the passage that leaves ────┤
 *                                                            └─> analyser (as late as the speakers)
 */
class ScenePlayer implements Player {
  private context: AudioContext | null = null;
  private desk: Desk | null = null;
  private loaded: Loaded | null = null;
  private loading: { done: Promise<Loaded>; abort: AbortController } | null = null;
  private volume = NORMAL_VOLUME;

  /** The visitor wants to hear music. */
  private on = false;
  private turn = 0;
  private disposed = false;
  /** The sources exist, even if they are fading out or the tab is hidden. */
  private running = false;
  private asleep = false;
  private ending = 0;

  private grid: Grid = { origin: 0, beat: 0.5 };
  private playing: Voice | null = null;
  private coming: Voice | null = null;
  /** The scene changed while a change was already under way. */
  private again = false;
  private stayUntil = 0;
  private moments: ReturnType<typeof createMoments> | null = null;

  private frame = 0;
  private clock = 0;
  private forget: () => void;

  constructor(private readonly released: () => void) {
    const unlisten = signals.listen({
      scene: () => this.sceneChanged(),
      moment: (moment) => this.momentHappened(moment),
    });
    const seen = () => (document.hidden ? this.sleep() : this.wake());
    const left = () => this.sleep(true);
    document.addEventListener("visibilitychange", seen);
    window.addEventListener("pagehide", left);
    window.addEventListener("pageshow", seen);
    this.forget = () => {
      unlisten();
      document.removeEventListener("visibilitychange", seen);
      window.removeEventListener("pagehide", left);
      window.removeEventListener("pageshow", seen);
    };
  }

  // ------------------------------------------------------------ on and off
  async play() {
    if (this.disposed) throw new Error("the player was released");
    this.on = true;
    const turn = ++this.turn;
    const current = () => this.on && !this.disposed && turn === this.turn;
    // Pressed again while the music was still fading out: keep what is there.
    clearTimeout(this.ending);
    try {
      const context = audioContext();
      this.context = context;
      // Asked for at once, while the browser still remembers the press.
      claimSpeaker(true);
      const awake = context.resume();
      awake.catch(gone);
      const loaded = this.loaded ?? (await this.load(context));
      if (!current()) return;
      this.loaded = loaded;
      if (!document.hidden) await before(3000, awake, "the browser did not let the sound start");
      if (!current()) return;
      this.begin();
    } catch (error) {
      // Switched off, or on again, in the meantime: nothing failed.
      if (!current()) return;
      this.on = false;
      this.end();
      throw error;
    }
  }

  stop() {
    this.on = false;
    this.turn++;
    this.loading?.abort.abort();
    this.loading = null;
    this.rest();
    if (!this.running) {
      void this.context?.suspend().catch(gone);
      return;
    }
    if (this.asleep) return this.end();
    this.desk?.fade.to(0, FADE);
    clearTimeout(this.ending);
    this.ending = window.setTimeout(() => this.end(), FADE * 1000 + 60);
  }

  setVolume(volume: number) {
    this.volume = Math.min(1, Math.max(0, volume));
    const { context, desk } = this;
    if (context && desk) desk.volume.gain.setTargetAtTime(loudness(this.volume), context.currentTime, 0.03);
  }

  dispose() {
    if (this.disposed) return;
    this.stop();
    this.disposed = true;
    this.end();
    this.forget();
    this.desk?.off();
    this.desk = null;
    this.loaded = null;
    this.moments = null;
    this.context = null;
    closeAudio();
    this.released();
  }

  /** One download at a time; a second press waits for the same one. */
  private load(context: AudioContext) {
    if (!this.loading) {
      const abort = new AbortController();
      const loading = { abort, done: loadTrack(context, abort.signal) };
      const over = () => {
        if (this.loading === loading) this.loading = null;
      };
      loading.done.then(over, over);
      this.loading = loading;
    }
    return this.loading.done;
  }

  private begin() {
    const { context, loaded } = this;
    if (!context || !loaded) return;
    clearTimeout(this.ending);
    if (!this.running) {
      this.desk ??= new Desk(context, loaded.track.beat);
      this.moments ??= createMoments(context, loaded.track.key, this.desk.small);
      this.desk.volume.gain.value = loudness(this.volume);
      this.desk.fade.set(0);
      const at = this.whole(context.currentTime + 0.08);
      this.grid = { origin: at, beat: loaded.track.beat };
      const plan = loaded.track.scenes[signals.scene];
      this.tone(signals.scene, at, true);
      this.playing = this.voice(plan.play[0], at, 0, 0);
      this.stayUntil = 0;
      this.running = true;
      this.clock = 0;
    } else {
      // Back before the fade was over: the same voices come up again.
      this.sceneChanged();
    }
    if (document.hidden) return this.sleep(true);
    this.desk?.fade.to(1, FADE);
    this.watch();
  }

  /** Silence: every source is let go, the audio thread rests. */
  private end() {
    clearTimeout(this.ending);
    this.rest();
    for (const voice of [this.playing, this.coming]) voice?.source.stop();
    this.playing = this.coming = null;
    this.running = this.asleep = this.again = false;
    claimSpeaker(false);
    void this.context?.suspend().catch(gone);
  }

  // -------------------------------------------------------- the tab is left
  private sleep(now = false) {
    if (!this.running || this.asleep) return;
    if (!this.on) return this.end();
    this.asleep = true;
    this.rest();
    this.desk?.fade.to(0, now ? 0 : 0.2);
    clearTimeout(this.ending);
    if (now) void this.context?.suspend().catch(gone);
    else this.ending = window.setTimeout(() => void this.context?.suspend().catch(gone), 260);
  }

  private wake() {
    if (!this.asleep || !this.on) return;
    this.asleep = false;
    clearTimeout(this.ending);
    void this.context?.resume().catch(gone);
    this.clock = 0;
    this.desk?.fade.to(1, FADE);
    this.watch();
  }

  // ------------------------------------------------------------- the music
  /** A time that falls on a whole sample, so nothing has to be interpolated. */
  private whole(time: number) {
    const rate = this.context?.sampleRate ?? 48000;
    return Math.round(time * rate) / rate;
  }

  /** A passage that is in full at the bar line `at`, and comes in over `lead` seconds before it. */
  private voice(name: string, at: number, entry: number, lead: number): Voice {
    const context = this.context!;
    const { track, audio, late } = this.loaded!;
    const passage = track.passages[name];
    const source = context.createBufferSource();
    const gain = context.createGain();
    const echo = context.createGain();
    source.buffer = audio;
    source.loop = true;
    source.loopStart = this.whole(late + passage.start - passage.wrap);
    source.loopEnd = this.whole(source.loopStart + passage.length);
    const from = this.whole(at - lead);
    echo.gain.value = 0;
    if (lead > 0) {
      gain.gain.value = 0;
      gain.gain.setValueCurveAtTime(curve(passage.gain, true), from, lead * 0.9);
    } else gain.gain.value = passage.gain;
    source.connect(gain).connect(this.desk!.music);
    source.connect(echo).connect(this.desk!.echo);
    source.onended = () => {
      gain.disconnect();
      echo.disconnect();
    };
    source.start(from, this.whole(late + passage.start + entry * track.beat * 4) - (at - from));
    return { name, at, entry, source, gain, echo, level: passage.gain, from };
  }

  /** Hands over to another passage at the bar line `at`. */
  private hand(to: string, at: number) {
    const { context, playing } = this;
    const { track } = this.loaded!;
    if (!context || !playing) return;
    at = this.whole(at);
    const lead = Math.min(track.lead, at - context.currentTime - 0.03);
    this.coming = this.voice(to, at, entryBar(track, playing, to, at), lead);
    // The one that leaves is gone when the new first beat falls, and leaves
    // an echo of its last beat behind.
    playing.gain.gain.setValueCurveAtTime(curve(playing.level, false), this.coming.from, lead * 0.98);
    playing.echo.gain.setValueAtTime(0, this.coming.from);
    playing.echo.gain.linearRampToValueAtTime(playing.level * 0.5, at - lead * 0.3);
    playing.echo.gain.linearRampToValueAtTime(0, at);
    playing.source.stop(at + 0.02);
  }

  /** Takes a planned change back, as long as nothing of it was heard. */
  private takeBack() {
    const { coming, playing } = this;
    if (!coming || !playing) return;
    coming.source.stop();
    coming.source.disconnect();
    for (const { gain } of [playing.gain, playing.echo]) gain.cancelScheduledValues(0);
    playing.gain.gain.value = playing.level;
    playing.echo.gain.value = 0;
    // A source that was told to stop cannot be told to go on; a stop far
    // away replaces the near one.
    playing.source.stop(playing.at + 86400);
    this.coming = null;
  }

  private sceneChanged() {
    const { context, playing, loaded } = this;
    if (!this.running || !context || !playing || !loaded) return;
    const now = context.currentTime;
    if (this.coming) {
      // Already heard, or promised by a send: look again when it is in.
      if (now > this.coming.from - 0.02 || this.coming.at < this.stayUntil) {
        this.again = true;
        return;
      }
      this.takeBack();
    }
    const { track } = loaded;
    const to = wanted(track.scenes[signals.scene], playing.name);
    let at = nextBar(now, this.grid, AHEAD);
    if (to !== playing.name) {
      if (at < this.stayUntil) at = this.stayUntil;
      this.hand(to, at);
    }
    this.tone(signals.scene, at);
  }

  /** Level and low-pass of a scene, moving over the beat before a bar line. */
  private tone(scene: Scene, at: number, now = false) {
    const { level = 1, cut = OPEN } = this.loaded!.track.scenes[scene];
    const { scene: gain, cut: filter } = this.desk!;
    const time = this.context!.currentTime;
    for (const [param, value] of [
      [gain.gain, level],
      [filter.frequency, cut],
    ] as const) {
      param.cancelScheduledValues(0);
      if (now) param.value = value;
      else param.setTargetAtTime(value, Math.max(time, at - this.grid.beat), this.grid.beat * 0.45);
    }
  }

  private momentHappened(moment: Moment) {
    const { context, playing, loaded } = this;
    if (!this.running || !this.on || this.asleep || !context || !playing || !loaded) return;
    const step = this.grid.beat / 4;
    const now = context.currentTime;
    const at = this.grid.origin + Math.ceil((now + 0.005 - this.grid.origin) / step) * step;
    this.moments?.(moment, at, step);
    // Sent: what was building up may go off.
    const { track } = loaded;
    const builds = (this.coming ?? playing).name === "build";
    if (moment !== "send" || !builds || !track.scenes[signals.scene].play.includes("drop")) return;
    if (this.coming) {
      if (now > this.coming.from - 0.02) return;
      this.takeBack();
    }
    const bar = nextBar(now, this.grid, AHEAD);
    this.stayUntil = bar + DROP_BARS * 4 * this.grid.beat;
    if (this.playing!.name !== "drop") this.hand("drop", bar);
  }

  // ------------------------------------------------------- once per frame
  private watch() {
    cancelAnimationFrame(this.frame);
    const tick = (time: number) => {
      this.frame = requestAnimationFrame(tick);
      this.follow(time / 1000);
    };
    this.frame = requestAnimationFrame(tick);
  }

  private rest() {
    cancelAnimationFrame(this.frame);
    pulse.on = false;
    pulse.beat = pulse.bar = pulse.voice = pulse.energy = 0;
  }

  private follow(time: number) {
    const { context, desk, loaded, grid } = this;
    if (!context || !desk || !loaded || !this.playing) return;
    if (context.state !== "running") {
      // A phone call, or the output device went away.
      pulse.on = false;
      return;
    }
    const now = context.currentTime;
    const { track } = loaded;

    if (this.coming && now >= this.coming.at) {
      this.playing = this.coming;
      this.coming = null;
      if (this.again) {
        this.again = false;
        this.sceneChanged();
      }
    }
    if (!this.coming) {
      // The last bar of a passage: what comes after it?
      const next = following(track.scenes[signals.scene], this.playing.name);
      const end = endAfter(this.playing, track.passages[this.playing.name], now + AHEAD, grid.beat);
      if (next && end - now < grid.beat * 3 && end >= this.stayUntil) this.hand(next, end);
    }

    // The audio clock moves in small jumps and the speakers are late: follow
    // it smoothly, on the time that is heard now.
    const late = (context.outputLatency || context.baseLatency || 0) + LIMITER;
    const offset = now - late - time;
    if (Math.abs(offset - this.clock) > 0.05) this.clock = offset;
    else this.clock += (offset - this.clock) * 0.06;
    const beats = (time + this.clock - grid.origin) / grid.beat;
    desk.listen(late, time);
    pulse.on = true;
    pulse.beat = beats < 0 ? 0 : fall(beats);
    pulse.bar = beats < 0 ? 0 : fall(beats / 4);
    pulse.voice = desk.voice;
    pulse.energy = desk.energy;
  }
}

/** The deck's slider as a gain: 1 at the normal volume, 6 dB more at the top. */
function loudness(volume: number) {
  return (volume / NORMAL_VOLUME) ** 1.36;
}

/** Equal power: two passages that cross keep their loudness. */
function curve(level: number, up: boolean) {
  const points = new Float32Array(33);
  for (let i = 0; i < 33; i++) {
    const angle = (i / 32) * (Math.PI / 2);
    points[i] = level * (up ? Math.sin(angle) : Math.cos(angle));
  }
  return points;
}

function before<T>(milliseconds: number, promise: Promise<T>, problem: string) {
  let timer = 0;
  const late = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => reject(new Error(problem)), milliseconds);
  });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

/** Everything between the passages and the speakers. Made once per player. */
class Desk {
  readonly music: GainNode;
  readonly echo: DelayNode;
  readonly small: GainNode;
  readonly scene: GainNode;
  readonly cut: BiquadFilterNode;
  readonly volume: GainNode;
  readonly fade: Fader;
  voice = 0;
  energy = 0;

  private readonly analyser: AnalyserNode;
  private readonly late: DelayNode;
  private readonly bins: Float32Array<ArrayBuffer>;
  private readonly out: GainNode;
  private readonly from: number;
  private readonly to: number;
  private high = -40;
  private low = -52;
  private last = 0;

  constructor(
    private readonly context: AudioContext,
    beat: number,
  ) {
    const gain = (value: number) => {
      const node = context.createGain();
      node.gain.value = value;
      return node;
    };
    const filter = (type: BiquadFilterType, frequency: number) => {
      const node = context.createBiquadFilter();
      node.type = type;
      node.frequency.value = frequency;
      node.Q.value = 0.4;
      return node;
    };
    this.music = gain(1);
    this.small = gain(1.35);
    this.scene = gain(1);
    this.cut = filter("lowpass", OPEN);
    this.volume = gain(1);
    const sum = gain(1);

    // Three quarters of a beat apart, thinner every time.
    this.echo = context.createDelay(2);
    this.echo.delayTime.value = beat * 0.75;
    const back = gain(0.4);
    const thin = filter("highpass", 380);
    const soft = filter("lowpass", 3400);
    this.echo.connect(thin).connect(soft).connect(back).connect(this.echo);
    soft.connect(this.scene);
    // The small sounds get a little of the same room.
    this.small.connect(gain(0.22)).connect(this.echo);
    this.small.connect(sum);

    const switched = gain(0);
    this.fade = new Fader(context, switched.gain);
    // Only touches peaks above -4 dB; its built-in make-up gain is taken out again.
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -4;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    this.out = gain(10 ** ((-3.8 * 0.6) / 20));
    this.music.connect(this.scene).connect(this.cut).connect(sum);
    sum.connect(this.volume).connect(switched).connect(limiter).connect(this.out).connect(context.destination);

    this.late = context.createDelay(1);
    this.analyser = context.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0;
    sum.connect(this.late).connect(this.analyser);
    this.bins = new Float32Array(this.analyser.frequencyBinCount);
    const width = context.sampleRate / this.analyser.fftSize;
    this.from = Math.round(300 / width);
    this.to = Math.round(3400 / width);
  }

  /** Reads the loudness of the voice's range and of everything. */
  listen(late: number, time: number) {
    if (Math.abs(this.late.delayTime.value - late) > 0.01) this.late.delayTime.value = Math.min(1, late);
    const passed = Math.min(0.1, Math.max(0.001, time - this.last));
    this.last = time;
    this.analyser.getFloatFrequencyData(this.bins);
    let voice = 1e-9;
    let all = 1e-9;
    for (let i = 1; i < this.bins.length; i++) {
      const power = 10 ** (Math.max(-120, this.bins[i]) / 10);
      all += power;
      if (i >= this.from && i <= this.to) voice += power;
    }
    const loud = 10 * Math.log10(voice);
    // Between the quietest and the loudest of the last seconds, so the letters
    // move as much in a calm passage as in the drop.
    this.high = Math.max(loud, this.high - 1.5 * passed);
    this.low = Math.min(loud, this.low + 3 * passed);
    const span = Math.max(9, this.high - this.low);
    this.voice = glide(this.voice, clamp((loud - this.high + span) / span), passed);
    this.energy = glide(this.energy, clamp((10 * Math.log10(all) + 37) / 11), passed);
  }

  off() {
    this.out.disconnect();
    for (const node of [this.music, this.echo, this.small, this.scene, this.late]) node.disconnect();
  }
}

/** Up at once, down softly. */
function glide(from: number, to: number, seconds: number) {
  return from + (to - from) * (1 - Math.exp(-seconds / (to > from ? 0.025 : 0.11)));
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** A gain that can turn round halfway: it knows where it is without asking the browser. */
class Fader {
  private start = 0;
  private length = 0;
  private from = 0;
  private target = 0;

  constructor(
    private readonly context: AudioContext,
    private readonly param: AudioParam,
  ) {}

  set(value: number) {
    this.param.cancelScheduledValues(0);
    this.param.value = value;
    this.from = this.target = value;
    this.length = 0;
  }

  to(value: number, seconds: number) {
    const now = this.context.currentTime;
    const part = this.length ? clamp((now - this.start) / this.length) : 1;
    const here = this.from + (this.target - this.from) * part;
    if (seconds <= 0) return this.set(value);
    // From nothing to everything takes `seconds`; from halfway, half of it.
    const length = Math.max(0.03, seconds * Math.abs(value - here));
    this.param.cancelScheduledValues(0);
    this.param.setValueAtTime(here, now);
    this.param.linearRampToValueAtTime(value, now + length);
    this.start = now;
    this.length = length;
    this.from = here;
    this.target = value;
  }
}

/** One player per page: whoever asks twice gets the same one. */
let only: ScenePlayer | null = null;

export async function createPlayer(): Promise<Player> {
  only ??= new ScenePlayer(() => {
    only = null;
  });
  return only;
}
