import { STANDS, type StandName } from "../places";
import { AWAY, CLOSES, floating } from "./acts/record";
import { FIRST_TYPE, TYPE_EVERY, TYPES } from "./acts/servers";
import { in2, inOut, linear, out3, poseAt, seg, type Pose, type PoseKey } from "./math";
import { px, py, type Page } from "./page";

/** A stand of the drawing in the window. */
export function standing(page: Page, name: StandName): Pose {
  const { x, y, h, rx, ry, rz } = page.narrow ? STANDS[name].narrow : STANDS[name].wide;
  return { x: px(page, x), y: py(page, y), h: h * page.k, rx, ry, rz };
}

/**
 * The whole path of the phone: where it stands at which screen of the scroll.
 * Turns add up (353 is -7 after one full turn), so it always turns the way
 * the story goes. `startY` is where the hero's phone really stands: on a phone
 * that depends on how many lines the words above it take.
 */
export function pathOfThePhone(page: Page, startY: number): readonly PoseKey[] {
  const { narrow, height, k } = page;
  const { record: R, chats: C, servers: S, end: E } = page.at;
  const start = { ...standing(page, "start"), y: startY };
  const record = standing(page, "record");
  const chats = standing(page, "chats");
  const live = standing(page, "live");
  const last = standing(page, TYPES[TYPES.length - 1]);
  const turned = (pose: Pose, ry: number, change: Partial<Pose> = {}): Pose => ({ ...pose, ry, ...change });
  const below = turned(chats, 322, { y: height + chats.h * 0.7, rx: 22, rz: -8 });
  const CLOSED = C + CLOSES[1];
  // Its top edge waits under the message until that has let go of the field: from then on it lies in front of the phone.
  const message = floating(page);
  const peeking = turned(chats, 336, { y: message.y + 30 * message.unit + 40 * k + chats.h / 2, rx: 12, rz: -4 });
  const band = turned(standing(page, "start"), 12, { rx: 2, rz: -1.6 });

  // On a phone the words stand right above the device: there it stays under them.
  const rise = narrow ? 0 : 1;

  // Under every new colour it steps to the other side and leans into the turn.
  const types: PoseKey[] = TYPES.flatMap((id, i): PoseKey[] => {
    const at = S + FIRST_TYPE + i * TYPE_EVERY;
    const pose = standing(page, id);
    const settled = turned(pose, 360 + pose.ry);
    const side = Math.sign(pose.ry);
    return [
      [at + 0.24, turned(pose, 360 + pose.ry + side * 7, { h: pose.h * 1.02, rz: pose.rz + side * 1.2 })],
      [at + 0.36, settled],
      [at + TYPE_EVERY - 0.02, turned(pose, 360 + pose.ry - side * 4)],
    ];
  });

  return [
    [0, start],
    ...(narrow
      ? ([
          [0.06, turned(start, start.ry + 3)],
          [0.42, band],
          [R - 0.84, turned(band, 6)],
        ] satisfies PoseKey[])
      : ([[0.05, turned(start, start.ry + 3)]] satisfies PoseKey[])),
    [R - 0.52, turned(record, 354)],
    [R - 0.43, turned(record, 355, { h: record.h * 0.966 })],
    [R - 0.2, turned(record, 353)],
    [R + 0.34, turned(record, 350)],
    [R + 0.82, turned(record, 367, { rx: 1, rz: -1.5 })],
    [R + 1.08, turned(record, 355)],
    [R + 1.2, turned(record, 357, { rx: -3, y: record.y + 10 * k, h: record.h * 0.985 })],
    [R + 1.34, turned(record, 361)],
    // Down and away as the field closes, and back up as a close look at the thread.
    [C + AWAY - 0.06, turned(record, 408, { x: record.x + 60 * k, y: height + record.h * 0.75, h: record.h * 1.1, rx: -24, rz: 16 }), in2],
    // Out of sight; the screen changes at AWAY.
    [C + AWAY + 0.01, below],
    [CLOSED, peeking, out3],
    [C, turned(chats, 355)],
    [C + 0.45, turned(chats, 353, { y: chats.y - rise * 26 * k })],
    [C + 0.92, turned(chats, 357, { y: chats.y - rise * 34 * k })],
    // The camera draws back to the Lounge; on a phone not before the new colour covers the words above it.
    ...(narrow ? ([[S - 0.58, turned(live, 360, { y: chats.y - 6 * k })]] satisfies PoseKey[]) : []),
    [S - 0.36, turned(live, 361)],
    [S, turned(live, 357)],
    [S + 0.62, turned(live, 368, { rz: 1.6 })],
    ...types,
    // The orange sheet slides over it.
    [E + 1, turned(last, 344, { y: last.y - height * 0.06 * rise, rx: -6, rz: -3 }), linear],
  ];
}

/** The last phone rises beside the words (`e` is below zero while the scene scrolls in). */
export function risingPhone(page: Page, e: number): Pose {
  const get = standing(page, "get");
  const pose = poseAt(
    [
      [-0.8, { ...get, y: page.height + get.h * 0.7, ry: get.ry - 150, rx: 14, rz: 10 }],
      [0, get, out3],
      [0.45, { ...get, y: get.y - 24 * page.k, ry: get.ry + 9 }],
    ],
    e,
  );
  // On a phone it stays below the words and buttons, which scroll in with the page.
  if (page.narrow) pose.y = get.y + Math.max(0, -e) * page.height * 1.15;
  return pose;
}

/** It comes closer in the middle of its turn from the first scene to the second. */
export function nearer(page: Page, s: number): number {
  return Math.sin(Math.PI * inOut(seg(s, page.narrow ? page.at.record - 0.84 : 0.05, page.at.record - 0.52)));
}
