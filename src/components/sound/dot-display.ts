/**
 * The little display of dots: 17 columns by 9 rows, each dot lit or dark, like
 * the one on the owner's keyboard. When the song starts its title runs through
 * once; then a speaker stands on the left and its waves say what the sound is
 * doing.
 */
export const COLUMNS = 17;
export const ROWS = 9;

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
const ALERT = ["#", "#", "#", ".", "#"];
/** Three waves, each with its column and row. */
const WAVES: [number, number, readonly string[]][] = [
  [8, 3, ["#.", ".#", "#."]],
  [10, 2, ["#.", ".#", ".#", ".#", "#."]],
  [12, 1, ["#..", ".#.", "..#", "..#", "..#", ".#.", "#.."]],
];

/** Letters seven dots high: one number per column, the lowest bit on top. */
const LETTERS: Record<string, readonly number[]> = {
  A: [0x7e, 0x09, 0x09, 0x7e], B: [0x7f, 0x49, 0x49, 0x36], C: [0x3e, 0x41, 0x41, 0x22], D: [0x7f, 0x41, 0x41, 0x3e],
  E: [0x7f, 0x49, 0x49, 0x41], F: [0x7f, 0x09, 0x09, 0x01], G: [0x3e, 0x41, 0x49, 0x3a], H: [0x7f, 0x08, 0x08, 0x7f],
  I: [0x7f], J: [0x20, 0x40, 0x40, 0x3f], K: [0x7f, 0x08, 0x14, 0x63], L: [0x7f, 0x40, 0x40, 0x40],
  M: [0x7f, 0x02, 0x0c, 0x02, 0x7f], N: [0x7f, 0x04, 0x08, 0x10, 0x7f], O: [0x3e, 0x41, 0x41, 0x3e], P: [0x7f, 0x09, 0x09, 0x06],
  Q: [0x3e, 0x41, 0x61, 0x7e], R: [0x7f, 0x09, 0x19, 0x66], S: [0x26, 0x49, 0x49, 0x32], T: [0x01, 0x01, 0x7f, 0x01, 0x01],
  U: [0x3f, 0x40, 0x40, 0x3f], V: [0x1f, 0x20, 0x40, 0x20, 0x1f], W: [0x3f, 0x40, 0x38, 0x40, 0x3f], X: [0x63, 0x14, 0x08, 0x14, 0x63],
  Y: [0x07, 0x08, 0x70, 0x08, 0x07], Z: [0x61, 0x59, 0x4d, 0x43],
  0: [0x3e, 0x41, 0x41, 0x3e], 1: [0x42, 0x7f, 0x40], 2: [0x62, 0x51, 0x49, 0x46], 3: [0x22, 0x49, 0x49, 0x36], 4: [0x18, 0x14, 0x12, 0x7f],
  5: [0x27, 0x45, 0x45, 0x39], 6: [0x3e, 0x49, 0x49, 0x32], 7: [0x01, 0x71, 0x0d, 0x03], 8: [0x36, 0x49, 0x49, 0x36], 9: [0x26, 0x49, 0x49, 0x3e],
  "'": [0x03], "-": [0x08, 0x08, 0x08], ".": [0x40], ",": [0x60], "!": [0x5f], "?": [0x02, 0x51, 0x09, 0x06], "&": [0x36, 0x49, 0x56, 0x20, 0x50],
  " ": [0, 0],
};

/** A line of text as columns of dots, with one dark column after every letter. */
export function spell(text: string) {
  return [...text.toUpperCase()].flatMap((letter) => [...(LETTERS[letter] ?? LETTERS[" "]), 0]);
}

type Grid = Float32Array;

function stamp(grid: Grid, shape: readonly string[], x: number, y: number, light = 1) {
  shape.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) if (row[dx] === "#") grid[(y + dy) * COLUMNS + x + dx] = light;
  });
}

export interface DisplayFrame {
  state: "off" | "loading" | "playing" | "failed";
  /** Words running through: their columns, and how far they have come from the right edge. */
  words: { columns: readonly number[]; at: number } | null;
  /** Steps since the state began, for the loading dots. */
  step: number;
  /** 0 just after a beat, 1 just before the next one. */
  sinceBeat: number;
  /** Loudness, 0 to 1. */
  energy: number;
  /** Nothing moves: the waves stand. */
  still: boolean;
  /** While the volume is being changed: the new volume and which way it went. */
  volume: { value: number; up: boolean } | null;
}

