import { Camera, Geometry, Mesh, Program, Renderer, Texture, Transform, Vec3, type OGLRenderingContext } from "ogl";

import { BODY, BODY_WIDTH, slab } from "./device";
import type { Rgb } from "./light";
import type { Pose } from "./math";
import {
  BACK_FRAGMENT,
  DEVICE_VERTEX,
  FRAME_FRAGMENT,
  FRONT_FRAGMENT,
  HALO_FRAGMENT,
  HALO_VERTEX,
  HOLES,
  RIBBON_FRAGMENT,
  RIBBON_VERTEX,
  SHADOW_FRAGMENT,
  SHADOW_VERTEX,
} from "./shaders";
import { ScreenLibrary, loadBitmap, makeTexture, type ScreenName } from "./textures";

/**
 * One WebGL 2 canvas for the whole homepage: the phone, the light round its
 * edge, its shadow and the ribbon. World units are CSS pixels and z = 0 is the
 * page, so every pose is written in the pixels of the viewport and HTML parts
 * with the same perspective line up with the device. The engine draws exactly
 * the frame it is given; what moves and when is the acts' business.
 */

export type Point = [x: number, y: number];
export type Circle = { x: number; y: number; r: number };
/** A place on the screen a part has left: centre and half size as shares of
 *  the screen, how empty, and the columns its ground is taken from. */
export type Hole = { u: number; v: number; w: number; h: number; empty: number; from: number; to?: number };
export type RibbonShape = {
  /** Four points of one curve in viewport pixels, and how far strands spread from each. */
  curve: readonly Point[];
  spread: readonly Point[];
  swing: number;
  width: number;
  alpha: number;
  /** How much of it has been drawn, 0 to 1.1. */
  drawn?: number;
  waves?: number;
  /** Where its colours start and end across the page. */
  span: Point;
  fade?: readonly [number, number, number, number];
  /** Text it fades away from: centre, half size, how much. */
  hush?: readonly [x: number, y: number, w: number, h: number, amount: number];
  tone?: number;
  tint?: Rgb;
};
export type SceneFrame = {
  time: number;
  phone: Pose;
  phoneOn: boolean;
  screen: ScreenName;
  /** The screen a circle is opening, and that circle. */
  next: ScreenName;
  circle: Circle | null;
  /** The room: its colour, how much of it, the glow of a loud message. */
  ground: Rgb;
  flood: number;
  heat: number;
  shadow: number;
  holes: readonly Hole[];
  /** Whether the holes are on the screen the circle opens, not on the one it covers. */
  holesInNext: boolean;
  /** Rows of the screen that are left out: from which one on, and how many (shares). Holes below them are given where they are seen. */
  gap?: { from: number; share: number };
  press: number;
  button: Point;
  /** The strip of light: where its head is, and how bright. */
  run: number;
  light: number;
  ribbon: RibbonShape | null;
};

const DEG = Math.PI / 180;
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const at = (x: number, y: number, z: number) => [...IDENTITY.slice(0, 12), x, y, z, 1];
const LOGO = "/logos/yo-voice-symbol.png";
const RIBBON_SEGMENTS = 150;
/** Strands from the back to the front. */
const STRANDS = [-5, 5, -4, 4, -2, 2, -1, 1, -3, 3, 0];

export class SceneEngine {
  readonly screens: ScreenLibrary;
  /** Set when something changed that no frame has shown yet. */
  dirty = true;

  private readonly renderer: Renderer;
  private readonly gl: OGLRenderingContext;
  private readonly camera: Camera;
  private readonly scene = new Transform();
  private readonly phone = new Transform();
  private readonly shared = {
    uGround: { value: [0, 0, 0] as number[] },
    uFlood: { value: 0 },
    uHeat: { value: 0 },
    uRun: { value: 0 },
    uLight: { value: 0 },
  };
  private readonly glass = {
    tA: { value: null as Texture | null },
    tB: { value: null as Texture | null },
    uCircle: { value: [0, 0, 0, 0] },
    uPixels: { value: 1 },
    uHole: { value: new Array<number>(HOLES * 4).fill(0) },
    uFill: { value: new Array<number>(HOLES * 3).fill(0) },
    uHolesIn: { value: 0 },
    uGap: { value: [0, 0] },
    uPress: { value: 0 },
    uButton: { value: [0.5, 0.5] },
  };
  private halo!: Mesh;
  private shadows: Mesh[] = [];
  private ribbon!: Mesh;
  private width = 1;
  private height = 1;
  private eye = 2600;
  private readonly point = new Vec3();

