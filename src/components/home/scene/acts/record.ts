import { Bars, Hop, Words, seconds, setText, type Field, type Finder, type Part } from "../elements";
import type { Point } from "../engine";
import { back, clamp, in2, inOut, inOut5, lerp, out3, seg, spring } from "../math";
import { px, py, type Act, type Cue, type Now, type Page } from "../page";
import { LEFT_BEHIND, ON_SCREEN, PLACES, WHEEL_RADIUS, WHEEL_SPREAD, WHEEL_STEP } from "../../places";
import { ON_WHEEL } from "../../people";

/**
 * Press. Say it. Send. All times are screens of scroll from the place where
 * the scene stands complete (`r`).
 */
const OPENS = [-0.46, -0.04] as const;
/**
 * The first word is there before any colour, in white on the night, and the
 * opening circle turns it to ink. On a phone it comes down over the device
 * while that is still turning; on a computer it rises into the room the hero's
 * words leave, waits under them and takes their place.
 */
const EARLY = [-0.78, -0.5] as const;
const RISES = { from: [-0.8, -0.5], on: [-0.4, -0.06], enters: 660, waits: 436 } as const;
const SAY = 0.32;
const SEND = 1;
const TURNS = [0.4, 0.92] as const;
const TAP = [1.08, 1.28] as const;
const FLIES = [1.12, 1.36] as const;
const LEAVES = [1.34, 1.6] as const;
/** From the next scene (`c`): the words make room for one message as wide as the page, and the field closes into it. */
export const FILLS = [-0.7, -0.62] as const;
export const CLOSES = [-0.64, -0.32] as const;
/** The phone is below the window: there it changes from the recording to the thread. */
export const AWAY = -0.5;

/** Undoes part of the phone's turn, so a part leaves its glass and then faces the visitor. */
const facing = (pose: { rx: number; ry: number }, share: number) =>
  `rotateY(${((((pose.ry + 540) % 360) - 180) * share).toFixed(2)}deg) rotateX(${(-pose.rx * share).toFixed(2)}deg)`;

export class RecordAct implements Act {
  private readonly hot: Field;
  private readonly rimCool: Field;
  private readonly rimHot: Field;
  private readonly matte: HTMLElement;
  private readonly words: Words;
  private readonly steps: HTMLElement[];
  private readonly hop: Hop;
  private readonly early: Words;
  private readonly hub: Part;
  private readonly rings: HTMLElement[];
  private readonly capsule: Part;
  private readonly bars: Bars;
  private readonly clock: HTMLElement;
  private readonly people: Part[];
  private readonly badge: HTMLElement;
  private readonly bloom: Part;
  private step = -1;
  private closing = false;

  constructor(find: Finder) {
    this.hot = find.field("hot");
    this.rimCool = find.field("rim-cool");
    this.rimHot = find.field("rim-hot");
    this.matte = find.one("[data-matte]");
    this.words = find.words("record");
    this.steps = [...find.root.querySelectorAll<HTMLElement>("[data-step]")];
    this.hop = new Hop(this.steps.map((step) => step.querySelector<HTMLElement>("h3")!));
    this.early = new Words(find.one("[data-early]"));
    this.hub = find.part("hub");
    this.rings = [...this.hub.node.querySelectorAll<HTMLElement>("i")];
    this.capsule = find.part("capsule");
    this.bars = new Bars(this.capsule.node);
    this.clock = find.one('[data-part="capsule"] [data-time]');
    this.people = ON_WHEEL.map((id) => find.part(`wheel-${id}`));
    this.badge = find.one("[data-badge]");
    this.bloom = find.part("bloom");
  }

  layout() {
    const { node } = this.early;
    if (!node.firstChild) {
      const copy = this.words.node.cloneNode(true) as HTMLElement;
      copy.querySelector("h2")?.remove();
      copy.querySelectorAll("[data-step]").forEach((step, i) => {
        if (i) step.remove();
        else for (const name of ["data-now", "data-said"]) step.toggleAttribute(name, true);
      });
      for (const name of ["data-words", "style"]) copy.removeAttribute(name);
      node.replaceChildren(copy);
    }
    // Everyone on the wheel is laid out at the size of its ends.
    const [, one] = this.people;
    for (const person of this.people) person.unit = one.unit;
  }

  release() {
    for (const field of [this.hot, this.rimCool, this.rimHot]) field.release();
    this.words.release();
    this.hop.release();
    this.early.release();
    this.early.node.replaceChildren();
    this.matte.removeAttribute("style");
    for (const step of this.steps) for (const name of ["data-now", "data-said"]) step.removeAttribute(name);
    this.badge.removeAttribute("style");
    this.step = -1;
  }

