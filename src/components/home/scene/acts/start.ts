import { Bars, type Finder, type Part, seconds, setText } from "../elements";
import { Headline } from "../headline";
import { clamp, in2, inOut, lerp, seg, spring } from "../math";
import { px, py, type Act, type Cue, type Now } from "../page";
import { PLACES, STANDS } from "../../places";

/** Seconds of the small chat: two short messages, a hesitation, and then it just says it. */
const CHAT = { sayOne: 0.1, sayTwo: 0.55, typing: 1, lands: 2.2 };
/** On a computer the still page has already sent both messages and is hesitating when the scene starts. */
const HEAD_START = { began: 1.4, lands: 3.1 };

/**
 * Say it with your voice. The sentence, the phone standing in it, and a small
 * chat that ends in one huge voice message. It lands: the letters jump, the
 * phone takes the hit, friends lean out from behind it to listen.
 */
export class StartAct implements Act {
  private readonly headline: Headline;
  private readonly rows: { one: HTMLElement; left: HTMLElement; right: HTMLElement };
  private readonly intro: HTMLElement;
  private readonly words;
  private readonly sayOne: Part;
  private readonly sayTwo: Part;
  private readonly typing: Part;
  private readonly loud: Part;
  private readonly stamp: Part;
  private readonly mia: Part;
  private readonly friends: Part[];
  private readonly dots: HTMLElement[];
  private readonly bars: Bars;
  private readonly clock: HTMLElement;

  /** Scene time at which the chat began. */
  private began: number | null = null;
  private played = false;
  private since = -1;

  constructor(find: Finder) {
    this.headline = new Headline(find.one("[data-headline]"));
    const [one, two] = [...find.one("[data-headline]").children] as HTMLElement[];
    this.rows = { one, left: two.firstElementChild as HTMLElement, right: two.lastElementChild as HTMLElement };
    this.intro = find.one("[data-intro]");
    this.words = find.words("start");
    this.sayOne = find.part("sayOne");
    this.sayTwo = find.part("sayTwo");
    this.typing = find.part("typing");
    this.loud = find.part("loud");
    this.stamp = find.part("loudStamp");
    this.mia = find.part("loudMia");
    this.friends = ["marcus", "ada", "simon"].map((name) => find.part(name));
    this.dots = [...this.typing.node.querySelectorAll<HTMLElement>("b")];
    this.bars = new Bars(this.loud.node);
    this.clock = find.one('[data-part="loud"] [data-time]');
  }

  /** Seconds since the loud message landed; below zero before that. */
  get loudSince() {
    return this.since;
  }

  /** The still page had already played it to the end: go on from there. */
  adopt() {
    this.played = true;
  }

  layout() {
    this.headline.layout();
  }

  release() {
    this.headline.release();
    for (const node of [this.rows.one, this.rows.left, this.rows.right, this.intro]) node.removeAttribute("style");
    this.words.release();
  }

  /** The hit, before the phone is placed: everything else follows from where it stands. */
  bend({ page, pose, time }: Now) {
    if (this.began === null) this.began = this.played ? -100 : time - (page.narrow ? 0 : HEAD_START.began);
    this.since = time - this.began - (page.narrow ? CHAT.lands : HEAD_START.lands);
    if (this.since > 0) {
      const hit = Math.exp(-this.since * 3.6) * Math.sin(this.since * 13);
      pose.x -= hit * 30 * page.k;
      pose.ry -= hit * 15;
      pose.rz -= hit * 3.4;
    }
  }

  draw(now: Now, cue: Cue) {
    const { page, s, r, time, voice, frame } = now;
    const { narrow, fixed, height } = page;
    const gone = s > page.at.record + 0.02;
    cue("land", this.since > 0 && !gone);

    // The words make way: the first line and "your" to the left, "voice." to the right.
    const leave = in2(seg(s, 0.06, narrow ? 0.84 : 0.76));
    this.words.show(gone ? 0 : 1, narrow && !fixed ? `translate3d(0,${(-s * height).toFixed(1)}px,0)` : "");
    if (!gone) {
      if (!narrow) {
        this.rows.one.style.transform = leave ? `translate3d(${(-leave * page.width * 1.05).toFixed(1)}px,0,0)` : "";
        this.rows.left.style.transform = leave ? `translate3d(${(-leave * page.width * 0.5).toFixed(1)}px,0,0)` : "";
        this.rows.right.style.transform = leave ? `translate3d(${(leave * page.width * 0.6).toFixed(1)}px,0,0)` : "";
        this.intro.style.opacity = leave ? (1 - seg(s, 0.05, 0.3)).toFixed(2) : "";
        this.intro.style.transform = leave ? `translate3d(${(-leave * page.width * 0.5).toFixed(1)}px,0,0)` : "";
      }
      if (s < 0.6) {
        const loudX = px(page, (narrow ? PLACES.loud.narrow : PLACES.loud.wide)[0]);
        this.headline.draw({ time, since: this.since, from: loudX, page, voice });
      }
    }

    this.chat(now, r);
    const glow = this.since > 0 ? (0.35 + 0.65 * Math.exp(-this.since * 0.7)) * (1 - seg(s, 0, 0.6)) : 0;
    if (!gone) frame.heat = glow * 0.8;
  }

