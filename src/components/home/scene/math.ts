/** Small numbers used by every act of the homepage's scene. */

export const clamp = (x: number, low = 0, high = 1) => Math.min(high, Math.max(low, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Where `x` stands between `a` and `b`, 0 to 1. */
export const seg = (x: number, a: number, b: number) => clamp((x - a) / (b - a));

export type Ease = (t: number) => number;
export const linear: Ease = (t) => t;
export const inOut: Ease = (t) => t * t * (3 - 2 * t);
export const inOut5: Ease = (t) => (t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2);
export const out3: Ease = (t) => 1 - (1 - t) ** 3;
export const in2: Ease = (t) => t * t;
/** Arrives a little past the end and settles back. */
export const back = (t: number, s = 1.5) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;

/** An under-damped spring from 0 to 1: `w` is how fast, `z` how soon it is still. */
export function spring(t: number, w = 13, z = 0.52): number {
  if (t <= 0) return 0;
  const d = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + ((z * w) / d) * Math.sin(d * t));
}

/** Speech, not noise: syllables inside phrases, with short breaths. 0 to 1. */
export function speech(t: number): number {
  const syllable = Math.max(0, Math.sin(t * 7.3 + Math.sin(t * 1.7) * 1.6));
  const phrase = clamp(0.5 + 0.75 * Math.sin(t * 1.13 + 0.6));
  const grain = 0.5 + 0.5 * Math.sin(t * 17.1 + Math.sin(t * 3.1) * 2);
  return clamp(syllable * phrase * (0.55 + 0.45 * grain) * 1.15);
}

/** How the device stands: centre and height in CSS pixels, turns in degrees. */
export type Pose = { x: number; y: number; h: number; rx: number; ry: number; rz: number };
/** A pose at a scroll position, reached with `ease` from the one before it. */
export type PoseKey = readonly [at: number, pose: Pose, ease?: Ease];

export function mixPose(a: Pose, b: Pose, t: number): Pose {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    h: lerp(a.h, b.h, t),
    rx: lerp(a.rx, b.rx, t),
    ry: lerp(a.ry, b.ry, t),
    rz: lerp(a.rz, b.rz, t),
  };
}

export function poseAt(keys: readonly PoseKey[], at: number): Pose {
  if (at <= keys[0][0]) return { ...keys[0][1] };
  for (let i = 1; i < keys.length; i++) {
    const [to, pose, ease = inOut] = keys[i];
    if (at < to) return mixPose(keys[i - 1][1], pose, ease(seg(at, keys[i - 1][0], to)));
  }
  return { ...keys[keys.length - 1][1] };
}
