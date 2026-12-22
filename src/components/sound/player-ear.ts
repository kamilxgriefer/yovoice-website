import type { Song } from "./player-score";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Up at once, down softly. */
function glide(from: number, to: number, seconds: number) {
  return from + (to - from) * (1 - Math.exp(-seconds / (to > from ? 0.025 : 0.11)));
}

/** Listens to the song on its way to the speakers and says how loud it is. */
export class Ear {
  /** Loudness of the voice's range and of everything, 0 to 1, for drawing. */
  voice = 0;
  energy = 0;

  private readonly wait: DelayNode;
  private readonly analyser: AnalyserNode;
  private readonly bins: Float32Array<ArrayBuffer>;
  private readonly start: AnalyserNode;
  private high = -40;
  private low = -52;
  private last = 0;

  constructor(
    private readonly context: AudioContext,
    source: AudioNode,
  ) {
    this.wait = context.createDelay(1);
    this.analyser = context.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0;
    this.bins = new Float32Array(this.analyser.frequencyBinCount);
    source.connect(this.wait).connect(this.analyser);
    this.start = context.createAnalyser();
    this.start.fftSize = 32768;
    source.connect(this.start);
  }

  /** `late` is how long the speakers are behind; `time` is now, in seconds. */
  listen(late: number, time: number) {
    if (Math.abs(this.wait.delayTime.value - late) > 0.01) this.wait.delayTime.value = Math.min(1, late);
    const passed = Math.min(0.1, Math.max(0.001, time - this.last));
    this.last = time;
    this.analyser.getFloatFrequencyData(this.bins);
    const width = this.context.sampleRate / this.analyser.fftSize;
    let voice = 1e-9;
    let all = 1e-9;
    for (let i = 1; i < this.bins.length; i++) {
      const power = 10 ** (Math.max(-120, this.bins[i]) / 10);
      all += power;
      if (i * width >= 300 && i * width <= 3400) voice += power;
    }
    const loud = 10 * Math.log10(voice);
    // Between the quietest and the loudest of the last seconds, so the letters
    // move as much in a calm verse as in the chorus.
    this.high = Math.max(loud, this.high - 1.5 * passed);
    this.low = Math.min(loud, this.low + 3 * passed);
    const span = Math.max(9, this.high - this.low);
    this.voice = glide(this.voice, clamp((loud - this.high + span) / span), passed);
    this.energy = glide(this.energy, clamp((10 * Math.log10(all) + 37) / 11), passed);
  }

  /**
   * When the song's first sound came through, on the context's clock, as long
   * as it is less than about 0.7 seconds ago. Browsers disagree by up to 50 ms
   * about where an MP3 begins and about what `currentTime` means behind Web
   * Audio; the song itself is the one mark that is right everywhere.
   */
  firstSound({ sound }: Song) {
    const samples = new Float32Array(this.start.fftSize);
    this.start.getFloatTimeDomainData(samples);
    const at = samples.findIndex((sample) => Math.abs(sample) > sound.level);
    return at > 0 ? this.context.currentTime - (samples.length - at) / this.context.sampleRate : null;
  }
}
