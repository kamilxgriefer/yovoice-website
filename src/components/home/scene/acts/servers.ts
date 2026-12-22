import { Field, Hop, type Finder, type Part, type Words } from "../elements";
import type { Point } from "../engine";
import { rgb, type Rgb } from "../light";
import { back, in2, lerp, seg } from "../math";
import { SPARE, px, py, type Act, type Cue, type Now, type Page } from "../page";
import { SERVER_FIELDS } from "../../copy";
import { LEFT_BEHIND, ON_SCREEN, PLACES } from "../../places";

/**
 * Drop in live: the colour opens from Mia's ring while the camera draws back
 * from her thread to the Lounge, the four people in it step off the phone, and
 * then the page goes through the five types of Server (`l`, in screens from
 * the place where the people stand outside the phone). Each type has a colour,
 * a side for the phone and one large part of its room that steps out beside it.
 */
const OPENS = [-0.83, -0.42] as const;
export const FIRST_TYPE = 0.72;
/** One type every so many screens, and the share of it the circle takes to open. */
export const TYPE_EVERY = 0.5;
const TYPE_OPENS = 0.2;
/** From the start of a type: its part steps out, what belongs to it arrives, and it drops away under the next colour. */
const STEPS_OUT = [0.1, 0.3] as const;
const JOINS = [0.2, 0.35] as const;
const DROPS = [TYPE_EVERY - 0.03, TYPE_EVERY + 0.17] as const;
const CYAN: Rgb = [0.05, 0.72, 1];
export const TYPES = Object.keys(SERVER_FIELDS) as (keyof typeof SERVER_FIELDS)[];
/** Which type stands at `l`; below zero is the Lounge. */
export const typeAt = (l: number) => Math.min(TYPES.length - 1, Math.floor((l - FIRST_TYPE) / TYPE_EVERY));

