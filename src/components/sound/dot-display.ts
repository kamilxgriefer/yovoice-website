/**
 * The little display of dots: 17 columns by 9 rows, each dot lit or dark, like
 * the one on the owner's keyboard. A speaker stands on the left; what comes
 * out of it says what the sound is doing.
 */
export const COLUMNS = 17;
export const ROWS = 9;

export type DisplayState = "off" | "loading" | "playing" | "failed";

const SPEAKER = [
  ".....##",
  "....#.#",
  "...#..#",
  "###...#",
  "#.....#",
  "###...#",
  "...#..#",
  "....#.#",
  ".....##",
];
const PLUS = [".#.", "###", ".#."];
const MINUS = ["...", "###", "..."];
const CROSS = ["#.#", ".#.", "#.#"];

type Grid = Float32Array;

function stamp(grid: Grid, shape: readonly string[], x: number, y: number, light = 1, from = 0) {
  shape.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const column = Math.round(x) + dx;
      if (row[dx] !== "#" || column < from || column >= COLUMNS) continue;
      grid[(y + dy) * COLUMNS + column] = light;
    }
  });
}

export interface DisplayFrame {
  state: DisplayState;
  /** Seconds since the state began, for the loading dots. */
  time: number;
  /** 0 just after a beat, 1 just before the next one. */
  sinceBeat: number;
  /** Loudness, 0 to 1. */
  energy: number;
  /** While the volume is being changed: the new volume and which way it went. */
  volume: { value: number; up: boolean } | null;
}

/** Fills the grid with light from 0 (dark) to 1. */
export function compose(grid: Grid, frame: DisplayFrame) {
  grid.fill(0);
  const quiet = frame.state === "off" || frame.state === "failed";
  stamp(grid, SPEAKER, 0, 0, quiet ? 0.5 : 1);
  if (quiet) {
    stamp(grid, CROSS, 10, 3, 0.5);
    return;
  }
  if (frame.volume) {
    // Eight steps of volume, with the sign that says which way it is going.
    const steps = Math.round(frame.volume.value * 8);
    stamp(grid, frame.volume.up ? PLUS : MINUS, 11, 1);
    for (let i = 0; i < 8; i++) grid[7 * COLUMNS + 9 + i] = i < steps ? 1 : 0.16;
    return;
  }
  if (frame.state === "loading") {
    const at = Math.floor(frame.time * 7) % 6;
    for (let i = 0; i < 3; i++) grid[4 * COLUMNS + 9 + ((at + i * 2) % 7)] = 1 - i * 0.3;
    return;
  }
  // A plus leaves the speaker on every beat and slides out to the right.
  stamp(grid, PLUS, 5 + frame.sinceBeat * 13, 3, 1, 8);
}

/** Dark cells around the grid, so a halo at the edge is not cut off. */
export const MARGIN = 1;

/** Draws the grid. `dot` is one pre-drawn lit dot with its halo. */
export function draw(context: CanvasRenderingContext2D, grid: Grid, size: number, dot: CanvasImageSource, halo: number) {
  context.clearRect(0, 0, (COLUMNS + 2 * MARGIN) * size, (ROWS + 2 * MARGIN) * size);
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] <= 0) continue;
    context.globalAlpha = grid[i];
    const x = ((i % COLUMNS) + MARGIN + 0.5) * size;
    const y = (Math.floor(i / COLUMNS) + MARGIN + 0.5) * size;
    context.drawImage(dot, x - halo / 2, y - halo / 2, halo, halo);
  }
  context.globalAlpha = 1;
}

/** One lit dot with its halo, drawn once and stamped many times. */
export function makeDot(halo: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.ceil(halo);
  const context = canvas.getContext("2d");
  if (!context) return canvas;
  const middle = halo / 2;
  const light = context.createRadialGradient(middle, middle, 0, middle, middle, middle);
  light.addColorStop(0, "#ffffff");
  light.addColorStop(0.27, "#ffffff");
  light.addColorStop(0.36, "rgba(214, 200, 255, .42)");
  light.addColorStop(1, "rgba(168, 120, 255, 0)");
  context.fillStyle = light;
  context.fillRect(0, 0, halo, halo);
  return canvas;
}
