/**
 * What the music and the picture say to each other, on every page.
 *
 * A page tells the sound where the visitor is (`setScene`) and what just
 * happened (`moment`). The sound tells the page how loud it is right now, by
 * writing `pulse` once per frame while it plays. Neither imports the other, so
 * every page is complete without sound, and the sound file is only fetched
 * after the visitor asks for it. The one motion switch of the site lives here
 * too, because the deck that holds it sits in the root layout.
 */
export type Scene = "start" | "record" | "chats" | "live" | "rules" | "questions" | "get" | "page";

/** Things on a page that can be heard: a message landing, a send, a join. */
export type Moment = "land" | "open" | "pick" | "send" | "reply" | "join" | "mic";

export interface Pulse {
  /** True only while the visitor is listening. When false a page draws its own speech signal. */
  on: boolean;
  /** 1 on the beat, falling to 0 before the next one. */
  beat: number;
  /** 1 on the first beat of a bar, falling to 0 over that bar. */
  bar: number;
  /** Loudness of the voice-like range, 0 to 1, smoothed for drawing. */
  voice: number;
  /** Loudness of everything, 0 to 1, smoothed for drawing. */
  energy: number;
}

export const pulse: Pulse = { on: false, beat: 0, bar: 0, voice: 0, energy: 0 };

export interface SignalListener {
  scene?: (scene: Scene) => void;
  moment?: (moment: Moment) => void;
  /** The visitor paused or resumed the site's motion. */
  paused?: (paused: boolean) => void;
}

const listeners = new Set<SignalListener>();
let scene: Scene = "page";
let paused = false;

export const signals = {
  get scene() {
    return scene;
  },
  get paused() {
    return paused;
  },
  setScene(next: Scene) {
    if (next === scene) return;
    scene = next;
    for (const listener of listeners) listener.scene?.(next);
  },
  moment(moment: Moment) {
    for (const listener of listeners) listener.moment?.(moment);
  },
  /** Also written on <html data-motion="paused">, so CSS loops can stop with it. */
  setPaused(next: boolean) {
    if (next === paused) return;
    paused = next;
    if (next) document.documentElement.dataset.motion = "paused";
    else delete document.documentElement.dataset.motion;
    for (const listener of listeners) listener.paused?.(next);
  },
  listen(listener: SignalListener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
