import { Bars, Hop, type Finder, type Part, type Words } from "../elements";
import { back, in2, inOut, inOut5, lerp, out3, seg, spring } from "../math";
import type { Act, Cue, Now, Page } from "../page";
import { LEFT_BEHIND, ON_SCREEN, THREAD_GAP } from "../../places";
import { AWAY, CLOSES, FILLS, floating, hanging } from "./record";

/**
 * One thread per person: the message docks in the conversation, Mia hears it
 * and answers, and her ring is where the next colour opens (`c`, in screens
 * from the place where the message has docked).
 */
const DOCKS = [-0.28, 0] as const;
const HEARD = [0.02, 0.4] as const;
const ANSWERS = [0.24, 0.52] as const;
const LEAVES = [1, 1.36] as const;

export class ChatsAct implements Act {
  private readonly words: Words;
  private readonly hop: Hop;
  private readonly sent: Part;
  private readonly reply: Part;
  private readonly mia: Part;
  private readonly sentBars: Bars;
  private readonly replyBars: Bars;
  private page!: Page;

  constructor(find: Finder) {
    this.words = find.words("chats");
    this.hop = new Hop([...this.words.node.querySelectorAll<HTMLElement>("h2 span")]);
    this.sent = find.part("sent");
    this.reply = find.part("reply");
    this.mia = find.part("miaAnswers");
    this.sentBars = new Bars(this.sent.node);
    this.replyBars = new Bars(this.reply.node);
  }

  layout(page: Page) {
    this.page = page;
  }

  release() {
    this.words.release();
    this.hop.release();
  }

  draw(now: Now, cue: Cue) {
    const { c, l, s, time, voice, engine, app, frame } = now;
    const { page, sent, reply, mia } = this;
    const { k, width, height, narrow } = page;
    // Behind the hot field from the moment it covers the window, so the closing field uncovers it.
    this.words.show(s > page.at.record && l < -0.3 ? 1 : 0);
    // Its two lines take turns.
    this.hop.draw((i) => (c > CLOSES[0] && l < -0.3 ? voice.turn(i, 2) : 0));
    cue("reply", c > ANSWERS[0] + 0.05);
    if (c < FILLS[0] || c > LEAVES[1]) {
      for (const part of [sent, reply, mia]) part.hide();
      return;
    }

    const dock = inOut(seg(c, ...DOCKS));
    const gone = seg(c, ...LEAVES);
    const from = floating(page);
    const large = hanging(page);
    if (c < CLOSES[1]) {
      // The field is the message, as large as the page: only what is written on it shows, in full ink.
      const q = inOut5(seg(c, ...CLOSES));
      const w = lerp(width, 227 * from.unit, q);
      sent.node.toggleAttribute("data-bare", true);
      sent.set(lerp(width / 2, from.x, q), lerp(page.visible / 2, from.y, q), (w / (227 * from.unit)) * large, seg(c, ...FILLS), 0);
    } else {
      sent.node.toggleAttribute("data-bare", false);
      sent.set(
        lerp(from.x, sent.x, dock) + in2(gone) * width * 0.7,
        lerp(from.y, sent.y, dock) - Math.sin(Math.PI * dock) * 26 * k + Math.sin(time * 0.8) * 3 * k,
        lerp(large, 1, dock) * (1 + 0.05 * Math.sin(Math.PI * seg(c, -0.07, 0.05))),
        gone < 1 ? 1 : 0,
        sent.turn * dock,
      );
    }
    // While the message is outside, its place in the thread is empty; so is Mia's, with her time stamp, once she answers.
    if (c > AWAY && l < -0.42) {
      const answered = seg(c, ANSWERS[0], ANSWERS[0] + 0.05);
      frame.holes = LEFT_BEHIND.chats.map((hole, i) => ({ ...hole, empty: i ? answered : 1 }));
    }
    const played = seg(c, ...HEARD);
    const talks = voice.music || c < CLOSES[1] || (played > 0 && played < 1) ? 1 : 0.35;
    // As large as the page it is loudest; it winds back while it flies into the thread, and there Mia hears it.
    const loud = lerp(narrow ? 3.4 : 1.7, 1, inOut5(seg(c, ...CLOSES))) * out3(seg(c, FILLS[0], FILLS[1] + 0.04));
    this.sentBars.stretch((i) => loud * (0.7 + 0.5 * voice.at(i * (voice.music ? 0.035 : 0.19), 1.2) * talks));
    this.sentBars.play(c < 0 ? 1 - dock : played);

    // Mia has listened. She answers.
    const out = back(seg(c, ...ANSWERS), 1.25);
    const [hx, hy] = engine.project(ON_SCREEN.reply[0], ON_SCREEN.reply[1] - (narrow ? THREAD_GAP.share : 0));
    if (c > ANSWERS[0]) {
      reply.set(
        lerp(hx, reply.x, out) - in2(gone) * width * 1.05,
        lerp(hy, reply.y, out) + Math.sin(time * 0.8 + 2) * 4 * k * out,
        lerp(app / reply.unit, 1, out),
        gone < 1 ? 1 : 0,
        reply.turn * out,
      );
      this.replyBars.stretch((i) => 0.7 + 0.75 * voice.at(i * (voice.music ? 0.035 : 0.17), 1.25) * out);
      this.replyBars.play(((time * 0.12) % 1.15) * seg(c, 0.5, 0.54));
    } else reply.hide();

    const arrives = spring((c - 0.3) * 3, 9, 0.5);
    const beat = 1 + 0.05 * (voice.music ? Math.max(voice.level, voice.beat) : voice.level);
    const swell = 1 + 0.22 * Math.sin(Math.PI * seg(c, 0.88, 1.08));
    mia.set(
      mia.x,
      mia.y + Math.sin(time * 0.9 + 1) * 4 * k + in2(seg(c, 1.06, 1.34)) * height * (narrow ? 0.4 : 0.62),
      c > 0.3 ? arrives * beat * swell : 0,
      1,
      in2(seg(c, 1.06, 1.34)) * -30,
    );
  }
}
