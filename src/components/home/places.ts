/**
 * Where everything stands. One table, read twice: the server writes it into
 * the page as custom properties (the still version is these places, nothing
 * else), and the moving scene starts and ends its movements on the same
 * numbers. So the two versions are one composition and can take over from
 * each other without a jump.
 *
 * Two drawings: a computer window of 1440 x 900 and a phone of 390 x 844.
 * `x` is measured from the middle, `y` from the top of the drawing, both in
 * the drawing's pixels; the stylesheet scales them (`--k`) and moves them
 * (`--o`) to the real window.
 */

/** Centre, size of one app pixel, turn in degrees. */
export type Place = readonly [x: number, y: number, unit: number, turn?: number];
/** Centre and height of the phone, and how it is turned. */
export type Stand = { x: number; y: number; h: number; rx: number; ry: number; rz: number };
export type Both<T> = { wide: T; narrow: T };

const both = <T,>(wide: T, narrow: T): Both<T> => ({ wide, narrow });

/** The phone at the moments the still page shows. */
export const STANDS = {
  start: both<Stand>({ x: 4, y: 712, h: 820, rx: 3, ry: -15, rz: 2.4 }, { x: 0, y: 346, h: 540, rx: 3, ry: -13, rz: 2 }),
  record: both<Stand>({ x: 326, y: 446, h: 740, rx: 2, ry: -7, rz: 0.6 }, { x: 0, y: 530, h: 591, rx: 2, ry: -7, rz: 0.6 }),
  chats: both<Stand>({ x: 350, y: 326, h: 1458, rx: 1, ry: -5, rz: 0.6 }, { x: 0, y: 641, h: 629, rx: 1, ry: -5, rz: 0.6 }),
  live: both<Stand>({ x: 212, y: 758, h: 756, rx: 3, ry: -3, rz: 0.4 }, { x: 0, y: 600, h: 603, rx: 3, ry: -3, rz: 0.4 }),
  get: both<Stand>({ x: 196, y: 930, h: 828, rx: 4, ry: -14, rz: -2.5 }, { x: 0, y: 640, h: 591, rx: 4, ry: -12, rz: -2.2 }),
  // The five types of Server: the phone steps aside, once to each side, for the part it shows.
  friends: both<Stand>({ x: 40, y: 768, h: 776, rx: 4, ry: 15, rz: 1.8 }, { x: -10, y: 600, h: 603, rx: 4, ry: 12, rz: 1.6 }),
  community: both<Stand>({ x: 356, y: 768, h: 776, rx: 3, ry: -15, rz: -1.8 }, { x: 10, y: 600, h: 603, rx: 3, ry: -12, rz: -1.6 }),
  podcast: both<Stand>({ x: 40, y: 768, h: 776, rx: 4, ry: 13, rz: -1.6 }, { x: -10, y: 600, h: 603, rx: 4, ry: 10, rz: -1.4 }),
  family: both<Stand>({ x: 356, y: 768, h: 776, rx: 3, ry: -13, rz: 1.6 }, { x: 10, y: 600, h: 603, rx: 3, ry: -10, rz: 1.4 }),
  company: both<Stand>({ x: 40, y: 768, h: 776, rx: 4, ry: 15, rz: 1.8 }, { x: -10, y: 600, h: 603, rx: 4, ry: 12, rz: 1.6 }),
} as const;
export type StandName = keyof typeof STANDS;

/** Parts of the app outside the phone. A narrow place of `null` is not shown there. */
export const PLACES = {
  // Say it with your voice: friends behind the phone, a small chat, a loud message.
  marcus: both<Place>([-188, 556, 1.9, -7], [-141, 238, 1.18, -7]),
  ada: both<Place>([-206, 772, 1.9, -7], [-141, 120, 1.22, -7]),
  simon: both<Place>([228, 606, 1.9, 7], [141, 182, 1.18, 7]),
  // Chat bubbles are placed by their right edge, as in a chat.
  sayOne: both<Place>([620, 528, 1.72, 0], [175, 592, 1.04, 0]),
  sayTwo: both<Place>([620, 597, 1.72, 0], [175, 634, 1.04, 0]),
  typing: both<Place>([620, 666, 1.72, 0], [175, 677, 1.04, 0]),
  loud: both<Place>([384, 711, 2.3, -3.2], [0, 700, 1.52, -1.6]),
  loudStamp: both<Place>([286, 814, 1.5, -3.2], [-94, 763, 1.12, -1.6]),
  loudMia: both<Place>([124, 782, 1.8, 0], [-160, 738, 1, 0]),

  // Press. Say it. Send.
  hub: both<Place>([326, 564, 2.2], [0, 623, 1.12]),
  capsule: both<Place>([300, 722, 1.88, -2.2], [0, 712, 0.985, -2.2]),

  // One thread per person.
  sent: both<Place>([420, 350, 2.2, -1.6], [52, 560, 1.12, -1.6]),
  reply: both<Place>([192, 510, 2.62, 2], [-66, 622, 1.03, 2]),
  miaAnswers: both<Place>([-76, 684, 2.8], [-139, 712, 1.3]),

  // Drop in live.
  you: both<Place>([-51, 548, 2.35], [-149, 466, 1.16]),
  adaLive: both<Place>([564, 440, 2.35], [149, 442, 1.16]),
  miaLive: both<Place>([-160, 754, 2.35], [-151, 600, 1.16]),
  simonLive: both<Place>([472, 656, 2.35], [151, 586, 1.16]),

  // The five types: one large part of each room, beside the phone.
  friends: both<Place>([396, 636, 1.62, 2.4], [6, 652, 1.13, 1.6]),
  community: both<Place>([52, 632, 1.62, -2.4], [-6, 602, 1.13, -1.6]),
  podcast: both<Place>([396, 646, 1.62, -2], [6, 662, 1.13, -1.4]),
  family: both<Place>([52, 640, 1.62, 2], [-6, 650, 1.13, 1.4]),
  company: both<Place>([396, 660, 1.62, -1.8], [6, 668, 1.13, -1.2]),
} as const;
export type PlaceName = keyof typeof PLACES;

