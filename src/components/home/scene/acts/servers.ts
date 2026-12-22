import { Field, type Finder, type Part, type Words } from "../elements";
import type { Point } from "../engine";
import { rgb, type Rgb } from "../light";
import { back, in2, lerp, seg } from "../math";
import { px, py, type Act, type Cue, type Now, type Page } from "../page";
import type { ScreenName } from "../textures";
import { SERVER_FIELDS } from "../../copy";
import { LEFT_BEHIND, ON_SCREEN, PLACES } from "../../places";

/**
 * Drop in live: the colour opens from Mia's ring while the camera draws back
 * from her thread to the Lounge, the four people in it step off the phone, and
 * then the page goes through the five types of Server, a colour each (`l`, in
 * screens from the place where the people stand outside the phone).
 */
const OPENS = [-0.83, -0.42] as const;
export const FIRST_TYPE = 0.72;
/** One type every so many screens, and the share of it the circle takes to open. */
export const TYPE_EVERY = 0.46;
const TYPE_OPENS = 0.2;
const CYAN: Rgb = [0.05, 0.72, 1];
const IDS = Object.keys(SERVER_FIELDS) as (keyof typeof SERVER_FIELDS)[];

/** Colour fields are lit by the room, so the room takes the field's colour in linear light. */
const linearRgb = (hex: string): Rgb => {
  const [r, g, b] = rgb(hex).map((v) => v ** 2.2);
  return [r, g, b];
};

export class ServersAct implements Act {
  private readonly cyan: Field;
  private readonly rim: Field;
  private readonly live: Words;
  private readonly look: Words;
  private readonly types: { id: (typeof IDS)[number]; field: Field; screen: ScreenName; ground: Rgb }[];
  private readonly seats: { part: Part; rings: HTMLElement[] }[];
  private page!: Page;
  private talking = -2;

  constructor(find: Finder) {
    this.cyan = find.field("cyan");
    this.rim = find.field("rim-pale");
    this.live = find.words("live");
    this.look = find.words("look");
    this.types = IDS.map((id) => ({
      id,
      field: new Field(find.one(`[data-type="${id}"]`)),
      screen: `server-${id}` as ScreenName,
      ground: linearRgb(SERVER_FIELDS[id]),
    }));
    this.seats = ["you", "adaLive", "miaLive", "simonLive"].map((name) => {
      const part = find.part(name);
      return { part, rings: [...part.node.querySelectorAll<HTMLElement>("[data-ring]")] };
    });
  }

  layout(page: Page) {
    this.page = page;
  }

  release() {
    for (const field of [this.cyan, this.rim, ...this.types.map((type) => type.field)]) field.release();
    this.live.release();
    this.look.release();
    this.seats.forEach(({ part, rings }, i) => {
      part.node.firstElementChild?.toggleAttribute("data-talking", i === 2);
      for (const ring of rings) ring.removeAttribute("style");
    });
    this.talking = -2;
  }

  draw(now: Now, cue: Cue) {
    const { l, e, frame } = now;
    const over = e > -1;
    this.live.show(l > OPENS[0] && l < FIRST_TYPE + 0.3 && !over ? 1 : 0);
    // On a phone the link takes the place of the sentence's second line, so it comes with the first type.
    const from = now.page.narrow ? FIRST_TYPE : -0.16;
    this.look.show(over ? 0 : seg(l, from, from + 0.1));
    this.open(now, over);
    this.stepIn(now, cue);
    if (l >= -0.42 && !over) frame.flood = 1;
    else if (l > OPENS[0] && !over) frame.flood = seg(seg(l, ...OPENS), 0.3, 0.8);
  }

  /** Which type the scroll has reached, and how far its circle is open. */
  private type(l: number) {
    const at = (l - FIRST_TYPE) / TYPE_EVERY;
    const index = Math.min(IDS.length - 1, Math.floor(at));
    return { index, open: index < 0 ? 0 : seg(l, FIRST_TYPE + index * TYPE_EVERY, FIRST_TYPE + index * TYPE_EVERY + TYPE_OPENS) };
  }

