import { pulse, signals, type Moment } from "@/lib/pulse";

import { Ear } from "./player-ear";
import { createMoments } from "./player-moments";
import { ROOMS, Steady, breath, fall, next, type Room, type Song } from "./player-score";
import data from "./song.json";

export const song: Song = data;

export type PlayerState = "off" | "loading" | "playing" | "failed";

/** The deck's normal volume, 0 to 1. Its top is as loud as the song's own file. */
export const NORMAL_VOLUME = 0.8;

/** Give up when nothing at all arrives for this long, in milliseconds. */
const PATIENCE = 20_000;
/** A gap in the download shorter than this is not worth a word. */
const HICCUP = 500;
/** On and off, in seconds. */
const FADE = 0.6;

const gone = () => {};

/**
 * Plays the site's song from its first second to its last, and then again.
 * Nothing on a page ever moves its place; a page only changes the room it is
 * heard in (ROOMS), and that change lands on a bar line.
 *
 *   <audio> -> level -> door (low-pass) -> floor (low shelf) ─┬─> volume -> on/off -> speakers
 *      └─> ear (pulse)                         small sounds ──┘
 *
 * The song streams through one <audio> element: it starts within moments, and
 * the three minutes never lie decoded in memory (70 MB). Make the player and
 * call `play` inside the visitor's own tap: Safari on iPhone lets sound start
 * nowhere else, which is why this code comes with the page and only the song
 * is fetched on demand.
 */
export class SongPlayer {
  private readonly context = new AudioContext();
  private readonly audio = new Audio();
  private readonly level = this.context.createGain();
  private readonly door = this.context.createBiquadFilter();
  private readonly floor = this.context.createBiquadFilter();
  private readonly volume = this.context.createGain();
  private readonly fade = this.context.createGain();
  private readonly ear: Ear;
  private readonly small: ReturnType<typeof createMoments>;
  private readonly forget = new AbortController();

  /** The visitor wants to hear the song. */
  private on = false;
  private state: PlayerState = "off";
  private room: Room = ROOMS.start;
  /** The end of a fade, or the breath before the song starts over. */
  private later = 0;
  /** Something is slow to arrive. */
  private slow = 0;
  private frame = 0;

  private readonly now = new Steady();
  private readonly place = new Steady();
  /** How far the element's clock runs ahead of what it plays; measured at the first sound. */
  private ahead = 0;
  private measured = false;
  /** When the song began, on the context's clock. */
  private zero: number | null = null;

  constructor(private readonly report: (state: PlayerState) => void) {
    const { context, audio } = this;
    const source = context.createMediaElementSource(audio);
    this.door.type = "lowpass";
    this.door.frequency.value = this.room.cut;
    this.door.Q.value = -3;
    this.floor.type = "lowshelf";
    this.floor.frequency.value = 110;
    this.volume.gain.value = song.gain;
    this.fade.gain.value = 0;
    source.connect(this.level).connect(this.door).connect(this.floor).connect(this.volume);
    this.volume.connect(this.fade).connect(context.destination);
    this.ear = new Ear(context, source);
    this.small = createMoments(context, song.key, this.volume);

    audio.preload = "auto";
    // Sent to another speaker it would leave this graph.
    audio.disableRemotePlayback = true;

    const { signal } = this.forget;
    const when = (target: EventTarget, name: string, act: () => void) => target.addEventListener(name, act, { signal });
    when(audio, "playing", () => {
      clearTimeout(this.slow);
      if (this.on) this.say("playing");
    });
    when(audio, "waiting", () => {
      clearTimeout(this.slow);
      this.slow = window.setTimeout(() => this.loading(), HICCUP);
    });
    when(audio, "progress", () => {
      if (this.state === "loading") this.loading();
    });
    when(audio, "error", () => this.fail());
    when(audio, "ended", () => {
      this.measured = false;
      if (this.on) this.after(breath(song), () => this.start());
    });
    // A phone call, pulled headphones: the deck says what is true.
    when(audio, "pause", () => {
      if (this.on && audio.paused && !audio.ended) this.stop(0);
    });
    when(audio, "play", () => {
      if (!this.on && !audio.paused && !this.later) this.play();
    });
    when(document, "visibilitychange", () => {
      if (!this.on || document.hidden) return;
      void context.resume().catch(gone);
      if (audio.paused && !this.later) this.start();
    });
    when(window, "pagehide", () => this.stop(0));
    signal.addEventListener(
      "abort",
      signals.listen({
        scene: (scene) => this.enter(ROOMS[scene]),
        moment: (moment) => this.happened(moment),
      }),
    );
  }

  // ------------------------------------------------------------ on and off
  play() {
    if (this.on) return;
    const { audio, context } = this;
    this.on = true;
    clearTimeout(this.later);
    this.later = 0;
    speaker(true);
    void context.resume().catch(gone);
    this.session(true);
    // Still fading out: it only has to come up again.
    if (!audio.paused && audio.readyState > 2) this.say("playing");
    else {
      this.loading();
      this.start();
    }
    this.enter(ROOMS[signals.scene], true);
    this.slide(this.fade.gain, 1, FADE / 5);
    this.watch();
  }

  /** Goes on from the same place at the next `play`. */
  stop(seconds = FADE) {
    if (!this.on) return;
    this.on = false;
    this.quiet();
    clearTimeout(this.slow);
    this.session(false);
    this.say("off");
    const hush = () => {
      this.audio.pause();
      // It never sounded: do not go on downloading.
      if (!this.audio.currentTime) this.unload();
      void this.context.suspend().catch(gone);
      speaker(false);
    };
    clearTimeout(this.later);
    this.later = 0;
    this.slide(this.fade.gain, 0, FADE / 6);
    if (seconds && this.audio.currentTime) this.after(seconds, hush);
    else hush();
  }