/** People on the wheel stand this far from the button, in app pixels. */
export const WHEEL_RADIUS = 153;
/** Degrees between two people on the wheel. */
export const WHEEL_STEP = 28;
/** Outside the phone they stand a little further apart, so no name lies on the next face. */
export const WHEEL_SPREAD = 1.08;
/** The people around the last phone: degrees from straight up. */
export const CIRCLE_OF_PEOPLE = [
  { id: "ada", angle: -38 },
  { id: "marcus", angle: -59 },
  { id: "kate", angle: -85 },
  { id: "mia", angle: 29 },
  { id: "simon", angle: 52 },
] as const;
export const CIRCLE = {
  wide: { x: 196, y: 936, radius: 428, unit: 2.35 },
  /** On a phone they stand in two columns beside the device. */
  narrow: { x: 161, left: [404, 520, 636], right: [452, 574], unit: 1.12 },
} as const;

/** Rows and columns of the captures the parts leave, as shares of the screen. */
export const ON_SCREEN = {
  /** The Record button, on the Start screen and while recording. */
  record: [0.5, 1682 / 2532],
  capsule: [0.5, 0.8065],
  sent: [(453 + 1134) / 2 / 1170, 1329 / 2532],
  reply: [(36 + 722) / 2 / 1170, 1590 / 2532],
  /** The four people in the Lounge. */
  lounge: [
    [315 / 1170, 899 / 2532],
    [855 / 1170, 899 / 2532],
    [315 / 1170, 1234 / 2532],
    [855 / 1170, 1234 / 2532],
  ],
  /** Where each type's part comes from. */
  friends: [0.5, 0.757],
  community: [0.5, 0.23],
  podcast: [0.5, 0.73],
  family: [0.5, 0.476],
  company: [0.5, 0.757],
} as const satisfies Record<string, unknown>;

/**
 * On a phone the thread is seen from Mia's name on: this share of the capture,
 * empty rows above the first message, is left out from this row on.
 */
export const THREAD_GAP = { from: 0.185, share: 0.155 } as const;

/**
 * The places on the screen that are empty while their parts stand outside the
 * phone: centre and half size as shares of the screen, and the columns whose
 * colour fills them.
 */
export const LEFT_BEHIND = {
  record: [
    { u: 0.5, v: 0.702, w: 0.32, h: 0.07, from: 0.985 },
    { u: 0.5, v: 0.8095, w: 0.475, h: 0.0465, from: 0.985 },
    { u: 0.5, v: 0.518, w: 0.47, h: 0.0795, from: 0.955 },
    { u: 0.5, v: 0.617, w: 0.47, h: 0.034, from: 0.955 },
  ],
  /** Your message, Mia's answer, and the time under it. */
  chats: [
    { u: 0.678, v: 0.525, w: 0.303, h: 0.041, from: 0.05 },
    { u: 0.324, v: 0.628, w: 0.305, h: 0.041, from: 0.96 },
    { u: 0.078, v: 0.678, w: 0.066, h: 0.0085, from: 0.2 },
  ],
  live: [
    { u: 315 / 1170, v: 0.378, w: 0.105, h: 0.068, from: 0.07, to: 0.4 },
    { u: 855 / 1170, v: 0.378, w: 0.105, h: 0.068, from: 0.6, to: 0.9 },
    { u: 315 / 1170, v: 0.511, w: 0.105, h: 0.068, from: 0.07, to: 0.4 },
    { u: 855 / 1170, v: 0.511, w: 0.105, h: 0.068, from: 0.6, to: 0.9 },
  ],
  friends: [{ u: 0.5, v: 0.757, w: 0.475, h: 0.1, from: 0.012, to: 0.988 }],
  community: [{ u: 0.5, v: 0.2315, w: 0.385, h: 0.1, from: 0.02, to: 0.98 }],
  podcast: [{ u: 0.5, v: 0.722, w: 0.475, h: 0.11, from: 0.012, to: 0.988 }],
  family: [{ u: 0.5, v: 0.478, w: 0.5, h: 0.19, from: 0.004, to: 0.996 }],
  company: [{ u: 0.5, v: 0.757, w: 0.475, h: 0.11, from: 0.012, to: 0.988 }],
} as const;

const DEG = Math.PI / 180;

/** Where person `slot` (0 to 4) of the wheel stands around a button. */
export function onWheel(slot: number, button: Place): Place {
  const angle = (slot - 2) * WHEEL_STEP * WHEEL_SPREAD * DEG;
  const radius = WHEEL_RADIUS * button[2];
  return [button[0] + Math.sin(angle) * radius, button[1] - Math.cos(angle) * radius, button[2] * (slot === 2 ? 1.12 : 1)];
}

/** Where person `index` of the last circle stands. */
export function inCircle(index: number): Both<Place> {
  const { wide, narrow } = CIRCLE;
  const { angle } = CIRCLE_OF_PEOPLE[index];
  const side = angle < 0 ? -1 : 1;
  const row = index < 3 ? narrow.left[index] : narrow.right[index - 3];
  return {
    wide: [wide.x + Math.sin(angle * DEG) * wide.radius, wide.y - Math.cos(angle * DEG) * wide.radius, wide.unit, side * -5],
    narrow: [side * narrow.x, row, narrow.unit, side * -5],
  };
}
