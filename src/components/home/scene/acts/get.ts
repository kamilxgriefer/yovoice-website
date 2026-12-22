import { Hop, type Field, type Finder, type Part, type Words } from "../elements";
import { back, clamp, lerp, seg } from "../math";
import { SPARE, px, type Act, type Cue, type Now, type Page } from "../page";
import { CIRCLE_OF_PEOPLE, STANDS } from "../../places";

/**
 * Your turn. It scrolls in on the magenta of the questions, its words in ink.
 * Once it fills the window, the magenta closes in one circle into the full
 * stop of the headline, and that is the microphone: night, and the words stay
 * behind in white. `e` is measured in screens from the place where the scene
 * fills the window. It scrolls in on its own, or on a touch screen, where the
 * layers are fixed, is moved in; so its parts are placed in their layer, not
 * in the window.
 */
const CLOSES = [0, 0.3] as const;
/** #ff3d9a in linear light: what the phone stands in until then. */
const MAGENTA = [1, 0.045, 0.32] as const;

export class GetAct implements Act {
  private readonly field: Field;
  private readonly words: Words;
  private readonly hop: Hop;
  private readonly stop: HTMLElement;
  private readonly microphone: HTMLElement;
  private readonly waves: HTMLElement[];
  private readonly people: Part[];
  private readonly front: HTMLElement;
  /** The words in ink, inside the closing colour. */
  private inked: HTMLElement | null = null;
  /** The full stop in its layer: centre and size. */
  private dot = { x: 0, y: 0, d: 0 };
  private page!: Page;

  constructor(find: Finder) {
    this.field = find.field("closing");
    this.words = find.words("get");
    // The microphone stands in the same line and stays round, so this one only rises.
    this.hop = new Hop([this.words.node.querySelector("h2")!], 0);
    this.stop = find.one("[data-stop]");
    this.microphone = this.stop.firstElementChild as HTMLElement;
    this.waves = [...this.microphone.querySelectorAll<HTMLElement>("i")];
    this.people = CIRCLE_OF_PEOPLE.map(({ id }) => find.part(`circle-${id}`));
    this.front = this.people[0].node.parentElement!;
  }

  layout(page: Page) {
    this.page = page;
    this.hop.release();
    // The words once more, in ink, on the colour itself: the closing circle leaves the white ones behind.
    const inked = this.words.node.cloneNode(true) as HTMLElement;
    for (const name of ["data-words", "data-off", "style"]) inked.removeAttribute(name);
    inked.querySelector("[data-stop]")?.removeAttribute("data-stop");
    inked.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
    inked.inert = true;
    this.field.node.replaceChildren(inked);
    this.inked = inked;
    const layer = this.words.node.getBoundingClientRect();
    const box = this.stop.getBoundingClientRect();
    this.dot = { x: box.left - layer.left + box.width / 2, y: box.top - layer.top + box.height / 2, d: box.width };
    // Where the page scrolls the scene in, nothing of what a touch screen needed may stay.
    if (!page.fixed) this.comeIn(0);
  }

  release() {
    this.field.release();
    this.field.node.replaceChildren();
    this.inked = null;
    this.front.style.removeProperty("transform");
    this.words.release();
    this.hop.release();
    for (const node of [this.microphone, ...this.waves]) node.removeAttribute("style");
  }

  /** What the scroll does elsewhere. The magenta itself fills the window from the start, under the sheet that leaves it. */
  private comeIn(below: number) {
    const place = below > 0 ? `translate3d(0,${below.toFixed(1)}px,0)` : "";
    this.words.show(1, place);
    for (const node of [this.inked, this.front]) if (node && node.style.transform !== place) node.style.transform = place;
  }

  draw({ e, time, voice, pose, frame }: Now, cue: Cue) {
    const { page, dot, people } = this;
    if (e <= -1 - SPARE) {
      this.field.none();
      if (page.fixed) this.words.show(0);
      for (const person of people) person.hide();
      return;
    }
    const { width, height, narrow, k } = page;
    if (page.fixed) this.comeIn(-e * height);
    const shut = seg(e, ...CLOSES);
    cue("mic", shut >= 1);
    if (shut >= 1) this.field.none();
    else {
      const reach = Math.hypot(Math.max(dot.x, width - dot.x), Math.max(dot.y, height - dot.y));
      this.field.circle(dot.x, dot.y, lerp(reach, dot.d / 2 - 2, shut * (2 - shut)));
    }
    // The room is magenta as long as the circle still reaches the phone.
    frame.flood = 1 - seg(shut, 0.12, 0.5);
    frame.ground = MAGENTA;
    const loud = voice.music ? Math.max(voice.level, voice.beat) : 0;
    this.hop.draw(() => (shut >= 1 ? voice.beat : 0));
    this.microphone.style.transform = `scale(${(1 + 0.02 * Math.sin(time * 2.6) + 0.09 * loud).toFixed(3)})`;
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
        out > 0.01 ? (0.5 + 0.5 * out) * (1 + 0.1 * lit + 0.07 * voice.turn(i)) : 0,
        1,
        angle < 0 ? -5 : 5,
      );
    });
  }
}