  private constructor(canvas: HTMLCanvasElement, dpr: number, captureWidth: number) {
    this.renderer = new Renderer({ canvas, dpr, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
    this.gl = this.renderer.gl;
    if (!this.renderer.isWebgl2) throw new Error("This scene needs WebGL 2.");
    this.gl.clearColor(0, 0, 0, 0);
    this.camera = new Camera(this.gl, {});
    this.screens = new ScreenLibrary(this.gl, captureWidth, () => {
      this.dirty = true;
    });
  }

  static async create(canvas: HTMLCanvasElement, options: { dpr: number; captureWidth: number; first: ScreenName }): Promise<SceneEngine> {
    const engine = new SceneEngine(canvas, options.dpr, options.captureWidth);
    try {
      const [logo] = await Promise.all([loadBitmap(LOGO), engine.screens.load(options.first)]);
      engine.build(makeTexture(engine.gl, logo));
      engine.glass.tA.value = engine.screens.get(options.first) ?? null;
      return engine;
    } catch (error) {
      engine.dispose();
      throw error;
    }
  }

  get dpr() {
    return this.renderer.dpr;
  }

  resize(width: number, height: number, eye: number, dpr = this.renderer.dpr) {
    this.width = width;
    this.height = height;
    this.eye = eye;
    this.renderer.dpr = dpr;
    this.renderer.setSize(width, height);
    // The canvas is sized by the stylesheet.
    this.gl.canvas.style.width = "";
    this.gl.canvas.style.height = "";
    this.camera.perspective({ fov: (2 * Math.atan(height / 2 / eye)) / DEG, aspect: width / height, near: eye * 0.08, far: eye * 2.7 });
    this.camera.position.set(0, 0, eye);
    this.dirty = true;
  }

  place(pose: Pose) {
    const { phone } = this;
    phone.position.set(pose.x - this.width / 2, this.height / 2 - pose.y, 0);
    phone.scale.set(pose.h);
    phone.rotation.order = "YXZ";
    phone.rotation.set(pose.rx * DEG, pose.ry * DEG, pose.rz * DEG);
    phone.updateMatrixWorld(true);
  }

  /** A place on the screen (shares from its top left) in viewport pixels. */
  project(u: number, v: number): Point {
    const { point } = this;
    point.set((u - 0.5) * BODY.screenWidth, (0.5 - v) * BODY.screenHeight, BODY.thickness / 2).applyMatrix4(this.phone.worldMatrix);
    const k = this.eye / (this.eye - point.z);
    return [this.width / 2 + point.x * k, this.height / 2 - point.y * k];
  }

  draw(frame: SceneFrame) {
    const { shared, glass, height } = this;
    const { phone, flood } = frame;
    this.place(phone);
    this.phone.visible = frame.phoneOn;

    shared.uGround.value = [...frame.ground];
    shared.uFlood.value = flood;
    shared.uHeat.value = frame.heat;
    shared.uRun.value = frame.run;
    shared.uLight.value = frame.light;

    const now = this.screens.get(frame.screen);
    if (now) glass.tA.value = now;
    glass.tB.value = this.screens.get(frame.next) ?? glass.tA.value;
    this.screens.sweep([glass.tA.value, glass.tB.value]);
    glass.uPixels.value = this.renderer.dpr;
    const { circle } = frame;
    glass.uHolesIn.value = circle && frame.holesInNext ? 1 : 0;
    glass.uCircle.value = circle ? [circle.x, height - circle.y, circle.r, 1] : [0, 0, 0, 0];
    for (let i = 0; i < HOLES; i++) {
      const hole = frame.holes[i];
      const { uHole, uFill } = glass;
      uFill.value[i * 3] = hole ? hole.empty : 0;
      if (!hole) continue;
      uFill.value[i * 3 + 1] = hole.from;
      uFill.value[i * 3 + 2] = hole.to ?? hole.from;
      uHole.value[i * 4] = hole.u;
      uHole.value[i * 4 + 1] = hole.v;
      uHole.value[i * 4 + 2] = hole.w;
      uHole.value[i * 4 + 3] = hole.h;
    }
    glass.uGap.value = frame.gap && now ? [frame.gap.from, frame.gap.share] : [0, 0];
    glass.uPress.value = frame.press;
    glass.uButton.value = frame.button;

    this.halo.visible = frame.light > 0.01 && flood < 0.6;
    this.drawShadows(frame);
    this.drawRibbon(frame);
    this.renderer.render({ scene: this.scene, camera: this.camera, sort: false, frustumCull: false });
    this.dirty = false;
  }

  dispose() {
    this.screens.dispose();
    // Browsers keep only so many contexts; give this one back now.
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  private drawShadows({ phone, phoneOn, shadow, flood }: SceneFrame) {
    const turn = Math.abs(Math.cos(phone.ry * DEG));
    const wide = phone.h * (BODY_WIDTH * turn + BODY.thickness * Math.sqrt(1 - turn * turn));
    const x = phone.x - this.width / 2;
    const y = this.height / 2 - phone.y;
    // One wide and soft, one close and firm.
    const layers = [
      { rect: [x + phone.h * 0.055, y - phone.h * 0.085, wide * 0.96, phone.h * 0.93], blur: 0.11, alpha: 0.62, depth: -0.1 },
      { rect: [x + phone.h * 0.014, y - phone.h * 0.02, wide * 0.99, phone.h * 0.985], blur: 0.024, alpha: 0.55, depth: -0.03 },
    ];
    this.shadows.forEach((mesh, i) => {
      const layer = layers[i];
      const { uniforms } = mesh.program;
      mesh.visible = phoneOn && shadow > 0.01;
      uniforms.uRect.value = layer.rect;
      uniforms.uBlur.value = phone.h * layer.blur;
      uniforms.uAlpha.value = shadow * layer.alpha;
      uniforms.uDepth.value = phone.h * layer.depth;
      uniforms.uTurn.value = phone.rz * DEG;
      uniforms.uColor.value = [0.1 - 0.02 * flood, 0.012, 0.07];
    });
  }

  private drawRibbon({ ribbon, time }: SceneFrame) {
    this.ribbon.visible = !!ribbon && ribbon.alpha > 0.004;
    if (!ribbon || !this.ribbon.visible) return;
    const { uniforms } = this.ribbon.program;
    const halfW = this.width / 2;
    const halfH = this.height / 2;
    uniforms.uCurve.value = ribbon.curve.flatMap(([x, y]) => [x - halfW, halfH - y]);
    uniforms.uSpread.value = ribbon.spread.flatMap(([x, y]) => [x, -y]);
    uniforms.uTime.value = time;
    uniforms.uSwing.value = ribbon.swing;
    uniforms.uWidth.value = ribbon.width;
    uniforms.uAlpha.value = ribbon.alpha;
    uniforms.uDrawn.value = ribbon.drawn ?? 1.1;
    uniforms.uWaves.value = ribbon.waves ?? 9;
    uniforms.uDepth.value = this.eye * -0.1;
    uniforms.uTone.value = ribbon.tone ?? 0;
    uniforms.uTint.value = [...(ribbon.tint ?? [1, 1, 1])];
    uniforms.uSpan.value = ribbon.span.map((x) => x - halfW);
    uniforms.uFade.value = (ribbon.fade ?? [-9e4, -8e4, 8e4, 9e4]).map((x) => x - halfW);
    const { hush } = ribbon;
    uniforms.uHush.value = hush ? [hush[0] - halfW, halfH - hush[1], hush[2], hush[3]] : [0, 0, 0, 0];
    uniforms.uHushed.value = hush ? hush[4] : 0;
  }

  private build(logo: Texture) {
    const { gl, phone, shared } = this;
    // Shadows, the light's spill and the ribbon are laid over the page (premultiplied).
    const flat = (vertex: string, fragment: string, uniforms: Record<string, { value: unknown }>) => {
      const program = new Program(gl, { vertex, fragment, uniforms, transparent: true, depthTest: false, depthWrite: false, cullFace: false });
      program.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      return program;
    };
    const quad = new Geometry(gl, {
      position: { size: 3, data: new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]) },
      index: { data: new Uint16Array([0, 1, 2, 2, 1, 3]) },
    });

    this.ribbon = new Mesh(gl, {
      geometry: ribbonGeometry(gl),
      program: flat(RIBBON_VERTEX, RIBBON_FRAGMENT, {
        uCurve: { value: new Array(8).fill(0) },
        uSpread: { value: new Array(8).fill(0) },
        uTime: { value: 0 },
        uSwing: { value: 0 },
        uWidth: { value: 6 },
        uDepth: { value: -260 },
        uDrawn: { value: 1.1 },
        uWaves: { value: 9 },
        uAlpha: { value: 1 },
        uTone: { value: 0 },
        uTint: { value: [1, 1, 1] },
        uFade: { value: [0, 0, 0, 0] },
        uSpan: { value: [0, 1] },
        uHush: { value: [0, 0, 0, 0] },
        uHushed: { value: 0 },
      }),
      frustumCulled: false,
    });
    this.shadows = [0, 1].map(
      () =>
        new Mesh(gl, {
          geometry: quad,
          program: flat(SHADOW_VERTEX, SHADOW_FRAGMENT, {
            uRect: { value: [0, 0, 1, 1] },
            uBlur: { value: 60 },
            uDepth: { value: -100 },
            uTurn: { value: 0 },
            uAlpha: { value: 0 },
            uColor: { value: [0, 0, 0] },
          }),
          frustumCulled: false,
        }),
    );

    // Transforms draw in the order they are added: ribbon, shadows, device.
    this.ribbon.setParent(this.scene);
    for (const shadow of this.shadows) shadow.setParent(this.scene);
    phone.setParent(this.scene);
    this.halo = new Mesh(gl, { geometry: quad, program: flat(HALO_VERTEX, HALO_FRAGMENT, { uRun: shared.uRun, uLight: shared.uLight }), frustumCulled: false });
    this.halo.setParent(phone);

    const add = (geometry: Geometry, fragment: string, uniforms: Record<string, { value: unknown }>, local = IDENTITY) => {
      const program = new Program(gl, { vertex: DEVICE_VERTEX, fragment, uniforms: { ...shared, uLocal: { value: local }, ...uniforms }, cullFace: gl.BACK });
      new Mesh(gl, { geometry, program, frustumCulled: false }).setParent(phone);
    };
    const kind = (value: number) => ({ uKind: { value } });

    // The keys: power on the right, two for volume and the action key on the left.
    const side = BODY_WIDTH / 2 + 0.0005;
    for (const [length, x, y] of [
      [0.105, side, 0.145],
      [0.066, -side, 0.185],
      [0.066, -side, 0.105],
      [0.034, -side, 0.262],
    ]) {
      const key = slab(gl, { w: 0.01, h: length, r: 0.0045, thickness: 0.017, bevel: 0.003 }, { segments: 5, steps: 4, exponent: 2 });
      add(key.walls, FRAME_FRAGMENT, kind(1), at(x, y, 0));
      add(key.front, FRAME_FRAGMENT, kind(1), at(x, y, 0));
    }

    const body = slab(gl, { w: BODY_WIDTH, h: BODY.height, r: BODY.radius, thickness: BODY.thickness, bevel: BODY.bevel });
    add(body.walls, FRAME_FRAGMENT, kind(0));
    add(body.front, FRONT_FRAGMENT, this.glass);
    const mark = { tLogo: { value: logo } };
    add(body.back, BACK_FRAGMENT, { ...mark, ...kind(0), uLens: { value: [0, 0] } });

    // The camera plate and its two lenses; seen from behind it sits upper left.
    const cx = BODY_WIDTH / 2 - 0.1;
    const cy = 0.5 - 0.108;
    const z = -BODY.thickness / 2;
    const plate = slab(gl, { w: 0.158, h: 0.172, r: 0.052, thickness: 0.014, bevel: 0.006 }, { segments: 12, steps: 6 });
    add(plate.walls, FRAME_FRAGMENT, kind(1), at(cx, cy, z - 0.002));
    add(plate.back, FRAME_FRAGMENT, kind(1), at(cx, cy, z - 0.002));
    const ring = slab(gl, { w: 0.066, h: 0.066, r: 0.033, thickness: 0.016, bevel: 0.003 }, { segments: 14, steps: 5, exponent: 2 });
    const lens = slab(gl, { w: 0.053, h: 0.053, r: 0.0265, thickness: 0.004, bevel: 0.001 }, { segments: 14, steps: 2, exponent: 2 });
    for (const [dx, dy] of [
      [0.033, 0.04],
      [-0.033, -0.036],
    ]) {
      add(ring.walls, FRAME_FRAGMENT, kind(1), at(cx + dx, cy + dy, z - 0.01));
      add(ring.back, FRAME_FRAGMENT, kind(1), at(cx + dx, cy + dy, z - 0.01));
      add(lens.back, BACK_FRAGMENT, { ...mark, ...kind(3), uLens: { value: [cx + dx, cy + dy] } }, at(cx + dx, cy + dy, z - 0.0185));
    }

    // ogl only warns when a graphics driver refuses a shader, and draws a hole. Without all of them the still page stays.
    this.scene.traverse((node) => {
      const program = (node as Mesh).program?.program;
      if (program && !gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("A shader did not link.");
    });
  }
}

function ribbonGeometry(gl: OGLRenderingContext): Geometry {
  const position: number[] = [];
  const index: number[] = [];
  STRANDS.forEach((strand, k) => {
    const base = k * (RIBBON_SEGMENTS + 1) * 2;
    for (let i = 0; i <= RIBBON_SEGMENTS; i++) position.push(i / RIBBON_SEGMENTS, -1, strand, i / RIBBON_SEGMENTS, 1, strand);
    for (let i = 0; i < RIBBON_SEGMENTS; i++) {
      const a = base + i * 2;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  return new Geometry(gl, { position: { size: 3, data: new Float32Array(position) }, index: { data: new Uint16Array(index) } });
}