/** A type's part and what in it moves by itself. */
type TypePart = {
  part: Part;
  /** Its place in the still page, where it goes back to. */
  home: HTMLElement;
  pops: HTMLElement[];
  waves: (HTMLElement | SVGElement)[];
  line: SVGPathElement | null;
};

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
  private readonly hop: Hop;
  private readonly types: { field: Field; screen: (typeof TYPES)[number]; ground: Rgb; room: TypePart }[];
  private readonly front: HTMLElement;
  private readonly seats: { part: Part; rings: HTMLElement[] }[];
  private page!: Page;
  private talking = -2;

  constructor(find: Finder) {
    this.cyan = find.field("cyan");
    this.rim = find.field("rim-pale");
    this.live = find.words("live");
    this.look = find.words("look");
    this.types = TYPES.map((id) => {
      const part = find.part(id);
      return {
        field: new Field(find.one(`[data-type="${id}"]`)),
        screen: id,
        ground: linearRgb(SERVER_FIELDS[id]),
        room: {
          part,
          home: part.node.parentElement!,
          pops: [...part.node.querySelectorAll<HTMLElement>("[data-pop]")],
          waves: [...part.node.querySelectorAll<HTMLElement | SVGElement>("[data-wave]")],
          line: part.node.querySelector<SVGPathElement>("[data-drawn]"),
        },
      };
    });
    this.front = find.one('[data-part="you"]').parentElement!;
    this.hop = new Hop([this.live.node, ...this.types.map(({ field }) => field.node)].map((node) => node.querySelector<HTMLElement>("h2, h3")!));
    this.seats = ["you", "adaLive", "miaLive", "simonLive"].map((name) => {
      const part = find.part(name);
      return { part, rings: [...part.node.querySelectorAll<HTMLElement>("[data-ring]")] };
    });
  }

  layout(page: Page) {
    this.page = page;
    // In the still page a part stands inside its colour; here it stands in front of the phone.
    for (const { room } of this.types) if (room.part.node.parentElement !== this.front) this.front.append(room.part.node);
  }

  release() {
    for (const field of [this.cyan, this.rim, ...this.types.map((type) => type.field)]) field.release();
    this.live.release();
    this.look.release();
    this.hop.release();
    this.seats.forEach(({ part, rings }, i) => {
      part.node.firstElementChild?.toggleAttribute("data-talking", i === 2);
      for (const ring of rings) ring.removeAttribute("style");
    });
    this.talking = -2;
    for (const { room } of this.types) {
      room.home.append(room.part.node);
      for (const node of [...room.pops, ...room.waves, room.line]) node?.removeAttribute("style");
    }
  }

  draw(now: Now, cue: Cue) {
    const { l, e, frame } = now;
    const over = e > -1 - SPARE;
    this.live.show(l > OPENS[0] && l < FIRST_TYPE + 0.3 && !over ? 1 : 0);
    // On a phone the link takes the place of the sentence's second line, so it comes with the first type.
    const from = now.page.narrow ? FIRST_TYPE : -0.16;
    this.look.show(over ? 0 : seg(l, from, from + 0.1));
    const { index } = this.type(l);
    this.hop.draw((i) => (!over && l > OPENS[0] && i === index + 1 ? now.voice.beat : 0));
    this.open(now, over);
    this.stepIn(now, cue);
    this.types.forEach(({ room, screen }, i) => this.show(now, room, screen, over ? -1 : l - FIRST_TYPE - i * TYPE_EVERY));
    if (l >= -0.42 && !over) frame.flood = 1;
    else if (l > OPENS[0] && !over) frame.flood = seg(seg(l, ...OPENS), 0.3, 0.8);
  }

  /** Which type the scroll has reached, and how far its circle is open. */
  private type(l: number) {
    const index = typeAt(l);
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
        out > 0.002 ? lerp(app / part.unit, 1, out) * (1 + 0.05 * loud + 0.06 * voice.turn(i) * out) : 0,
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

  /** One type's part, `t` screens after its colour began to open. */
  private show({ time, voice, engine, app, frame }: Now, { part, pops, waves, line }: TypePart, screen: (typeof TYPES)[number], t: number) {
    const last = screen === TYPES[TYPES.length - 1];
    if (t < STEPS_OUT[0] || (t > DROPS[1] && !last)) return part.hide();
    const { k, height } = this.page;
    const out = back(seg(t, ...STEPS_OUT), 1.25);
    const drop = last ? 0 : in2(seg(t, ...DROPS));
    const [x, y] = engine.project(...(ON_SCREEN[screen] as unknown as Point));
    const side = Math.sign(part.turn);
    part.set(
      lerp(x, part.x, out),
      lerp(y, part.y, out) + Math.sin(time * 0.8 + side) * 4 * k * out + drop * height * 0.75,
      lerp(app / part.unit, 1, out) * (1 + 0.018 * voice.beat),
      1,
      part.turn * out + Math.sin(time * 0.6) * 0.5 + drop * side * 16,
    );
    pops.forEach((node, i) => {
      const step = (JOINS[1] - JOINS[0]) / Math.max(1, pops.length);
      const at = back(seg(t, JOINS[0] + i * step * 0.8, JOINS[0] + i * step * 0.8 + 0.1), 2.2);
      node.style.transform = `translateY(${((1 - at) * 60 + (voice.music ? 0 : Math.sin(time * 1.3 + i * 1.1) * 1.6)).toFixed(1)}%) scale(${(Math.max(0, at) * (1 + 0.08 * voice.turn(i))).toFixed(3)})`;
    });
    // The stage and the studio send: circles go out, faster and brighter with the voice.
    const loud = voice.music ? Math.max(voice.level, voice.beat) : voice.at(0, 1.1);
    waves.forEach((wave, i) => {
      if (wave.tagName === "path") wave.style.opacity = (i ? 0.35 + 0.65 * Math.max(0, voice.at(i * 0.16, 1.1)) : 1).toFixed(2);
      else {
        const far = ripple(time, i, waves.length);
        wave.style.opacity = ((1 - far) * (0.3 + 0.5 * loud)).toFixed(2);
        wave.style.transform = `scale(${(1 + far * (0.42 + 0.16 * loud)).toFixed(3)})`;
      }
    });
    if (line) {
      const drawn = seg(t, JOINS[0] - 0.04, JOINS[1] + 0.02);
      line.style.strokeDashoffset = (1 - drawn).toFixed(3);
      // Its round end would stand there as a dot before the line begins.
      line.style.strokeOpacity = drawn > 0.002 ? "1" : "0";
    }
    // Its place on the phone is empty while it stands outside.
    if (t < DROPS[0] && frame.screen === screen) frame.holes = LEFT_BEHIND[screen].map((hole) => ({ ...hole, empty: 1 }));
  }
}

/** How far each circle of a wave has gone out, 0 to 1. */
const ripple = (time: number, i: number, of: number) => (time * 0.55 + i / of) % 1;

/** Turns in a conversation: Mia, a breath, Ada, a breath, you. */
function whoTalks(time: number): number {
  const at = time % 9.4;
  if (at < 3.4) return 2;
  if (at < 4) return -1;
  if (at < 6.4) return 1;
  if (at < 6.9) return -1;
  return at < 8.8 ? 0 : -1;
}