  draw(now: Now, cue: Cue) {
    const { r, c, s, engine, frame, page } = now;
    const on = r > -0.52 && c < 0.02;
    const open = seg(r, ...OPENS);
    const shut = seg(c, ...CLOSES);
    const step = r < SAY ? 0 : r < SEND ? 1 : 2;
    cue("open", open > 0.02);
    cue("pick", r > TAP[0] + 0.04);
    cue("send", r > FLIES[1]);

    this.hop.draw((i) => (on && i === step ? now.voice.beat : 0));
    frame.press = Math.sin(Math.PI * seg(r, -0.52, -0.34));
    this.field(now, open, shut, on);
    const words = on ? 1 - seg(c, FILLS[0] - 0.05, FILLS[0] + 0.02) : 0;
    if (page.narrow) {
      const comes = out3(seg(r, ...EARLY));
      this.words.show(words);
      this.early.show(open < 1 ? comes * 1.4 : 0, comes < 1 ? `translate3d(0,${((comes - 1) * 74 * page.k).toFixed(1)}px,0) scaleY(${lerp(0.4, 1, comes).toFixed(3)})` : "");
    } else {
      // White and ink are one word: they rise together.
      const low = lerp(lerp(RISES.enters, RISES.waits, out3(seg(r, ...RISES.from))), 0, inOut(seg(r, ...RISES.on)));
      const rise = low > 0.05 ? `translate3d(0,${(low * page.k).toFixed(1)}px,0)` : "";
      this.words.show(words, rise);
      this.early.show(open < 1 ? seg(r, RISES.from[0], RISES.from[0] + 0.12) : 0, rise);
    }

    if (step !== this.step) {
      this.step = step;
      this.steps.forEach((node, i) => {
        node.toggleAttribute("data-now", i === step);
        node.toggleAttribute("data-said", i <= step);
      });
    }

    if (r > -0.26 && r < LEAVES[1] + 0.02) {
      frame.holes = LEFT_BEHIND.record.map((hole) => ({ ...hole, empty: 1 }));
      frame.holesInNext = true;
      this.parts(now, engine.project(...(ON_SCREEN.record as Point)));
    } else {
      for (const part of [this.hub, this.capsule, this.bloom, ...this.people]) part.hide();
    }
    if (open > 0 && c < 0 && s < page.at.chats) frame.flood = Math.max(frame.flood, seg(open, 0.25, 0.8) * (1 - seg(shut, 0.15, 0.7)));
  }

  /** One circle opens the page and the phone's screen from the Record button. */
  private field({ page, engine, frame, c }: Now, open: number, shut: number, on: boolean) {
    const { width, height, visible } = page;
    if (!on || open <= 0 || shut >= 1) {
      for (const field of [this.hot, this.rimCool, this.rimHot]) field.none();
      return;
    }
    const [x, y] = engine.project(...(ON_SCREEN.record as Point));
    if (shut <= 0) {
      const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
      if (this.closing) {
        this.closing = false;
        this.hot.node.style.background = "";
        this.matte.style.opacity = "";
      }
      if (open >= 1) {
        this.hot.full();
        this.rimCool.none();
        this.rimHot.none();
        frame.screen = "record";
        return;
      }
      const radius = (0.08 * open + 0.92 * open ** 1.45) * (reach + 130);
      this.hot.circle(x, y, radius);
      // The strip of light again: white against the field, cyan outside.
      this.rimHot.circle(x, y, radius + 5 + 12 * (1 - open));
      this.rimCool.circle(x, y, radius + 12 + 44 * (1 - open));
      frame.circle = { x, y, r: radius };
      frame.next = "record";
      this.matte.style.setProperty("--lit", `${((x / width) * 100).toFixed(1)}%`);
      return;
    }

    // The field closes into the message.
    this.closing = true;
    this.rimCool.none();
    this.rimHot.none();
    frame.screen = c > AWAY ? "thread" : "record";
    const q = inOut5(shut);
    const message = floating(page);
    const w = 227 * message.unit;
    const h = 60 * message.unit;
    const left = lerp(0, message.x - w / 2, q);
    const top = lerp(0, message.y - h / 2, q);
    const right = lerp(width, message.x + w / 2, q);
    const bottom = lerp(visible, message.y + h / 2, q);
    const round = lerp(0, 20 * message.unit, clamp(q * 1.6));
    const corner = lerp(0, 6 * message.unit, clamp(q * 1.6));
    this.hot.inset(top, width - right, height - bottom, left, `${round}px ${round}px ${corner}px ${round}px`);
    this.hot.node.style.background = `linear-gradient(${lerp(100, 96, q)}deg,#ff3d9a,#ff6a72 50%,#ff9a3d) ${left}px ${top}px/${right - left}px ${bottom - top}px no-repeat`;
    this.matte.style.opacity = (1 - q).toFixed(3);
  }

