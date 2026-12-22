import type { Point, RibbonShape } from "./engine";
import { lerp, out3, seg } from "./math";
import { px, py, type Now } from "./page";

/**
 * The voice as a ribbon, a different bend in every scene: it runs out of the
 * loud message, swells behind the recording, brings Mia's answer in and
 * carries the last scene. Curves are in the drawing's pixels (the still page
 * draws the same ones, see still-ribbon.tsx).
 */
type Bend = { curve: readonly Point[]; spread: readonly Point[] };

const BENDS = {
  start: { curve: [[-20, 800], [170, 640], [420, 850], [860, 560]], spread: [[0, 5], [8, 20], [-12, 26], [0, 32]] },
  record: { curve: [[290, 594], [480, 468], [650, 830], [900, 250]], spread: [[0, 7], [14, 28], [-20, 39], [0, 53]] },
  chats: { curve: [[760, 390], [320, 760], [-170, 480], [-800, 730]], spread: [[0, 26], [-14, 20], [10, 16], [0, 5]] },
  get: { curve: [[-840, 840], [-290, 820], [70, 540], [870, 660]], spread: [[0, 5], [12, 19], [-17, 27], [0, 37]] },
} satisfies Record<string, Bend>;

export function ribbon(now: Now, since: number): RibbonShape | null {
  const { page, s, r, c, l, e, voice, pose } = now;
  const { k, width, height, narrow } = page;
  const loud = voice.music ? voice.level * 0.7 + voice.beat * 0.6 : voice.level;
  // The strands thicken on the beat.
  const thick = 1 + 0.45 * voice.beat;
  // On a phone the wide curves are drawn smaller and lower, behind the device.
  const scale = narrow ? 0.62 : 1;
  // In a window wider than the drawing the ends are pulled past the edges.
  const wider = width / (1440 * k);
  const reach = !narrow && wider > 1.02 ? wider * 1.12 : 1;
  const bend = ({ curve, spread }: Bend, dy = 0): Pick<RibbonShape, "curve" | "spread"> => ({
    curve: curve.map(([x, y]): Point => [px(page, x * (Math.abs(x) > 700 ? reach : 1) * scale), (narrow ? py(page, 250 + y * 0.62) : py(page, y)) + dy]),
    spread: spread.map(([x, y]): Point => [x * k * scale, y * k * scale]),
  });

  if (s < page.at.record - 0.1 && e < -1) {
    const splash = since > 0 ? Math.exp(-since * 0.9) : 0;
    const middle = narrow ? width * 0.4 : px(page, 0);
    return {
      ...bend(BENDS.start, -s * height * (narrow ? 0.1 : 0.4)),
      swing: (10 + 14 * loud + 54 * splash) * k,
      width: 8 * k * scale * thick,
      alpha: (1 - seg(s, page.at.record - 0.9, page.at.record - 0.35)) * (narrow ? seg(s, 0.1, 0.4) : 1),
      span: [middle - 60 * k, width * 1.02],
      // It comes out from behind the phone; once the phone drives off, its end has to fade by itself.
      fade: [middle, middle + width * (narrow ? 0.4 : lerp(0.06, 0.4, seg(s, 0.02, 0.2))), width * 2, width * 3],
    };
  }
  if (r > -0.1 && c < -0.3) {
    return {
      ...bend(BENDS.record),
      swing: (12 + 46 * loud) * k * scale,
      width: 13 * k * scale * thick,
      alpha: 0.5 * seg(r, -0.1, 0.1) * (1 - seg(r, 1.42, 1.64)),
      waves: 8,
      span: [0, width],
      fade: [pose.x - 60 * k, pose.x + 60 * k, width * 2, width * 3],
      tone: 1,
      tint: [1, 0.86, 0.66],
    };
  }
  if (c > -0.3 && l < -0.42) {
    return {
      ...bend(BENDS.chats, -(c - 0.3) * 40 * k),
      swing: (9 + 24 * loud) * k,
      width: 7.5 * k * scale * thick,
      alpha: 0.9 * seg(c, -0.25, 0) * (1 - seg(l, -0.72, -0.5)),
      waves: 10,
      span: [-40, width * 0.78],
      hush: narrow ? undefined : [px(page, -430), py(page, 790), 330 * k, 70 * k, 0.8],
    };
  }
  if (e > 0.06) {
    // It comes with the night, out of the closing circle.
    const drawn = out3(seg(e, 0.08, 0.34));
    return {
      ...bend(BENDS.get),
      swing: (12 + 28 * loud) * k,
      width: 8.5 * k * scale * thick,
      alpha: seg(e, 0.08, 0.2),
      drawn: 1.1 * drawn,
      span: [0, width],
    };
  }
  return null;
}
