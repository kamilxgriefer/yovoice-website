/**
 * The page's one AudioContext. Safari on iPhone only lets sound start inside
 * the tap itself, not after the player's code has arrived over the network, so
 * the button may call `primeAudio` first thing in its click handler. This file
 * is small enough to be in the page before that click.
 */
const RATE = 48000;

let context: AudioContext | null = null;

/** The context, made on the first call. The track's own rate keeps its loops on whole samples. */
export function audioContext(): AudioContext {
  if (context && context.state !== "closed") return context;
  try {
    context = new AudioContext({ sampleRate: RATE, latencyHint: "balanced" });
  } catch {
    context = new AudioContext();
  }
  return context;
}

/** Call inside a click or key press: opens the way for sound that starts a little later. */
export function primeAudio() {
  try {
    void audioContext().resume().catch(() => {});
  } catch {
    // No Web Audio here; the player says so when it is asked to play.
  }
}

/**
 * An iPhone with the side switch on silent plays no page sounds unless the
 * page says they are music. The visitor has just asked for music, so say it,
 * and take it back when they stop.
 */
export function claimSpeaker(playing: boolean) {
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = playing ? "playback" : "auto";
}

export function closeAudio() {
  const old = context;
  context = null;
  if (old && old.state !== "closed") void old.close().catch(() => {});
}
