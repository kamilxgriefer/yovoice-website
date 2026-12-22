/**
 * The site's strip of light (src/components/brand/light-bar.module.css), as
 * numbers the shaders can use: the same stops in the same colours, so the
 * light that runs round the phone's metal edge is the one from the header.
 * tests/homepage.test.ts compares the two.
 */
export const LIGHT_STOPS: readonly (readonly [hex: string, at: number, alpha: number])[] = [
  ["#12a9d6", 0, 0],
  ["#12a9d6", 0.08, 1],
  ["#3de0ff", 0.17, 1],
  ["#dffaff", 0.25, 1],
  ["#ffffff", 0.32, 1],
  ["#ffffff", 0.66, 1],
  ["#ffe6cf", 0.73, 1],
  ["#ff9a3d", 0.81, 1],
  ["#ff3d9a", 0.9, 1],
  ["#ff3d9a", 1, 0],
];

export type Rgb = readonly [r: number, g: number, b: number];

export function rgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