  private open({ l, engine, frame, page }: Now, over: boolean) {
    const { width, height } = page;
    const cyan = seg(l, ...OPENS);
    const { index, open } = this.type(l);
    if (cyan <= 0 || over) {
      for (const field of [this.cyan, this.rim, ...this.types.map((type) => type.field)]) field.none();
      return;
    }
    const reach = (x: number, y: number) => Math.hypot(Math.max(x, width - x), Math.max(y, height - y));

    frame.ground = CYAN;
    if (cyan < 1) {
      // Mia's ring stands still in the drawing while the colour opens from it.
      const mia = page.narrow ? PLACES.miaAnswers.narrow : PLACES.miaAnswers.wide;
      const x = px(page, mia[0]);
      const y = py(page, mia[1]);
      const radius = (0.05 * cyan + 0.95 * cyan ** 1.7) * (reach(x, y) + 140);
      this.cyan.circle(x, y, radius);
      this.rim.circle(x, y, radius + 6 + 34 * (1 - cyan));
      frame.circle = { x, y, r: radius };
      frame.screen = "thread";
      frame.next = "live";
      for (const { field } of this.types) field.none();
      return;
    }

    this.rim.none();
    frame.screen = "live";
    const [x, y] = engine.project(0.5, 0.42);
    this.types.forEach(({ field, screen, ground }, i) => {
      if (i > index) field.none();
      else if (i < index) {
        // Only the one under an opening circle is still needed.
        if (i === index - 1 && open < 1) field.full();
        else field.none();
      } else if (open >= 1) field.full();
      else {
        const radius = (0.1 * open + 0.9 * open ** 1.6) * (reach(x, y) + 40);
        field.circle(x, y, radius);
        frame.circle = { x, y, r: radius };
        frame.next = screen;
      }
      if (i === index - 1 || (i === index && open >= 1)) frame.screen = screen;
      if (i === index) {
        const from = i ? this.types[i - 1].ground : CYAN;
        const share = seg(open, 0.1, 0.7);
        frame.ground = [lerp(from[0], ground[0], share), lerp(from[1], ground[1], share), lerp(from[2], ground[2], share)];
      }
    });
    if (index >= 1 || open >= 1) this.cyan.none();
    else this.cyan.full();
  }

  /** Four people step off the phone, and one of them is talking. */
  private stepIn({ l, time, voice, engine, app, frame }: Now, cue: Cue) {
    const { page, seats } = this;
    const { k, height } = page;
    cue("join", l > -0.32);
    if (l < -0.44 || l > FIRST_TYPE + 0.34) {
      for (const { part } of seats) part.hide();
      return;
    }
    const talking = whoTalks(time);
    if (talking !== this.talking) {
      this.talking = talking;
      seats.forEach(({ part }, i) => part.node.firstElementChild?.toggleAttribute("data-talking", i === talking));
    }
    const away = in2(seg(l, FIRST_TYPE - 0.08, FIRST_TYPE + 0.26));
    seats.forEach(({ part, rings }, i) => {
      const out = back(seg(l, -0.4 + i * 0.045, -0.13 + i * 0.045), 1.3);
      const [hx, hy] = engine.project(...(ON_SCREEN.lounge[i] as unknown as Point));
      const loud = i !== talking ? 0 : voice.music ? Math.max(voice.level, voice.beat) : voice.at(0, 1.2);
      part.set(
        lerp(hx, part.x, out),
        lerp(hy, part.y, out) + Math.sin(time * 0.85 + i * 1.6) * 6 * k * out - away * height * (1 + 0.18 * i),
        out > 0.002 ? lerp(app / part.unit, 1, out) * (1 + 0.05 * loud) : 0,
        1,
        Math.sin(time * 0.5 + i) * 1.6,
      );
      rings.forEach((ring, j) => {
        const wave = i === talking && out > 0.9 ? (time * 0.8 + j * 0.5) % 1 : 1;
        ring.style.opacity = ((1 - wave) * (voice.music ? 0.4 + 0.6 * loud : 0.75)).toFixed(3);
        ring.style.transform = `scale(${(1 + wave * 0.62).toFixed(3)})`;
      });
    });
    // Their places in the Lounge stay empty until the first type has covered it.
    if (l > -0.4 && frame.screen === "live") frame.holes = LEFT_BEHIND.live.map((hole) => ({ ...hole, empty: 1 }));
  }
}

/** Turns in a conversation: Mia, a breath, Ada, a breath, you. */
function whoTalks(time: number): number {
  const at = time % 9.4;
  if (at < 3.4) return 2;
  if (at < 4) return -1;
  if (at < 6.4) return 1;
  if (at < 6.9) return -1;
  return at < 8.8 ? 0 : -1;
}
