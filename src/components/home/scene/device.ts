import { Geometry, type OGLRenderingContext } from "ogl";

/**
 * The shape of the phone. Height is 1, a 147.6 x 71.5 x 7.9 mm device, so a
 * mesh scaled by `h` is `h` CSS pixels tall on the page's plane.
 */
export const BODY = {
  height: 1,
  /** The glass that shows the app, and its share of the height. */
  screenHeight: 0.962,
  screenWidth: 0.962 * (1170 / 2532),
  bezel: 0.0185,
  thickness: 0.0545,
  bevel: 0.0135,
  /** Continuous corners: a superellipse with this exponent and radius. */
  exponent: 2.5,
  radius: 0.098,
} as const;
export const BODY_WIDTH = BODY.screenWidth + BODY.bezel * 2;
export const SCREEN_RADIUS = BODY.radius - BODY.bezel * 0.9;

type OutlinePoint = readonly [x: number, y: number, nx: number, ny: number];

/** A rounded rectangle, counter-clockwise, with its normals. */
function outline(w: number, h: number, r: number, segments: number, n: number): OutlinePoint[] {
  const corners = [
    [w / 2 - r, -h / 2 + r, -90],
    [w / 2 - r, h / 2 - r, 0],
    [-w / 2 + r, h / 2 - r, 90],
    [-w / 2 + r, -h / 2 + r, 180],
  ];
  const points: OutlinePoint[] = [];
  for (const [cx, cy, from] of corners) {
    for (let i = 0; i <= segments; i++) {
      const angle = ((from + (i / segments) * 90) * Math.PI) / 180;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const x = Math.sign(c) * Math.abs(c) ** (2 / n);
      const y = Math.sign(s) * Math.abs(s) ** (2 / n);
      const nx = Math.sign(x) * Math.abs(x) ** (n - 1);
      const ny = Math.sign(y) * Math.abs(y) ** (n - 1);
      const length = Math.hypot(nx, ny) || 1;
      points.push([cx + x * r, cy + y * r, nx / length, ny / length]);
    }
  }
  return points;
}

function mesh(gl: OGLRenderingContext, position: number[], normal: number[], index: number[]): Geometry {
  return new Geometry(gl, {
    position: { size: 3, data: new Float32Array(position) },
    normal: { size: 3, data: new Float32Array(normal) },
    index: { data: new Uint16Array(index) },
  });
}

export type Slab = { walls: Geometry; front: Geometry; back: Geometry };

/** A plate with rounded corners and rolled edges: walls, front lid, back lid. */
export function slab(
  gl: OGLRenderingContext,
  size: { w: number; h: number; r: number; thickness: number; bevel: number },
  { segments = 18, steps = 8, exponent = BODY.exponent as number } = {},
): Slab {
  const { w, h, r, thickness: t, bevel: b } = size;
  const ring = outline(w, h, r, segments, exponent);
  const count = ring.length;

  // The edge in profile, front to back: how far in, how deep, which way it faces.
  const profile: [inset: number, z: number, out: number, up: number][] = [];
  for (const side of [1, -1]) {
    for (let k = 0; k <= steps; k++) {
      const angle = side > 0 ? (Math.PI / 2) * (1 - k / steps) : -(Math.PI / 2) * (k / steps);
      profile.push([b - b * Math.cos(angle), side * (t / 2 - b) + b * Math.sin(angle), Math.cos(angle), Math.sin(angle)]);
    }
  }

  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  for (const [inset, z, out, up] of profile) {
    for (const [x, y, nx, ny] of ring) {
      position.push(x - nx * inset, y - ny * inset, z);
      normal.push(nx * out, ny * out, up);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) {
    for (let i = 0; i < count; i++) {
      const a = j * count + i;
      const c = j * count + ((i + 1) % count);
      index.push(a, a + count, c, c, a + count, c + count);
    }
  }

  const lid = (side: 1 | -1) => {
    const p = [0, 0, (side * t) / 2];
    const q = [0, 0, side];
    const fan: number[] = [];
    for (const [x, y, nx, ny] of ring) {
      p.push(x - nx * b, y - ny * b, (side * t) / 2);
      q.push(0, 0, side);
    }
    for (let i = 0; i < count; i++) {
      const next = 1 + ((i + 1) % count);
      if (side > 0) fan.push(0, 1 + i, next);
      else fan.push(0, next, 1 + i);
    }
    return mesh(gl, p, q, fan);
  };

  return { walls: mesh(gl, position, normal, index), front: lid(1), back: lid(-1) };
}