  private chat(now: Now, r: number) {
    const { page, s, time, voice, pose } = now;
    const { narrow, k, height, width } = page;
    const { sayOne, sayTwo, typing, loud, stamp, mia, friends, since } = this;
    const a = this.began === null ? -1 : time - this.began;
    // It leaves to the right on a computer and falls on a phone.
    const out = narrow ? in2(seg(r, -0.88, -0.6)) : in2(seg(s, 0.05, 0.5));
    const parts = [sayOne, sayTwo, typing, loud, stamp, mia, ...friends];
    if (a < 0 || out >= 1) {
      for (const part of parts) part.hide();
      return;
    }
    const dx = narrow ? 0 : out * width * 0.62;
    const dy = narrow ? out * height * 0.62 : -out * height * 0.1;

    // The loud one pushes the other two up as it lands.
    const kick = since > 0 ? spring(since, 9, 0.42) : 0;
    const say = (part: Part, from: number, lean: number) => {
      const q = spring(a - from, 15, 0.55);
      part.set(part.x + dx, part.y + dy - kick * (narrow ? 5 : 8) * k + (1 - clamp(q)) * 16 * k, q, 1, kick * lean);
    };
    say(sayOne, CHAT.sayOne, 1.6);
    say(sayTwo, CHAT.sayTwo, -2.2);

    const waiting = a > CHAT.typing && since < 0;
    // It takes a breath just before.
    const hold = since > -0.3;
    typing.set(typing.x + dx, typing.y + dy, waiting ? spring(a - CHAT.typing, 17, 0.6) * (1 - 0.12 * seg(since, -0.3, 0)) : 0);
    if (waiting) {
      this.dots.forEach((dot, i) => {
        dot.style.transform = hold ? "" : `translateY(${(-Math.max(0, Math.sin(time * 9 - i * 0.9)) * 3.2 * typing.unit).toFixed(1)}px)`;
      });
    }

    const landing = spring(since, 10.5, 0.46);
    const knock = since > 0 ? Math.exp(-since * 5) * Math.sin(since * 17) * 0.055 : 0;
    loud.set(
      lerp(typing.x - 34 * k, loud.x, clamp(landing * 1.1, 0, 1.03)) + dx * 1.15,
      lerp(typing.y, loud.y, clamp(landing, 0, 1.06)) + dy + Math.sin(time * 0.9 + 0.6) * 3 * k,
      since > 0 ? lerp(0.12, 1, landing) * (1 + 0.045 * voice.beat) : 0,
      1,
      loud.turn + (1 - clamp(landing)) * 9 + Math.sin(time * 0.6) * 0.4,
      "",
      knock,
    );
    if (since > 0) {
      const heard = seg(since, 0.45, 3.6);
      const loudness = voice.music || since < 3.6 ? 1 : 0.34;
      this.bars.stretch((i) => 0.62 + loudness * 0.62 * voice.at(i * (voice.music ? 0.035 : 0.19), 1.15));
      this.bars.play(heard);
      setText(this.clock, heard > 0 && heard < 1 ? seconds(heard * 14) : "0:14");
    }
    // On a phone the message lands on top of the app: its time stamp waits for a clear ground.
    stamp.set(stamp.x + dx, stamp.y + dy, 1, seg(since, 3.7, 4.1) * (narrow ? seg(s, 0.34, 0.46) : 1));

    // Friends lean out from behind the phone to listen. On a phone they already do on the still page, and only sway from the hit.
    const stand = narrow ? STANDS.start.narrow : STANDS.start.wide;
    friends.forEach((friend, i) => {
      const heard = since - 0.16 - i * 0.11;
      const leans = narrow ? 1 - (heard > 0 ? Math.exp(-heard * 4) * Math.sin(heard * 11) * 0.5 : 0) : spring(heard, 9, 0.5);
      const q = leans * (1 - (narrow ? seg(out, 0, 0.5) : inOut(seg(s, 0.02, 0.2))));
      const ox = friend.x - px(page, stand.x);
      const oy = friend.y - py(page, stand.y);
      const side = Math.sign(ox);
      friend.set(
        pose.x + ox * (0.62 + 0.38 * q),
        pose.y + oy + Math.sin(time * 1.1 + i * 2) * 4 * k,
        (narrow || since > 0) && q > 0.01 ? 1 + 0.08 * voice.turn(i + 1) : 0,
        1,
        friend.turn + (1 - q) * side * -24,
      );
    });
    const m = spring(since - 0.75, 11, 0.5);
    mia.set(mia.x + dx, mia.y + dy, since > 0.75 ? m : 0, 1, (1 - m) * -40);
  }
}