  /** 0 to 1. */
  setVolume(volume: number) {
    this.slide(this.volume.gain, song.gain * (volume / NORMAL_VOLUME) ** 1.2, 0.03);
  }

  /** Fades out, and lets go of everything. */
  dispose() {
    this.stop();
    this.forget.abort();
    clearTimeout(this.slow);
    window.setTimeout(() => {
      this.unload();
      void this.context.close().catch(gone);
    }, FADE * 1000 + 100);
    const session = navigator.mediaSession;
    if (session) {
      session.metadata = null;
      for (const action of ["play", "pause"] as const) session.setActionHandler(action, null);
    }
  }

  private say(state: PlayerState) {
    if (state === this.state) return;
    this.state = state;
    this.report(state);
  }

  private start() {
    if (!this.audio.getAttribute("src")) {
      this.audio.src = song.file;
      this.measured = false;
    }
    this.audio.play().catch((problem: DOMException) => {
      // Aborted: switched off while it was loading.
      if (problem.name !== "AbortError") this.fail();
    });
  }

  private loading() {
    if (!this.on) return;
    this.say("loading");
    clearTimeout(this.slow);
    this.slow = window.setTimeout(() => this.fail(), PATIENCE);
  }

  private fail() {
    if (!this.on) return;
    this.stop(0);
    // The next press asks for the song again.
    this.unload();
    this.say("failed");
  }

  private unload() {
    if (!this.audio.getAttribute("src")) return;
    this.audio.removeAttribute("src");
    this.audio.load();
  }

  private after(seconds: number, act: () => void) {
    clearTimeout(this.later);
    this.later = window.setTimeout(() => {
      this.later = 0;
      act();
    }, seconds * 1000);
  }

  /** What a phone's lock screen shows, and its two buttons. */
  private session(playing: boolean) {
    const session = navigator.mediaSession;
    if (!session) return;
    session.metadata ??= new MediaMetadata({
      title: song.title,
      artist: "YO Voice",
      artwork: [192, 512].map((size) => ({ src: `/icons/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png" })),
    });
    session.playbackState = playing ? "playing" : "paused";
    session.setActionHandler("play", () => this.play());
    session.setActionHandler("pause", () => this.stop());
  }

  // -------------------------------------------------------------- the page
  /** Another room, there at the next bar line: a door closes over the beat before it, and opens at the last moment. */
  private enter(room: Room, atOnce = false) {
    const opens = room.cut > this.room.cut;
    this.room = room;
    const now = this.context.currentTime;
    if (atOnce || this.zero === null) return this.turn(room, now, 0.05);
    const bar = next(now, this.zero, song, 4, song.beat / 2);
    const from = Math.max(now, bar - (opens ? 0.35 : 1) * song.beat);
    this.turn(room, from, (bar - from) / 3);
  }

  private turn(room: Room, from: number, seconds: number) {
    for (const [param, value] of [
      [this.level.gain, room.level],
      // In cents, so the door closes and opens evenly to the ear.
      [this.door.detune, 1200 * Math.log2(room.cut / ROOMS.start.cut)],
      [this.floor.gain, room.floor],
    ] as const) {
      this.slide(param, value, seconds, from);
    }
  }

  /** What is under way goes on until the new change begins, and that one starts from wherever it is then. */
  private slide(param: AudioParam, value: number, seconds: number, from = this.context.currentTime) {
    param.cancelScheduledValues(this.context.currentTime);
    param.setTargetAtTime(value, from, seconds);
  }

  private happened(moment: Moment) {
    if (!this.on || this.zero === null || this.context.state !== "running") return;
    const now = this.context.currentTime;
    this.small(moment, next(now, this.zero, song, 0.25, 0.005), song.beat / 4);
    if (moment === "send" && this.room === ROOMS.record) {
      // Sent: the door opens on the beat.
      this.room = ROOMS.chats;
      this.turn(this.room, next(now, this.zero, song, 1, 0.02), 0.07);
    }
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

  private quiet() {
    cancelAnimationFrame(this.frame);
    pulse.on = false;
    pulse.beat = pulse.bar = pulse.voice = pulse.energy = 0;
  }

  private follow(time: number) {
    const { context, audio, ear } = this;
    const sounds = !audio.paused && audio.readyState > 2;
    // Between the last note and the first the visitor is still listening.
    pulse.on = context.state === "running" && (sounds || audio.ended);
    if (!pulse.on) return;

    const now = this.now.at(time, context.currentTime);
    if (sounds) {
      const place = this.place.at(now, audio.currentTime);
      if (!this.measured && place > song.sound.at + 0.35) {
        this.measured = true;
        const first = ear.firstSound(song);
        if (first !== null && place < 1) this.ahead = place - (now - first + song.sound.at);
      }
      this.zero = now - place + this.ahead;
    }
    if (this.zero === null) return;
    // What is heard when this frame is seen: the speakers are a little late,
    // and so is the picture (half a frame, whoever draws first).
    const late = context.outputLatency || context.baseLatency || 0;
    const heard = now - late + 0.008 - this.zero;
    const beats = (heard - song.downbeat) / song.beat;
    const silent = beats < 0 || heard > song.seconds;
    ear.listen(late, time);
    pulse.beat = silent ? 0 : fall(beats);
    pulse.bar = silent ? 0 : fall(beats / 4);
    pulse.voice = ear.voice;
    pulse.energy = ear.energy;
  }
}

/**
 * An iPhone with the side switch on silent plays no page sounds unless the
 * page says they are music. The visitor has just asked for music, so say it,
 * and take it back when they stop.
 */
function speaker(playing: boolean) {
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = playing ? "playback" : "auto";
}
