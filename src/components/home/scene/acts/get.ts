import type { Field, Finder, Part, Words } from "../elements";
import { back, clamp, lerp, seg } from "../math";
import { px, type Act, type Cue, type Now, type Page } from "../page";
import { CIRCLE_OF_PEOPLE, STANDS } from "../../places";

/**
 * Your turn. The magenta of the questions closes into the full stop of the
 * headline, and that is the microphone. `e` is measured in screens from the
 * place where the scene fills the window; it scrolls in on its own, so its
 * parts are placed in their layer, not in the window.
 */
const CLOSES = [-0.86, -0.16] as const;

export class GetAct implements Act {
  private readonly field: Field;
  private readonly words: Words;
  private readonly stop: HTMLElement;
  private readonly microphone: HTMLElement;
  private readonly waves: HTMLElement[];
  private readonly people: Part[];
  /** The full stop in its layer: centre and size. */
  private dot = { x: 0, y: 0, d: 0 };
  private page!: Page;

  constructor(find: Finder) {
    this.field = find.field("closing");
    this.words = find.words("get");
    this.stop = find.one("[data-stop]");
    this.microphone = this.stop.firstElementChild as HTMLElement;
    this.waves = [...this.microphone.querySelectorAll<HTMLElement>("i")];
    this.people = CIRCLE_OF_PEOPLE.map(({ id }) => find.part(`circle-${id}`));
  }

  layout(page: Page) {
    this.page = page;
    const layer = this.words.node.getBoundingClientRect();
    const box = this.stop.getBoundingClientRect();
    this.dot = { x: box.left - layer.left + box.width / 2, y: box.top - layer.top + box.height / 2, d: box.width };
  }

  release() {
    this.field.release();
    this.words.release();
    for (const node of [this.microphone, ...this.waves]) node.removeAttribute("style");
  }

  draw({ e, time, voice, pose }: Now, cue: Cue) {
    const { page, dot, people } = this;
    if (e < -1.02) {
      this.field.none();
      for (const person of people) person.hide();
      return;
    }
    const { width, height, narrow, k } = page;
    const shut = seg(e, ...CLOSES);
    cue("mic", shut >= 1);
    if (shut >= 1) this.field.none();
    else {
      const reach = Math.hypot(Math.max(dot.x, width - dot.x), Math.max(dot.y, height - dot.y));
      this.field.circle(dot.x, dot.y, lerp(reach, dot.d / 2 - 2, shut * (2 - shut)));
    }
    const loud = voice.music ? Math.max(voice.level, voice.beat) : 0;
    this.microphone.style.opacity = shut >= 0.98 ? "" : "0";
    this.microphone.style.transform = `scale(${(1 + 0.02 * Math.sin(time * 2.6) + 0.05 * loud).toFixed(3)})`;
    this.waves.forEach((wave, i) => {
      const at = (time / 2.4 + i / 3) % 1;
      wave.style.opacity = ((1 - at) * (0.7 + 0.3 * loud)).toFixed(3);
      wave.style.transform = `scale(${(1 + at * (0.62 + 0.3 * loud)).toFixed(3)})`;
    });

    // The people around the phone lean out from behind it.
    const stand = narrow ? STANDS.get.narrow : STANDS.get.wide;
    const [fromX, fromY] = [px(page, stand.x), page.o + stand.y * k];
    people.forEach((person, i) => {
      const { angle } = CIRCLE_OF_PEOPLE[i];
      const out = back(seg(e, -0.3 + (i % 3) * 0.05, 0 + (i % 3) * 0.03), 1.35);
      const lit = Math.max(0, voice.at(i * 0.4, 0.9) - 0.3);
      const sway = Math.sin(time * 0.42 + i) * 7 * k;
      person.set(
        lerp(fromX, person.x, out) + (narrow ? 0 : sway),
        lerp(fromY, person.y, out) + (narrow ? Math.sin(time * 0.8 + i) * 4 : Math.cos(time * 0.42 + i) * 5 * k) + (pose.y - fromY) * 0.35 * clamp(out),
        out > 0.01 ? (0.5 + 0.5 * out) * (1 + 0.1 * lit) : 0,
        1,
        angle < 0 ? -5 : 5,
      );
    });
  }
}
