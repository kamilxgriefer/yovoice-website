import { Camera, Geometry, Mesh, Program, Renderer, Texture, Transform, Triangle, Vec3, type OGLRenderingContext } from "ogl";

/**
 * The homepage's spatial scene (owner's brief, 2026-12-19: "a futuristic
 * version of the internet, literally", with the turning 3D phone the first
 * scroll cinema had). One WebGL 2 canvas behind the whole page:
 *
 * - the phone: the lit device of the September cinema (a bevelled slab in
 *   lilac titanium, dark glass, the app's own captures on the screen, a
 *   procedural studio instead of an environment map), free to turn;
 * - a sound floor: a field of points that swells like a sea and carries the
 *   rings of a voice outward from under the phone; scrolling flies over it;
 * - orbit rings around the phone and dust in the air, in the chapter's light;
 * - in the finale, one phone per tab of the app, fanned in a row.
 *
 * The engine draws exactly the frame it is given; what moves and when is
 * decided by `spatial-stage.tsx`.
 */

export type Rgb = readonly [number, number, number];

export type SpatialFrame = {
  /** Seconds of scene time (stops with the Pause button). */
  time: number;
  /** How far the visitor has flown over the floor, in world units. */
  travel: number;
  /** 0 → 1 once, as the scene arrives. */
  reveal: number;
  /** 0 → 1: how loud the voice rings on the floor are. */
  energy: number;
  /** The chapter's light. */
  tint: Rgb;
  phone: { x: number; y: number; z: number; rx: number; ry: number; rz: number; scale: number };
  /** The screen: capture `from` wipes to capture `to`. */
  from: number;
  to: number;
  wipe: number;
  /** 0 → 1: the other tabs' phones fan out beside this one. */
  fan: number;
  /** Orbit rings' strength, 0 → 1. */
  rings: number;
  /** 0 → 1: how fast the visitor is flying (scroll speed). */
  speed: number;
  pointerX: number;
  pointerY: number;
};

export type SpatialEngine = {
  draw(frame: SpatialFrame): void;
  resize(dpr?: number): void;
  /** A point of the phone's screen (u, v from its top-left) in CSS px of the canvas, and whether the screen faces the viewer. */
  project(u: number, v: number): { x: number; y: number; facing: number };
  /** Half the visible width at the phone's distance, in world units. */
  readonly halfWidth: number;
  readonly dpr: number;
  dispose(): void;
};

const CAPTURE_RATIO = 390 / 844;
const H = 2.0;
const BEZEL = 0.03;
const SCREEN_H = H - 2 * BEZEL;
const SCREEN_W = SCREEN_H * CAPTURE_RATIO;
const W = SCREEN_W + 2 * BEZEL;
const RADIUS = 0.15;
const THICKNESS = 0.13;
const BEVEL = 0.03;

const FOV = 30;
const CAMERA_Z = 6;
/** The camera looks a little up, so the horizon sits below the middle. */
const PITCH = (2 * Math.PI) / 180;
const ORIGIN_Y = CAMERA_Z * Math.tan(PITCH);
const DEG = Math.PI / 180;

const FLOOR_DEPTH = 44;
const FLOOR_Y = -1.0;

type Ring = [x: number, y: number, nx: number, ny: number][];

function outline(w: number, h: number, r: number, segments: number): Ring {
  const points: Ring = [];
  const corners = [
    [w / 2 - r, -h / 2 + r, -Math.PI / 2],
    [w / 2 - r, h / 2 - r, 0],
    [-w / 2 + r, h / 2 - r, Math.PI / 2],
    [-w / 2 + r, -h / 2 + r, Math.PI],
  ];
  for (const [cx, cy, start] of corners) {
    for (let index = 0; index <= segments; index++) {
      const angle = start + (index / segments) * (Math.PI / 2);
      points.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, Math.cos(angle), Math.sin(angle)]);
    }
  }
  return points;
}

/** A bevelled rounded slab: walls and bevels (the frame), and the two lids (glass). */
function slab(gl: OGLRenderingContext, w: number, h: number, r: number, t: number, b: number, segments = 10, bevelSteps = 6) {
  const ring = outline(w, h, r, segments);
  const n = ring.length;
  const profile: [inset: number, z: number, cr: number, sz: number][] = [];
  for (let k = 0; k <= bevelSteps; k++) {
    const angle = (Math.PI / 2) * (1 - k / bevelSteps);
    profile.push([b - b * Math.cos(angle), t / 2 - b + b * Math.sin(angle), Math.cos(angle), Math.sin(angle)]);
  }
  for (let k = 0; k <= bevelSteps; k++) {
    const angle = -(Math.PI / 2) * (k / bevelSteps);
    profile.push([b - b * Math.cos(angle), -(t / 2 - b) + b * Math.sin(angle), Math.cos(angle), Math.sin(angle)]);
  }
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  for (const [inset, z, cr, sz] of profile) {
    for (const [x, y, nx, ny] of ring) {
      position.push(x - nx * inset, y - ny * inset, z);
      normal.push(nx * cr, ny * cr, sz);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * n + i;
      const c = j * n + ((i + 1) % n);
      index.push(a, a + n, c, c, a + n, c + n);
    }
  }
  const walls = new Geometry(gl, {
    position: { size: 3, data: new Float32Array(position) },
    normal: { size: 3, data: new Float32Array(normal) },
    index: { data: new Uint16Array(index) },
  });

  const lidPosition: number[] = [];
  const lidNormal: number[] = [];
  const lidIndex: number[] = [];
  for (const side of [1, -1]) {
    const base = lidPosition.length / 3;
    lidPosition.push(0, 0, (side * t) / 2);
    lidNormal.push(0, 0, side);
    for (const [x, y, nx, ny] of ring) {
      lidPosition.push(x - nx * b, y - ny * b, (side * t) / 2);
      lidNormal.push(0, 0, side);
    }
    for (let i = 0; i < n; i++) lidIndex.push(base, base + 1 + i, base + 1 + ((i + 1) % n));
  }
  const lids = new Geometry(gl, {
    position: { size: 3, data: new Float32Array(lidPosition) },
    normal: { size: 3, data: new Float32Array(lidNormal) },
    index: { data: new Uint16Array(lidIndex) },
  });
  return { walls, lids };
}

