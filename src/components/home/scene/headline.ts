import type { Page } from "./page";
import { clamp } from "./math";
import type { Voice } from "./voice";

type Letter = {
  node: HTMLElement;
  /** Its place in its word, and its middle in the window at the top of the page. */
  x: number;
  middle: number;
  /** The width it is set in, 75 to 100 %. */
  stretch: number;
  word: number;
  /** Seconds after the first word is spoken that this letter is. */
  spoken: number;
  /** Its place in its word, for the ripple. */
  index: number;
  style: string;
};

/** When each word starts, in seconds: Say it with ... your voice. */
const SAID = [0, 0.26, 0.5, 0.92, 1.2];
/** With music, "Say it / with / your / voice." fall on the four beats of a bar. */
const BEAT_OF = [0, 0, 1, 2, 3];
const EVERY = 6.4;

const bump = (x: number) => Math.exp(-x * x);

/**
 * The sentence, spoken. Letters are measured once and stand in fixed places,
 * so changing weight and width moves nothing around them and the sentence can
 * be read at every moment.
 *
 * - `speak`: a wave of weight and width goes through the words in the order
 *   they are read, every few seconds; with music, on the beats.
 * - `knock`: the loud message lands and the letters jump, like things on a table.
 */
export class Headline {
  private readonly words: HTMLElement[];
  private letters: Letter[] = [];

  constructor(private readonly node: HTMLElement) {
    this.words = [...node.querySelectorAll<HTMLElement>("[data-word]")];
  }

  layout() {
    this.release();
    const measured = this.words.map((word) => {
      const style = getComputedStyle(word);
      const box = word.getBoundingClientRect();
      const text = word.textContent ?? "";
      const range = document.createRange();
      const letters = [...text].map((_, i) => {
        range.setStart(word.firstChild!, i);
        range.setEnd(word.firstChild!, i + 1);
        const rect = range.getBoundingClientRect();
        return { x: rect.left - box.left, width: rect.width };
      });
      return { word, text, letters, left: box.left, width: box.width, stretch: Number.parseFloat(style.fontStretch) || 100 };
    });
    // All reading is done; now write.
    this.node.setAttribute("aria-label", measured.map(({ text }) => text).join(" "));
    this.letters = measured.flatMap(({ word, text, letters, left, width, stretch }, w) => {
      word.style.width = `${width}px`;
      word.style.position = "relative";
      word.textContent = "";
      // A space of no width keeps the line where the letters stood.
      word.append("\u200b");
      return letters.map(({ x, width: letterWidth }, i) => {
        const node = document.createElement("span");
        node.setAttribute("aria-hidden", "true");
        node.textContent = text[i];
        node.style.cssText = `position:absolute;left:${x.toFixed(2)}px;top:0;transform-origin:50% 83%`;
        word.append(node);
        return { node, x, middle: left + x + letterWidth / 2, stretch, word: w, index: i, spoken: SAID[w] + i * 0.055, style: "" };
      });
    });
  }

  release() {
    for (const [i, word] of this.words.entries()) {
      if (!this.letters.length) break;
      const own = this.letters.filter((letter) => letter.word === i);
      word.textContent = own.map((letter) => letter.node.textContent).join("");
      word.removeAttribute("style");
    }
    this.letters = [];
    this.node.removeAttribute("aria-label");
  }

  /** `since` is seconds since the loud message landed, `from` where it lies across the window. */
  draw({ time, since, from, page, voice }: { time: number; since: number; from: number; page: Page; voice: Voice }) {
    const talking = time % EVERY;
    // Letters stand in fixed places, close together on a phone: there they grow less.
    const wider = page.narrow || voice.music ? 4 : 8;
    for (const letter of this.letters) {
      let swell = 0;
      let thin = 0;
      if (voice.music) {
        const beatsAgo = (voice.count - BEAT_OF[letter.word] + 4) % 4;
        const ago = voice.since + beatsAgo * voice.gap - letter.index * 0.03;
        swell = ago > 0 ? Math.exp(-ago * 5) * (1 - Math.exp(-ago * 45)) * (0.95 + 0.5 * voice.level) : 0;
        // The others lean back, so the word on the beat stands out.
        thin = 0.7 * clamp((ago - 0.2) / 0.2);
      } else {
        const ago = talking - letter.spoken - 0.2;
        swell = bump(ago / 0.15);
        thin = bump((ago - 0.34) / 0.2);
      }

      let jump = 0;
      if (since > 0 && since < 2.6) {
        const distance = Math.abs(letter.middle - from) / page.width;
        const ago = since - 0.02 - distance * 0.42;
        const left = ago > 0 ? Math.exp(-ago * 2.3) : 0;
        const swing = Math.sin(ago * 11);
        jump = -Math.max(0, Math.sin(ago * 9)) * left * 34 * page.k * (1 - distance * 0.6);
        // The knock is louder than the voice.
        swell = Math.max(swell * (1 - left), left * Math.max(0, -swing));
        thin = Math.max(thin * (1 - left), left * Math.max(0, swing));
      }

      const weight = Math.round((800 - 230 * clamp(thin)) / 10) * 10;
      const stretch = Math.round(clamp(letter.stretch + wider * swell - 6 * thin, 75, 100) * 2) / 2;
      const tall = 1 + (voice.music && !page.narrow ? 0.16 : 0.12) * swell;
      if (voice.music) jump -= Math.min(1, swell) * (page.narrow ? 3 : 9) * page.k;
      const style = `${weight}|${stretch}|${jump.toFixed(1)}|${tall.toFixed(3)}`;
      if (style === letter.style) continue;
      letter.style = style;
      letter.node.style.fontWeight = String(weight);
      letter.node.style.fontStretch = `${stretch}%`;
      letter.node.style.transform = jump || swell > 0.005 ? `translateY(${jump.toFixed(1)}px) scaleY(${tall.toFixed(3)})` : "";
    }
  }
}
