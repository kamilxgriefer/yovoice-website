import type { Track } from "./player-score";

const FOLDER = "/audio/";

/** Give up when nothing at all arrives for this long. */
const STALLED = 20_000;

export interface Loaded {
  track: Track;
  audio: AudioBuffer;
  /** Seconds the browser's decoder put in front of the file. */
  late: number;
}

/** Fetches the map and the track and decodes it. Rejects when any of it fails. */
export async function loadTrack(context: BaseAudioContext, signal: AbortSignal): Promise<Loaded> {
  const stop = new AbortController();
  const abort = () => stop.abort(signal.reason);
  signal.addEventListener("abort", abort);
  if (signal.aborted) abort();
  let timer = 0;
  const alive = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => stop.abort(new Error("the track stopped arriving")), STALLED);
  };
  const get = async (path: string) => {
    alive();
    const response = await fetch(FOLDER + path, { signal: stop.signal });
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return response;
  };
  try {
    const track = (await (await get("homepage.json")).json()) as Track;
    const bytes = await read(await get(track.file), alive);
    clearTimeout(timer);
    const audio = await context.decodeAudioData(bytes);
    signal.throwIfAborted();
    return { track, audio, late: findMark(audio) - track.mark };
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", abort);
  }
}

async function read(response: Response, alive: () => void) {
  const reader = response.body?.getReader();
  if (!reader) return response.arrayBuffer();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    alive();
    parts.push(value);
    size += value.length;
  }
  const whole = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    whole.set(part, at);
    at += part.length;
  }
  return whole.buffer;
}

/**
 * MP3 decoders disagree about the silence in front of the music: some take it
 * out, some leave up to 50 ms. The tool puts one short pulse there; where it
 * comes out is where the file really begins.
 */
export function findMark(audio: AudioBuffer) {
  const samples = audio.getChannelData(0);
  const end = Math.min(samples.length, Math.round(audio.sampleRate * 0.22));
  let best = 0;
  for (let i = 1; i < end; i++) if (samples[i] > samples[best]) best = i;
  return best / audio.sampleRate;
}