/** Fills the grid with light from 0 (dark) to 1. */
export function compose(grid: Grid, { state, words, step, sinceBeat, energy, still, volume }: DisplayFrame) {
  grid.fill(0);
  if (words && !volume) {
    for (let x = 0; x < COLUMNS; x++) {
      const column = words.columns[words.at - COLUMNS + x] ?? 0;
      for (let y = 0; y < 7; y++) if ((column >> y) & 1) grid[(y + 1) * COLUMNS + x] = 1;
    }
    return;
  }
  const quiet = state === "off" || state === "failed";
  stamp(grid, SPEAKER, 0, 0, quiet ? 0.5 : 1);
  if (state === "off") return stamp(grid, CROSS, 11, 3, 0.5);
  if (state === "failed") return stamp(grid, ALERT, 12, 2);
  if (volume) {
    // Seven steps of volume, under the sign that says which way it is going.
    const steps = Math.round(volume.value * 7);
    stamp(grid, volume.up ? PLUS : MINUS, 11, 1);
    for (let i = 0; i < 7; i++) grid[7 * COLUMNS + 9 + i] = i < steps ? 1 : 0.16;
    return;
  }
  if (state === "loading") {
    for (let i = 0; i < 3; i++) grid[4 * COLUMNS + 10 + i * 2] = still || Math.floor(step / 4) % 3 === i ? 1 : 0.3;
    return;
  }
  // A wave leaves the speaker on every beat; the louder the song, the further it carries.
  WAVES.forEach(([x, y, shape], i) => {
    const passing = Math.exp(-(((sinceBeat * 4.2 - i) / 0.75) ** 2));
    stamp(grid, shape, x, y, still ? 1 - i * 0.24 : 0.16 + 0.84 * passing * Math.min(1, 0.45 + energy - i * 0.12));
  });
}

/** Dark cells around the grid, so a halo at the edge is not cut off. */
export const MARGIN = 1;

/** The sizes of one drawing: a cell, and one dot's picture with its halo, in pixels. */
export interface Dots {
  size: number;
  halo: number;
  lit: HTMLCanvasElement;
  /** Every dot of the display, dark. */
  board: HTMLCanvasElement;
}

/** Draws the grid on the board. */
export function draw(context: CanvasRenderingContext2D, grid: Grid, { size, halo, lit, board }: Dots) {
  context.clearRect(0, 0, board.width, board.height);
  context.drawImage(board, 0, 0);
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] <= 0) continue;
    context.globalAlpha = grid[i];
    const x = ((i % COLUMNS) + MARGIN + 0.5) * size;
    const y = (Math.floor(i / COLUMNS) + MARGIN + 0.5) * size;
    context.drawImage(lit, x - halo / 2, y - halo / 2, halo, halo);
  }
  context.globalAlpha = 1;
}

/** Draws one lit dot and the dark board once; `draw` stamps them. `width` is the display's, in pixels. */
export function makeDots(width: number): Dots {
  const size = width / (COLUMNS + 2 * MARGIN);
  const halo = size * 2.3;
  const [lit, light] = sheet(halo, halo);
  const [board, dark] = sheet(width, (ROWS + 2 * MARGIN) * size);
  if (light && dark) {
    const middle = halo / 2;
    const glow = light.createRadialGradient(middle, middle, 0, middle, middle, middle);
    glow.addColorStop(0, "#ffffff");
    glow.addColorStop(0.27, "#ffffff");
    glow.addColorStop(0.36, "rgba(214, 200, 255, .42)");
    glow.addColorStop(1, "rgba(168, 120, 255, 0)");
    light.fillStyle = glow;
    light.fillRect(0, 0, halo, halo);
    dark.fillStyle = "rgba(176, 152, 255, .11)";
    for (let i = 0; i < COLUMNS * ROWS; i++) {
      dark.beginPath();
      dark.arc(((i % COLUMNS) + MARGIN + 0.5) * size, (Math.floor(i / COLUMNS) + MARGIN + 0.5) * size, size * 0.3, 0, 7);
      dark.fill();
    }
  }
  return { size, halo, lit, board };
}

function sheet(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  return [canvas, canvas.getContext("2d")] as const;
}