  private parts(now: Now, [x, y]: Point) {
    const { page, r, time, voice, pose, app, engine } = now;
    const { k, width, height } = page;
    const { hub, capsule, people, bloom } = this;
    const loud = voice.at(0, 1.05);
    const leave = seg(r, ...LEAVES);

    // The button comes off the glass first, still pressed.
    const off = back(seg(r, -0.24, 0), 1.5);
    hub.set(x, y + in2(seg(leave, 0.1, 0.9)) * height * 0.9, lerp(app / hub.unit, 1, off) * (1 + 0.055 * (voice.music ? voice.beat : loud) * off));
    hub.node.style.setProperty("--turn", `${((time * 70) % 360).toFixed(1)}deg`);
    this.rings.forEach((ring, i) => {
      ring.style.transform = `scale(${(1 + (voice.music ? 0.4 * loud + 0.8 * voice.beat : loud) * (0.1 + 0.12 * i)).toFixed(3)})`;
    });

    const radius = WHEEL_RADIUS * hub.unit;
    const mia: Point = [x, y - radius];

    // The recording itself, until it flies to Mia.
    const lift = back(seg(r, -0.17, 0.03), 1.2);
    const fly = inOut(seg(r, ...FLIES));
    if (r > -0.17 && fly < 1) {
      const [hx, hy] = engine.project(...(ON_SCREEN.capsule as Point));
      const cx = lerp(hx, capsule.x, lift);
      const cy = lerp(hy, capsule.y, lift);
      capsule.set(
        lerp(cx, mia[0], fly),
        lerp(cy, mia[1], fly) - Math.sin(Math.PI * fly) * 60 * k + Math.sin(time * 1.1) * 3 * k * lift,
        lerp(app / capsule.unit, 1, lift) * lerp(1, 0.1, fly),
        1 - seg(fly, 0.82, 1),
        capsule.turn * lift - 14 * fly,
        facing(pose, lerp(1, 0.35, lift)),
      );
    } else capsule.hide();
    setText(this.clock, seconds(lerp(6, 14, seg(r, 0.06, SEND))));
    this.bars.stretch((i) => 0.55 + 1.15 * voice.at((this.people.length + 22 - i) * (voice.music ? 0.03 : 0.11), 1.3) * (0.4 + 0.6 * lift));

    // The people: the wheel turns until Mia stands on top, and a tap sends it to her.
    // They leave from where the wheel stood, not with the phone that goes down.
    const hubY = lerp(y, py(page, (page.narrow ? PLACES.hub.narrow : PLACES.hub.wide)[1]), seg(leave, 0, 0.25));
    const turned = inOut(seg(r, ...TURNS)) * 2 * WHEEL_STEP;
    const span = 6 * WHEEL_STEP;
    people.forEach((person, i) => {
      const place = ((-2 * WHEEL_STEP + i * WHEEL_STEP + turned + span / 2 + span) % span) - span / 2;
      const slot = clamp(Math.round(place / WHEEL_STEP + 2), 0, 4);
      const top = 1 - clamp(Math.abs(place) / WHEEL_STEP);
      // The sixth comes in from the side as the wheel starts to turn.
      const out = i === 5 && turned < 1 ? 0 : back(seg(r, -0.22 + Math.abs(slot - 2) * 0.02, Math.abs(slot - 2) * 0.02), 1.35);
      const edge = 1 - seg(Math.abs(place), 57, 70);
      const angle = place * lerp(1, WHEEL_SPREAD, out);
      const isMia = i === 0 && turned > 2 * WHEEL_STEP - 1;
      const away = out3(seg(leave, 0.04 * slot, 0.7 + 0.06 * slot));
      const reach = lerp(WHEEL_RADIUS * app, radius, out);
      const rad = (angle * Math.PI) / 180;
      const sway = isMia ? 0.1 : Math.sign(angle || 1) * (0.55 + 0.3 * Math.abs(Math.sin(rad)));
      let scale = lerp(app / person.unit, 1, out) * (1 + 0.13 * top + 0.07 * voice.turn(slot) * out) * (0.6 + 0.4 * edge);
      if (isMia) scale *= 1 + 0.3 * back(seg(r, TAP[0], TAP[0] + 0.1), 2.4) * (1 - 0.35 * seg(r, FLIES[1], FLIES[1] + 0.16));
      person.set(
        x + Math.sin(rad) * reach + sway * away * width,
        hubY - Math.cos(rad) * reach + Math.sin(time * 1.2 + i * 1.7) * 4 * k * out - (isMia ? 1 : 0.35 + 0.35 * Math.cos(rad)) * height * away,
        scale,
        leave >= 1 ? 0 : edge * clamp(out * 4),
        away * angle * 0.6,
        facing(pose, lerp(1, 0.3, out)),
      );
      person.node.style.zIndex = isMia ? "3" : top > 0.5 ? "2" : "1";
    });
    this.badge.style.transform = `scale(${spring((r - (FLIES[1] - 0.06)) * 5, 11, 0.45).toFixed(3)})`;
    const tap = seg(r, ...TAP);
    bloom.set(mia[0], mia[1], tap > 0 && tap < 1 ? lerp(0.15, 1.5, out3(tap)) : 0, (1 - tap) * 0.95);
    bloom.node.style.zIndex = "2";
  }
}

/** Where the message hangs for a moment before it docks in the thread. */
export function floating(page: Page) {
  return page.narrow
    ? { x: px(page, 0), y: py(page, 520), unit: 1.52 * page.k }
    : { x: px(page, 294), y: py(page, 470), unit: 3.05 * page.k };
}
/** The message's own place in the thread, and how much larger it hangs before that. */
export const hanging = (page: Page) => floating(page).unit / ((page.narrow ? PLACES.sent.narrow : PLACES.sent.wide)[2] * page.k);