function screenGeometry(gl: OGLRenderingContext, w: number, h: number, r: number) {
  const ring = outline(w, h, r, 12);
  const position = [0, 0, 0];
  const uv = [0.5, 0.5];
  const normal = [0, 0, 1];
  for (const [x, y] of ring) {
    position.push(x, y, 0);
    uv.push(x / w + 0.5, y / h + 0.5);
    normal.push(0, 0, 1);
  }
  const index: number[] = [];
  for (let i = 0; i < ring.length; i++) index.push(0, 1 + i, 1 + ((i + 1) % ring.length));
  return new Geometry(gl, {
    position: { size: 3, data: new Float32Array(position) },
    normal: { size: 3, data: new Float32Array(normal) },
    uv: { size: 2, data: new Float32Array(uv) },
    index: { data: new Uint16Array(index) },
  });
}

const VERTEX = /* glsl */ `#version 300 es
  in vec3 position; in vec3 normal; in vec2 uv;
  uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec3 cameraPosition;
  out vec3 vN; out vec3 vV; out vec2 vUv; out vec3 vP; out float vW;
  void main() {
    vP = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vW = world.y;
    vN = normalize(mat3(modelMatrix) * normal);
    vV = normalize(cameraPosition - world.xyz);
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const VERTEX_SOLID = VERTEX.replace("in vec2 uv;", "").replace("vUv = uv;", "vUv = vec2(0.0);");

const STUDIO = /* glsl */ `
  uniform vec3 uTint;
  vec3 studio(vec3 r) {
    float top = smoothstep(0.35, 0.95, r.y);
    float key = (1.0 - smoothstep(0.0, 0.28, abs(r.x + 0.7))) * smoothstep(-0.5, 0.3, r.y);
    float rim = smoothstep(0.25, 0.95, r.x) + smoothstep(0.2, 0.9, -r.z) * 0.5 + smoothstep(0.3, 0.95, -r.x) * 0.35;
    float low = (1.0 - smoothstep(-0.9, -0.2, r.y)) * 0.3;
    return vec3(0.015) + vec3(top * 0.8 + key * 1.3) + uTint * (rim * 1.7 + low);
  }
  vec3 finish(vec3 c) { c = c / (1.0 + c); return pow(c, vec3(1.0 / 2.2)); }`;

// The phone's reflection in the floor is the same device drawn mirrored:
// only under the floor's plane, dimmer, and fading with depth.
const MIRROR = /* glsl */ `
  uniform float uMirror; in float vW;
  vec4 mirrored(vec3 c) {
    float depth = ${FLOOR_Y.toFixed(2)} - vW;
    if (uMirror > 0.5 && depth < 0.0) discard;
    return vec4(c, mix(1.0, 0.5 * exp(-depth * 2.4), uMirror));
  }`;

const FRAME_FRAGMENT = /* glsl */ `#version 300 es
  precision highp float;
  in vec3 vN; in vec3 vV; in vec2 vUv; in vec3 vP; out vec4 color;
  uniform vec3 uBase;
  ${STUDIO}
  ${MIRROR}
  void main() {
    vec3 n = normalize(vN); vec3 v = normalize(vV);
    vec3 r = reflect(-v, n);
    float f = 0.55 + 0.45 * pow(1.0 - max(dot(n, v), 0.0), 2.0);
    color = mirrored(finish(uBase * studio(r) * f));
  }`;

const GLASS_FRAGMENT = /* glsl */ `#version 300 es
  precision highp float;
  in vec3 vN; in vec3 vV; in vec2 vUv; in vec3 vP; out vec4 color;
  ${STUDIO}
  ${MIRROR}
  void main() {
    vec3 n = normalize(vN); vec3 v = normalize(vV);
    vec3 r = reflect(-v, n);
    float fr = 0.04 + 0.96 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
    float s = r.x * 0.8 + r.y * 0.6 + vP.x * 0.5 + vP.y * 0.28;
    float streak = 1.0 - smoothstep(0.0, 0.12, abs(s - 0.5));
    float sheen = 1.0 - smoothstep(0.0, 0.7, abs(s - 0.5));
    vec3 env = studio(r) * 0.2 + vec3(streak) * 1.2 + vec3(sheen) * 0.35 + uTint * sheen * 0.4;
    // The back carries a lit voice mark (a ring around five bars) and a lens.
    vec3 mark = vec3(0.0);
    if (vP.z < 0.0) {
      vec2 q = vP.xy - vec2(0.0, 0.08);
      float lit = 1.0 - smoothstep(0.006, 0.013, abs(length(q) - 0.21));
      for (int i = -2; i <= 2; i++) {
        float h = 0.105 - abs(float(i)) * 0.034;
        vec2 b = q - vec2(float(i) * 0.056, 0.0);
        lit += (1.0 - smoothstep(0.011, 0.016, abs(b.x))) * (1.0 - smoothstep(h, h + 0.008, abs(b.y)));
      }
      float halo = exp(-dot(q, q) * 9.0) * 0.1;
      vec2 l = vP.xy - vec2(0.25, 0.72);
      float lens = (1.0 - smoothstep(0.004, 0.01, abs(length(l) - 0.085))) * 0.5 + (1.0 - smoothstep(0.0, 0.05, length(l - vec2(0.02, 0.02)))) * 0.25;
      mark = mix(uTint, vec3(1.0), 0.35) * (lit * 0.9 + halo) + vec3(lens) * 0.35;
    }
    color = mirrored(finish(vec3(0.0035, 0.0025, 0.007) + env * max(fr, 0.07) + mark));
  }`;

const SCREEN_FRAGMENT = /* glsl */ `#version 300 es
  precision highp float;
  in vec3 vN; in vec3 vV; in vec2 vUv; in vec3 vP; out vec4 color;
  uniform sampler2D uA; uniform sampler2D uB; uniform float uWipe; uniform vec3 uEdge;
  ${MIRROR}
  vec3 capture(sampler2D t, vec2 uv) { uv = clamp(uv, 0.0, 1.0); return texture(t, vec2(uv.x, 1.0 - uv.y)).rgb; }
  void main() {
    float w = uWipe;
    vec3 a = capture(uA, vec2(vUv.x, vUv.y - w * 0.12)) * (1.0 - 0.62 * w);
    vec3 b = capture(uB, vec2(vUv.x, vUv.y + (1.0 - w) * 0.10));
    vec3 col = mix(a, b, step(vUv.y, w));
    float moving = step(0.002, w) * step(w, 0.998);
    col += uEdge * (exp(-abs(vUv.y - w) * 140.0) * 1.1 + exp(-abs(vUv.y - w) * 40.0) * 0.16) * moving;
    vec3 n = normalize(vN); vec3 v = normalize(vV); vec3 r = reflect(-v, n);
    float band = (1.0 - smoothstep(0.0, 0.2, abs(r.x * 0.85 + r.y * 0.5 - 0.18))) * 0.06;
    float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.35;
    color = mirrored(col + band + fres);
  }`;

// The sky: deep violet-black, a band of light on the horizon and a glow
// behind the phone, both in the chapter's light.
const SKY_VERTEX = /* glsl */ `#version 300 es
  in vec2 position; in vec2 uv; out vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }`;

const SKY_FRAGMENT = /* glsl */ `#version 300 es
  precision highp float;
  in vec2 vUv; out vec4 color;
  uniform vec3 uTint; uniform vec2 uPhone; uniform float uAspect; uniform float uHorizon; uniform float uReveal; uniform float uGlow; uniform float uTime; uniform float uEnergy; uniform float uSpeed;
  float line(float dy) { return exp(-abs(dy) * 520.0) * 0.9 + exp(-abs(dy) * 46.0) * 0.16; }
  void main() {
    vec3 base = vec3(0.031, 0.027, 0.067);
    float above = smoothstep(uHorizon - 0.02, uHorizon + 0.5, vUv.y);
    vec3 col = base * (0.75 + 0.5 * above);
    float d = vUv.y - uHorizon;
    float band = exp(-abs(d) * (d > 0.0 ? 7.0 : 16.0));
    col += uTint * band * 0.30 * uReveal;
    col += vec3(0.36, 0.88, 0.90) * exp(-abs(d) * 90.0) * 0.16 * uReveal;
    // The horizon speaks: two voice lines, loudest under the phone.
    float x = (vUv.x - uPhone.x) * uAspect;
    float env = exp(-x * x * 0.55);
    float amp = (0.008 + 0.05 * uEnergy) * env;
    float w1 = sin(x * 9.0 + uTime * 1.6) * 0.5 + sin(x * 21.0 - uTime * 2.7) * 0.3 + sin(x * 43.0 + uTime * 4.1) * 0.2;
    float w2 = sin(x * 7.0 - uTime * 1.1) * 0.55 + sin(x * 17.0 + uTime * 2.2) * 0.3 + sin(x * 37.0 - uTime * 3.3) * 0.15;
    float near = 0.16 + 0.84 * exp(-x * x * 0.4);
    col += mix(uTint, vec3(1.0), 0.45) * line(d - 0.004 - w1 * amp) * uReveal * 0.85 * near;
    col += vec3(0.36, 0.88, 0.90) * line(d - 0.004 - w2 * amp * 0.7) * uReveal * 0.5 * near;
    vec2 q = (vUv - uPhone) * vec2(uAspect, 1.0);
    col += uTint * exp(-dot(q, q) * 5.5) * 0.34 * uGlow;
    col += vec3(1.0, 0.86, 1.0) * exp(-dot(q, q) * 30.0) * 0.05 * uGlow;
    // Arrival: light runs along the horizon and a ring opens around the phone.
    float flash = exp(-pow((uReveal - 0.5) / 0.2, 2.0));
    col += vec3(0.85, 0.75, 1.0) * exp(-abs(d) * 26.0) * flash * 0.7;
    float ring = exp(-pow((length(q) - uReveal * 1.25) * 9.0, 2.0)) * (1.0 - uReveal) * 1.4;
    col += mix(uTint, vec3(1.0), 0.3) * ring;
    // Speed: the sky brightens ahead while the visitor flies.
    col += uTint * uSpeed * exp(-dot(q * vec2(0.5, 1.2), q * vec2(0.5, 1.2)) * 1.4) * 0.22;
    vec2 c = vUv - 0.5;
    col *= 1.0 - dot(c, c) * 0.75;
    color = vec4(col, 1.0);
  }`;

// The sound floor: points on a swelling sea; a voice's rings travel outward
// from under the phone. Additive, drawn before the phone (all of it that is
// on screen lies beyond the phone).
const FLOOR_VERTEX = /* glsl */ `#version 300 es
  in vec3 position;
  uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
  uniform float uTime; uniform float uTravel; uniform float uEnergy; uniform float uPx; uniform float uReveal; uniform vec3 uTint; uniform vec2 uPool;
  out vec4 vColor;
  const float DEPTH = ${FLOOR_DEPTH.toFixed(1)};
  void main() {
    float d = mod(position.z - uTravel, DEPTH);
    vec3 p = vec3(position.x, 0.0, 1.5 - d);
    float r = length(p.xz - uPool);
    float voice = sin(r * 2.1 - uTime * 2.6) * exp(-r * 0.075) * (0.06 + 0.32 * uEnergy);
    float swell = sin(p.x * 0.33 + uTime * 0.5) * 0.09 + sin(p.z * 0.27 - uTime * 0.7 + p.x * 0.11) * 0.11;
    float h = voice + swell;
    p.y = ${FLOOR_Y.toFixed(2)} + h;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float dist = -mv.z;
    float crest = smoothstep(0.03, 0.27, h);
    float pool = exp(-r * r * 0.4);
    gl_PointSize = uPx * (1.0 + crest * 1.6 + pool * 0.9) * 21.0 / dist;
    float fog = exp(-dist * 0.04);
    float edge = smoothstep(0.0, 3.0, d) * (1.0 - smoothstep(DEPTH - 12.0, DEPTH, d));
    float arrive = smoothstep(0.0, 1.0, uReveal * 1.6 - r * 0.03);
    vec3 c = mix(uTint * 0.85 + vec3(0.10, 0.04, 0.2), vec3(0.36, 0.88, 0.90), crest * 0.75);
    c += mix(uTint, vec3(1.0, 0.92, 1.0), 0.45) * pool * 1.1;
    vColor = vec4(c * (0.62 + crest * 1.5 + pool * 0.8) * fog * edge * arrive, 1.0);
  }`;

const POINT_FRAGMENT = /* glsl */ `#version 300 es
  precision highp float;
  in vec4 vColor; out vec4 color;
  void main() {
    float a = smoothstep(0.5, 0.12, length(gl_PointCoord - 0.5));
    color = vec4(vColor.rgb * a, 1.0);
  }`;

const LINE_FRAGMENT = /* glsl */ `#version 300 es
  precision highp float;
  in vec4 vColor; out vec4 color;
  void main() { color = vec4(vColor.rgb, 1.0); }`;

// Dust in the air: it streams past as the visitor flies.
const DUST_VERTEX = /* glsl */ `#version 300 es
  in vec3 position; in float seed; in float tail;
  uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
  uniform float uTime; uniform float uTravel; uniform float uPx; uniform float uReveal; uniform vec3 uTint; uniform float uStreak;
  out vec4 vColor;
  const float DEPTH = ${FLOOR_DEPTH.toFixed(1)};
  void main() {
    float d = mod(position.z - uTravel * 1.5 - uTime * (0.15 + seed * 0.3), DEPTH);
    vec3 p = vec3(position.x + sin(uTime * 0.2 + seed * 40.0) * 0.3, position.y + sin(uTime * 0.31 + seed * 17.0) * 0.2, 4.0 - d - tail * uStreak * (0.6 + seed));
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float dist = -mv.z;
    gl_PointSize = uPx * (1.0 + seed * 2.4) * 17.0 / dist;
    float tw = 0.55 + 0.45 * sin(uTime * (1.0 + seed * 2.0) + seed * 90.0);
    float edge = smoothstep(0.0, 4.0, d) * (1.0 - smoothstep(DEPTH - 14.0, DEPTH, d));
    vec3 c = mix(uTint, vec3(0.85, 0.75, 1.0), seed);
    vColor = vec4(c * tw * edge * exp(-dist * 0.03) * 1.25 * uReveal * (1.0 - tail) * (1.0 + uStreak * 0.2), 1.0);
  }`;

// Orbit rings: a faint full circle with a bright head and a fading tail.
const RING_VERTEX = /* glsl */ `#version 300 es
  in vec2 ring;
  uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
  uniform float uRadius; uniform float uPhase; uniform float uWidth;
  out float vHead; out float vAngle; out vec4 vClip;
  void main() {
    float turn = ring.x;
    float head = fract(turn - uPhase);
    vHead = head; vAngle = turn;
    float a = turn * 6.28318530718;
    float w = uWidth * (0.5 + 2.2 * pow(head, 10.0));
    float r = uRadius + ring.y * w;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(cos(a) * r, 0.0, sin(a) * r, 1.0);
    vClip = gl_Position;
  }`;

const RING_FRAGMENT = /* glsl */ `#version 300 es
  precision highp float;
  in float vHead; in float vAngle; in vec4 vClip; out vec4 color;
  uniform vec3 uTint; uniform float uStrength; uniform float uDash; uniform vec4 uCover; uniform float uNear; uniform float uAspect;
  void main() {
    // A ring never draws across the phone's screen: where it passes in front
    // of the phone it fades out, so the app stays readable.
    vec2 q = abs((vClip.xy / vClip.w * 0.5 + 0.5 - uCover.xy) * vec2(uAspect, 1.0));
    float over = (1.0 - smoothstep(uCover.z, uCover.z * 1.35, q.x)) * (1.0 - smoothstep(uCover.w, uCover.w * 1.15, q.y));
    float clear = 1.0 - over * step(vClip.w, uNear);
    float tail = pow(vHead, 5.0);
    float dash = mix(1.0, step(0.5, fract(vAngle * 90.0)), uDash);
    vec3 c = mix(uTint, vec3(0.36, 0.88, 0.90), 0.35) * (0.17 * dash + tail * 1.25) + vec3(1.0) * pow(vHead, 40.0) * 0.9;
    color = vec4(c * uStrength * clear, 1.0);
  }`;

const linear = (color: Rgb): number[] => color.map((channel) => Math.pow(channel, 2.2));
const LILAC_TITANIUM: Rgb = [0xb3 / 255, 0xa2 / 255, 0xcf / 255];

/** The finale's row: one phone per tab, in the dock's order, the lead in the middle. */
type Slot = { x: number; y: number; z: number; ry: number; rz: number; s: number };
const FAN_SPREAD = [-2, -1, 1, 2];
const FAN_DELAY = [0.1, 0.02, 0.06, 0.14];
/** The captures the row's other phones show, left to right (the lead shows the middle one). */
const FAN_CAPTURES = [0, 1, 3, 4];

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

export async function createSpatialEngine(
  canvas: HTMLCanvasElement,
  options: { captures: readonly string[]; dpr: number; floor: { columns: number; rows: number }; dust: number },
): Promise<SpatialEngine> {
  const sources = await Promise.all(
    options.captures.map(async (url): Promise<ImageBitmap | HTMLImageElement> => {
      const image = new Image();
      image.decoding = "async";
      image.src = url;
      await image.decode();
      try {
        return await createImageBitmap(image);
      } catch {
        return image;
      }
    }),
  );

  try {
    return await build(canvas, options, sources);
  } catch (error) {
    // Nothing half-made is left behind: the pictures are released and so is the context.
    for (const source of sources) if ("close" in source) source.close();
    (canvas.getContext("webgl2") as WebGL2RenderingContext | null)?.getExtension("WEBGL_lose_context")?.loseContext();
    throw error;
  }
}

async function build(
  canvas: HTMLCanvasElement,
  options: { captures: readonly string[]; dpr: number; floor: { columns: number; rows: number }; dust: number },
  sources: (ImageBitmap | HTMLImageElement)[],
): Promise<SpatialEngine> {
  let dpr = options.dpr;
  const renderer = new Renderer({
    canvas,
    dpr,
    alpha: false,
    antialias: true,
    powerPreference: "high-performance",
    webgl: 2,
  });
  const gl = renderer.gl;
  if (!renderer.isWebgl2) throw new Error("WebGL 2 unavailable");
  gl.clearColor(0.031, 0.027, 0.067, 1);
  canvas.style.width = "";
  canvas.style.height = "";

  const camera = new Camera(gl, { fov: FOV, near: 0.1, far: 80 });
  camera.position.set(0, 0, CAMERA_Z);
  camera.rotation.x = PITCH;
  const scene = new Transform();

  const tint = { value: linear([0x7b / 255, 0x2f / 255, 0xf7 / 255]) };
  const glowTint = { value: [0.48, 0.18, 0.97] };
  const uTime = { value: 0 };
  const uTravel = { value: 0 };
  const uReveal = { value: 0 };
  const uPx = { value: 1 };
  const uEnergy = { value: 0 };
  const uSpeed = { value: 0 };
  const uPool = { value: [0, 0] };
  const solid = { value: 0 };
  const mirror = { value: 1 };

  const programs: Program[] = [];
  const geometries: Geometry[] = [];
  const additive = (program: Program) => {
    program.setBlendFunc(gl.ONE, gl.ONE);
    programs.push(program);
    return program;
  };

  // Sky.
  const skyUniforms = {
    uTint: glowTint,
    uPhone: { value: [0.5, 0.5] },
    uAspect: { value: 1 },
    uHorizon: { value: 0.5 - Math.tan(PITCH) / Math.tan((FOV * DEG) / 2) / 2 },
    uReveal,
    uGlow: { value: 1 },
    uTime,
    uEnergy,
    uSpeed,
  };
  const skyGeometry = new Triangle(gl);
  geometries.push(skyGeometry);
  const skyProgram = new Program(gl, { vertex: SKY_VERTEX, fragment: SKY_FRAGMENT, uniforms: skyUniforms, depthTest: false, depthWrite: false });
  programs.push(skyProgram);
  new Mesh(gl, { geometry: skyGeometry, program: skyProgram }).setParent(scene);
  await nextFrame();

  // The phone's reflection: a mirrored copy under the floor's plane, drawn
  // before the floor so the points lie over it.
  const mirrorRoot = new Transform();
  mirrorRoot.position.y = 2 * FLOOR_Y;
  mirrorRoot.scale.y = -1;
  mirrorRoot.setParent(scene);

  // Sound floor.
  const { columns, rows } = options.floor;
  const floorPosition = new Float32Array(columns * rows * 3);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const at = (row * columns + column) * 3;
      floorPosition[at] = (column / (columns - 1) - 0.5) * 46 + (row % 2) * (23 / columns);
      floorPosition[at + 2] = (row / rows) * FLOOR_DEPTH;
    }
  }
  const floorGeometry = new Geometry(gl, { position: { size: 3, data: floorPosition } });
  geometries.push(floorGeometry);
  const floorProgram = additive(
    new Program(gl, {
      vertex: FLOOR_VERTEX,
      fragment: POINT_FRAGMENT,
      uniforms: { uTime, uTravel, uEnergy, uPx, uReveal, uTint: glowTint, uPool },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  new Mesh(gl, { mode: gl.POINTS, geometry: floorGeometry, program: floorProgram }).setParent(scene);
  await nextFrame();

  // The phone and its rings share one origin, raised to the camera's line of sight.
  const origin = new Transform();
  origin.position.y = ORIGIN_Y;
  origin.setParent(scene);
  const phone = new Transform();
  phone.setParent(origin);

  const frameProgram = new Program(gl, {
    vertex: VERTEX_SOLID,
    fragment: FRAME_FRAGMENT,
    cullFace: false,
    uniforms: { uTint: tint, uBase: { value: linear(LILAC_TITANIUM) }, uMirror: solid },
  });
  await nextFrame();
  const glassProgram = new Program(gl, { vertex: VERTEX_SOLID, fragment: GLASS_FRAGMENT, cullFace: false, uniforms: { uTint: tint, uMirror: solid } });
  // The same materials for the reflection in the floor: blended, fading out.
  const frameMirror = new Program(gl, {
    vertex: VERTEX_SOLID,
    fragment: FRAME_FRAGMENT,
    cullFace: false,
    transparent: true,
    uniforms: { uTint: tint, uBase: { value: linear(LILAC_TITANIUM) }, uMirror: mirror },
  });
  const glassMirror = new Program(gl, { vertex: VERTEX_SOLID, fragment: GLASS_FRAGMENT, cullFace: false, transparent: true, uniforms: { uTint: tint, uMirror: mirror } });
  programs.push(frameProgram, glassProgram, frameMirror, glassMirror);

  const anisotropy = Math.min(8, renderer.parameters.maxAnisotropy ?? 0);
  const textures: Texture[] = [];
  for (const source of sources) {
    await nextFrame();
    const texture = new Texture(gl, {
      image: source as HTMLImageElement,
      flipY: false,
      generateMipmaps: true,
      minFilter: gl.LINEAR_MIPMAP_LINEAR,
      anisotropy,
    });
    texture.update(0);
    if ("close" in source) source.close();
    textures.push(texture);
  }
  await nextFrame();

  const body = slab(gl, W, H, RADIUS, THICKNESS, BEVEL);
  const keys = ([[0.2, 0.42], [0.32, 0.02]] as const).map(([height, y]) => [slab(gl, 0.06, height, 0.025, 0.045, 0.012, 4, 3), y] as const);
  const screen = screenGeometry(gl, SCREEN_W, SCREEN_H, RADIUS - BEZEL);
  geometries.push(body.walls, body.lids, ...keys.flatMap(([key]) => [key.walls, key.lids]), screen);

  type ScreenState = { a: Texture; b: Texture; wipe: number; edge: number[] };
  const screenUniforms = { uA: { value: textures[0] }, uB: { value: textures[0] }, uWipe: { value: 0 }, uEdge: { value: [0, 0, 0] }, uMirror: solid };
  const screenProgram = new Program(gl, { vertex: VERTEX, fragment: SCREEN_FRAGMENT, cullFace: false, uniforms: screenUniforms });
  const screenMirror = new Program(gl, {
    vertex: VERTEX,
    fragment: SCREEN_FRAGMENT,
    cullFace: false,
    transparent: true,
    uniforms: { ...screenUniforms, uMirror: mirror },
  });
  programs.push(screenProgram, screenMirror);

  function device(state: ScreenState, reflected = false) {
    const group = new Transform();
    const part = (mesh: Mesh) => {
      mesh.setParent(group);
      return mesh;
    };
    const frame = reflected ? frameMirror : frameProgram;
    part(new Mesh(gl, { geometry: body.walls, program: frame }));
    part(new Mesh(gl, { geometry: body.lids, program: reflected ? glassMirror : glassProgram }));
    for (const [key, y] of keys) {
      for (const geometry of [key.walls, key.lids]) {
        const mesh = part(new Mesh(gl, { geometry, program: frame }));
        mesh.rotation.y = Math.PI / 2;
        mesh.position.set(W / 2 - 0.012, y, 0);
      }
    }
    const glass = part(new Mesh(gl, { geometry: screen, program: reflected ? screenMirror : screenProgram }));
    glass.onBeforeRender(() => {
      screenUniforms.uA.value = state.a;
      screenUniforms.uB.value = state.b;
      screenUniforms.uWipe.value = state.wipe;
      screenUniforms.uEdge.value = state.edge;
    });
    glass.position.z = THICKNESS / 2 + 0.0015;
    return group;
  }

  const main: ScreenState = { a: textures[0], b: textures[0], wipe: 0, edge: [0, 0, 0] };
  device(main).setParent(phone);
  const reflection = device(main, true);
  reflection.setParent(mirrorRoot);
  const others = FAN_CAPTURES.map((capture) => {
    const texture = textures[capture] ?? textures[0];
    const group = device({ a: texture, b: texture, wipe: 0, edge: [0, 0, 0] });
    group.setParent(origin);
    group.visible = false;
    return group;
  });
  await nextFrame();

  // Rings.
  const SEGMENTS = 220;
  const ringData = new Float32Array((SEGMENTS + 1) * 4);
  for (let i = 0; i <= SEGMENTS; i++) ringData.set([i / SEGMENTS, -1, i / SEGMENTS, 1], i * 4);
  const ringGeometry = new Geometry(gl, { ring: { size: 2, data: ringData } });
  geometries.push(ringGeometry);
  const ringGroup = new Transform();
  ringGroup.setParent(origin);
  const uStrength = { value: 1 };
  const uCover = { value: [0.5, 0.5, 0, 0] };
  const uNear = { value: CAMERA_Z };
  const rings = (
    [
      { radius: 1.32, tiltX: 74, tiltZ: 12, speed: 0.11, width: 0.007, dash: 0 },
      { radius: 1.62, tiltX: 62, tiltZ: -24, speed: -0.07, width: 0.006, dash: 1 },
      { radius: 2.02, tiltX: 82, tiltZ: 6, speed: 0.045, width: 0.005, dash: 0 },
    ] as const
  ).map((ring, index) => {
    const uniforms = {
      uRadius: { value: ring.radius },
      uPhase: { value: 0 },
      uWidth: { value: ring.width },
      uTint: glowTint,
      uStrength,
      uDash: { value: ring.dash },
      uCover,
      uNear,
      uAspect: skyUniforms.uAspect,
    };
    const program = additive(
      new Program(gl, { vertex: RING_VERTEX, fragment: RING_FRAGMENT, uniforms, transparent: true, cullFace: false, depthTest: true, depthWrite: false }),
    );
    const mesh = new Mesh(gl, { mode: gl.TRIANGLE_STRIP, geometry: ringGeometry, program });
    mesh.rotation.set((90 - ring.tiltX) * DEG, 0, ring.tiltZ * DEG);
    mesh.setParent(ringGroup);
    return { ...ring, uniforms, mesh, index };
  });

  // Dust.
  const dustPosition = new Float32Array(options.dust * 3);
  const dustSeed = new Float32Array(options.dust);
  let random = 7;
  const next = () => ((random = (random * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < options.dust; i++) {
    dustPosition.set([(next() - 0.5) * 30, -0.9 + next() * 7, next() * FLOOR_DEPTH], i * 3);
    dustSeed[i] = next();
  }
  const dustGeometry = new Geometry(gl, {
    position: { size: 3, data: dustPosition },
    seed: { size: 1, data: dustSeed },
    tail: { size: 1, data: new Float32Array(options.dust) },
  });
  // The same dust as line segments: at speed each mote draws a streak behind it.
  const streakPosition = new Float32Array(options.dust * 6);
  const streakSeed = new Float32Array(options.dust * 2);
  const streakTail = new Float32Array(options.dust * 2);
  for (let i = 0; i < options.dust; i++) {
    streakPosition.set(dustPosition.subarray(i * 3, i * 3 + 3), i * 6);
    streakPosition.set(dustPosition.subarray(i * 3, i * 3 + 3), i * 6 + 3);
    streakSeed[i * 2] = streakSeed[i * 2 + 1] = dustSeed[i];
    streakTail[i * 2 + 1] = 1;
  }
  const streakGeometry = new Geometry(gl, {
    position: { size: 3, data: streakPosition },
    seed: { size: 1, data: streakSeed },
    tail: { size: 1, data: streakTail },
  });
  const uStreak = { value: 0 };
  geometries.push(dustGeometry, streakGeometry);
  const dustProgram = additive(
    new Program(gl, {
      vertex: DUST_VERTEX,
      fragment: POINT_FRAGMENT,
      uniforms: { uTime, uTravel, uPx, uReveal, uTint: glowTint, uStreak },
      transparent: true,
      depthTest: true,
      depthWrite: false,
    }),
  );
  new Mesh(gl, { mode: gl.POINTS, geometry: dustGeometry, program: dustProgram }).setParent(scene);
  const streakProgram = additive(
    new Program(gl, {
      vertex: DUST_VERTEX,
      fragment: LINE_FRAGMENT,
      uniforms: { uTime, uTravel, uPx, uReveal, uTint: glowTint, uStreak },
      transparent: true,
      depthTest: true,
      depthWrite: false,
    }),
  );
  const streaks = new Mesh(gl, { mode: gl.LINES, geometry: streakGeometry, program: streakProgram });
  streaks.setParent(scene);

  let disposed = false;
  let width = 1;
  let height = 1;
  let halfWidth = 1;

  function resize(nextDpr?: number) {
    if (disposed) return;
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    // A resize event that changes nothing (a phone's address bar) keeps the buffer.
    if (!nextDpr && w === width && h === height) return;
    if (nextDpr) dpr = nextDpr;
    width = w;
    height = h;
    renderer.dpr = dpr;
    renderer.setSize(width, height);
    canvas.style.width = "";
    canvas.style.height = "";
    camera.perspective({ fov: FOV, aspect: width / height });
    halfWidth = Math.tan((FOV * DEG) / 2) * CAMERA_Z * (width / height);
    skyUniforms.uAspect.value = width / height;
    uPx.value = dpr * (height / 900);
  }

  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const scratch = new Vec3();
  const normalScratch = new Vec3();

  function place(group: Transform, slot: Slot, t: number, from: Slot) {
    group.position.set(lerp(from.x, slot.x, t), lerp(from.y, slot.y, t), lerp(from.z, slot.z, t));
    group.rotation.set(0, lerp(from.ry, slot.ry, t) * DEG, lerp(from.rz, slot.rz, t) * DEG);
    const scale = lerp(from.s, slot.s, t);
    group.scale.set(scale, scale, scale);
  }

  function draw(frame: SpatialFrame) {
    if (disposed) return;
    const p = frame.phone;
    uTime.value = frame.time;
    uTravel.value = frame.travel;
    uReveal.value = frame.reveal;
    uEnergy.value = frame.energy;
    uSpeed.value = frame.speed;
    uStreak.value = frame.speed * 9;
    streaks.visible = frame.speed > 0.02;
    camera.perspective({ fov: FOV + frame.speed * 7, aspect: width / height });
    tint.value = linear(frame.tint);
    glowTint.value = [frame.tint[0], frame.tint[1], frame.tint[2]];

    camera.position.set(frame.pointerX * 0.16, frame.pointerY * 0.1, CAMERA_Z);

    phone.position.set(p.x, p.y, p.z);
    phone.rotation.set((p.rx - frame.pointerY * 3) * DEG, (p.ry + frame.pointerX * 5) * DEG, p.rz * DEG);
    phone.scale.set(p.scale, p.scale, p.scale);
    main.a = textures[frame.from] ?? textures[0];
    main.b = textures[frame.to] ?? textures[0];
    main.wipe = frame.wipe;
    main.edge = [frame.tint[0] * 1.2, frame.tint[1] * 1.2, frame.tint[2] * 1.2];

    // The finale: this phone settles in the middle of a row, the others come
    // out from behind it to their places, the outer ones later.
    const k = frame.fan;
    const row = Math.min(1, halfWidth / 2.6);
    const lead = ease(Math.min(1, k / 0.6));
    const turned = ((p.ry % 360) + 360) % 360;
    const at: Slot = { x: p.x, y: p.y, z: p.z, ry: turned > 180 ? turned - 360 : turned, rz: p.rz, s: p.scale };
    const centre: Slot = { x: 0, y: -0.74, z: 0.15, ry: 0, rz: 0, s: 0.62 * row };
    if (k > 0) place(phone, centre, lead, at);
    others.forEach((group, index) => {
      const t = ease(Math.min(1, Math.max(0, (k - FAN_DELAY[index]) / 0.7)));
      group.visible = t > 0.001;
      if (!group.visible) return;
      const spread = FAN_SPREAD[index];
      const slot: Slot = {
        x: spread * 0.74 * row,
        y: -0.74 - Math.abs(spread) * 0.03,
        z: -Math.abs(spread) * 0.22,
        ry: -spread * 11,
        rz: -spread * 2.2,
        s: 0.56 * row,
      };
      place(group, slot, t, { x: lerp(at.x, centre.x, lead), y: lerp(at.y, centre.y, lead), z: lerp(at.z, centre.z, lead) - 0.3, ry: 0, rz: 0, s: lerp(at.s, centre.s, lead) * 0.96 });
    });

    reflection.position.set(phone.position.x, phone.position.y + ORIGIN_Y, phone.position.z);
    reflection.rotation.copy(phone.rotation);
    reflection.scale.copy(phone.scale);
    reflection.visible = k < 0.02;
    uPool.value = [phone.position.x, phone.position.z];

    ringGroup.position.copy(phone.position);
    const ringScale = phone.scale.x * (0.4 + 0.6 * frame.reveal);
    ringGroup.scale.set(ringScale, ringScale, ringScale);
    ringGroup.rotation.y = frame.time * 0.05;
    uStrength.value = frame.rings * frame.reveal;
    ringGroup.visible = uStrength.value > 0.004;
    for (const ring of rings) ring.uniforms.uPhase.value = frame.time * ring.speed + ring.index * 0.37;

    // The glow in the sky follows the phone.
    scratch.set(phone.position.x, phone.position.y + ORIGIN_Y, phone.position.z);
    camera.updateMatrixWorld();
    camera.project(scratch);
    skyUniforms.uPhone.value = [scratch.x * 0.5 + 0.5, scratch.y * 0.5 + 0.5];
    skyUniforms.uGlow.value = frame.reveal * (1 - 0.35 * k);
    // The phone's outline on screen, for the rings: half its size as a share of the view's height.
    const depth = CAMERA_Z - phone.position.z;
    const share = phone.scale.x / (2 * Math.tan((FOV * DEG) / 2) * depth);
    uCover.value = [skyUniforms.uPhone.value[0], skyUniforms.uPhone.value[1], W * 0.5 * share, H * 0.5 * share];
    uNear.value = depth;

    renderer.render({ scene, camera, sort: false, frustumCull: false });
  }

  function project(u: number, v: number) {
    scratch.set((u - 0.5) * SCREEN_W, (0.5 - v) * SCREEN_H, THICKNESS / 2);
    scratch.applyMatrix4(phone.worldMatrix);
    normalScratch.set(phone.worldMatrix[8], phone.worldMatrix[9], phone.worldMatrix[10]).normalize();
    const facing =
      normalScratch.x * (camera.position.x - scratch.x) + normalScratch.y * (camera.position.y - scratch.y) + normalScratch.z * (camera.position.z - scratch.z);
    const distance = Math.hypot(camera.position.x - scratch.x, camera.position.y - scratch.y, camera.position.z - scratch.z) || 1;
    camera.project(scratch);
    return { x: (scratch.x * 0.5 + 0.5) * width, y: (1 - (scratch.y * 0.5 + 0.5)) * height, facing: facing / distance };
  }

  resize();
  return {
    draw,
    resize,
    project,
    get halfWidth() {
      return halfWidth;
    },
    get dpr() {
      return dpr;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (!gl.isContextLost()) {
        geometries.forEach((geometry) => geometry.remove());
        programs.forEach((program) => program.remove());
        textures.forEach((texture) => gl.deleteTexture(texture.texture));
      }
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
