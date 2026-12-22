import { signals, type Moment } from "@/lib/pulse";

import { ChatsAct } from "./acts/chats";
import { GetAct } from "./acts/get";
import { AWAY, RecordAct } from "./acts/record";
import { ServersAct, TYPES, typeAt } from "./acts/servers";
import { StartAct } from "./acts/start";
import { Finder } from "./elements";
import { SceneEngine, type SceneFrame } from "./engine";
import { inOut5, poseAt, seg, type PoseKey } from "./math";
import { BODY } from "./device";
import { SPARE, px, py, type Act, type Now, type Page } from "./page";
import { nearer, pathOfThePhone, risingPhone, standing } from "./poses";
import { ribbon } from "./ribbons";
import type { ScreenName } from "./textures";
import { THREAD_GAP } from "../places";
import { Voice } from "./voice";

/** Sharpness steps down when frames take too long; after the last one the ribbon goes too. */
const SHARPNESS = [1.75, 1.25, 1];
/** Well over 1/30 s: a phone that saves power gives 30 frames a second, and misses a few, however little there is to draw. */
const SLOW_FRAME = 1000 / 22;
/** The light of the header's strip passes once every 3.2 seconds. Here it goes round the phone. */
const LAP = 3.2;
const LIGHT_AT_REST = 0.3;
const typeScreen = (index: number) => TYPES[Math.max(0, Math.min(TYPES.length - 1, index))];

/** The screens a place in the scroll needs, and the next ones. */
function screensAt(s: number, { record, chats, servers, end }: Page["at"]): ScreenName[] {
  if (s < record - 0.6) return ["start", "mic", "record"];
  if (s < chats - 0.9) return ["mic", "record", "thread", "start"];
  if (s < servers - 0.6) return ["record", "thread", "live"];
  if (s < servers + 0.4) return ["thread", "live", typeScreen(0)];
  if (s < end + 0.2) {
    // Fetched in the quiet middle of a type, two ahead: never while the next colour opens.
    const i = typeAt(s - servers - 0.3);
    return [...new Set<ScreenName>([i < 1 ? "live" : typeScreen(i - 1), typeScreen(i), typeScreen(i + 1), typeScreen(i + 2)])];
  }
  return [typeScreen(4), "start"];
}
/** Where the scenes stand, from the stylesheet: known before the page is taken over. */
function placesOf(root: HTMLElement): Page["at"] {
  const style = getComputedStyle(root);
  const [record, chats, servers, show] = ["--at-how-it-works", "--at-chats", "--at-servers", "--show"].map((name) => Number.parseFloat(style.getPropertyValue(name)));
  return { record, chats, servers, end: show - 1 };
}

/**
 * Runs the moving page. One loop: read the scroll, work out where everything
 * is, let every act move its parts, draw the canvas. It stops by itself when
 * the tab is hidden, when ordinary sections cover the stage, and when motion
 * is paused and nothing scrolls.
 */
export class Director {
  private readonly find: Finder;
  private readonly acts: { start: StartAct; record: RecordAct; chats: ChatsAct; servers: ServersAct; get: GetAct };
  private readonly voice = new Voice();
  private readonly tilt = { x: 0, y: 0, toX: 0, toY: 0 };
  private readonly fired = new Map<string, boolean>();
  private page!: Page;
  private path: readonly PoseKey[] = [];
  /** Document positions in CSS pixels, read again whenever the page changes height. */
  private tops = { rules: 0, get: 0, end: 0 };

  private request = 0;
  /** Only between `start` and `stop` may anything be drawn. */
  private running = false;
  private last = 0;
  private time = 0;
  private s = 0;
  private run = LIGHT_AT_REST;
  private spins = false;
  private drew = -1;
  private jumped = true;

  private sharp = 0;
  private slow = 0;
  private plain = false;

  private constructor(
    private readonly root: HTMLElement,
    private readonly engine: SceneEngine,
    private readonly cap: number,
  ) {
    this.find = new Finder(root);
    this.acts = {
      start: new StartAct(this.find),
      record: new RecordAct(this.find),
      chats: new ChatsAct(this.find),
      servers: new ServersAct(this.find),
      get: new GetAct(this.find),
    };
  }

  /** Everything heavy happens here, while the still page is on screen. `s` is where the visitor will be, in screens. */
  static async create(root: HTMLElement, canvas: HTMLCanvasElement, s: number): Promise<Director> {
    // The phone's screen is about half as wide as a small window, drawn at no more than 1.75: more pixels would only be shrunk again.
    const captureWidth = innerWidth < 500 ? 640 : innerWidth < 1000 ? 828 : 1170;
    // A plain screen gets a little more than one pixel per pixel; a dense one never more than 1.75.
    const cap = Math.min(SHARPNESS[0], Math.max(devicePixelRatio, innerWidth > 2000 ? 1 : 1.5));
    const engine = await SceneEngine.create(canvas, { dpr: cap, captureWidth, first: screensAt(s, placesOf(root))[0] });
    const director = new Director(root, engine, cap);
    await director.prepare(s);
    return director;
  }

  /** Whether the phone can show what belongs to this place. */
  ready(s: number) {
    return this.needed(s).every((name) => this.engine.screens.get(name));
  }
  /** Fetches it. A picture that does not come leaves the one before it on the phone. */
  async prepare(s: number) {
    this.engine.screens.keep(screensAt(s, placesOf(this.root)));
    await Promise.allSettled(this.needed(s).map((name) => this.engine.screens.load(name)));
  }
  /** At the top one picture is enough to begin with; further down the story it may be any of them. */
  private needed(s: number) {
    const names = screensAt(s, placesOf(this.root));
    return s < 0.2 ? names.slice(0, 1) : names;
  }

  /** Takes the page over. The caller has pinned the layers (`data-live`) just before. */
  start({ played }: { played: boolean }) {
    this.layout();
    this.s = this.scroll();
    this.spins = this.s < 0.05 && !this.page.narrow;
    if (played || signals.paused) this.acts.start.adopt();
    this.keepScreens();
    addEventListener("scroll", this.wake, { passive: true });
    document.addEventListener("visibilitychange", this.wake);
    if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", this.lean, { passive: true });
    // The first picture now, in the same task as the change of the page; from here on one loop.
    this.running = true;
    this.frame(performance.now());
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.request);
    this.request = 0;
    removeEventListener("scroll", this.wake);
    document.removeEventListener("visibilitychange", this.wake);
    removeEventListener("pointermove", this.lean);
    for (const part of this.find.parts) part.release();
    for (const act of Object.values(this.acts)) act.release();
    this.engine.dispose();
  }

  /** Something changed (the scroll, the size, the pause switch): draw again. */
  readonly wake = () => {
    if (this.running && !this.request) {
      this.last = 0;
      this.request = requestAnimationFrame(this.frame);
    }
  };

  /** Sizes and places. All reading first, then the letters are written. */
  layout() {
    const { root } = this;
    const layer = this.find.one("[data-canvas]").getBoundingClientRect();
    const probe = this.find.one("[data-probe]").getBoundingClientRect();
    const top = root.getBoundingClientRect().top;
    const mark = (id: string) => (this.find.one(`[data-mark="${id}"]`).getBoundingClientRect().top - top) / layer.height;
    const runway = this.find.one("[data-runway]").getBoundingClientRect().height / layer.height;
    const front = this.find.one('[data-part="loud"]').parentElement!;
    const style = getComputedStyle(root);
    const is = (name: string) => style.getPropertyValue(name).trim() === "1";
    const page: Page = {
      width: layer.width,
      height: layer.height,
      visible: probe.height,
      narrow: is("--narrow"),
      fixed: is("--fixed"),
      k: probe.width / 100,
      o: probe.top - layer.top,
      eye: Number.parseFloat(getComputedStyle(front).perspective) || 2600,
      at: { record: mark("how-it-works"), chats: mark("chats"), servers: mark("servers"), end: runway - 1 },
    };
    // On a phone the words decide where the first device stands.
    const start = standing(page, "start");
    const words = this.find.one('[data-words="start"]').getBoundingClientRect();
    const intro = this.find.one("[data-intro]").getBoundingClientRect();
    const startY = page.narrow ? intro.bottom - words.top + 14 * page.k + start.h / 2 : start.y;

    this.page = page;
    this.path = pathOfThePhone(page, startY);
    this.measure();
    const names = page.narrow ? ["--xn", "--yn", "--un", "--rn"] : ["--xw", "--yw", "--uw", "--rw"];
    for (const part of this.find.parts) {
      const [x, y, unit, turn] = names.map((name) => Number.parseFloat(part.node.style.getPropertyValue(name)) || 0);
      part.x = px(page, x);
      part.y = py(page, y);
      part.unit = unit * page.k;
      part.turn = turn;
    }
    for (const act of Object.values(this.acts)) act.layout(page);
    this.engine.resize(page.width, page.height, page.eye, this.sharpness());
    this.wake();
  }

  /** The page got longer or shorter (a question was opened): only the tops change. */
  measure() {
    const y = scrollY;
    const top = (selector: string) => this.find.one(selector).getBoundingClientRect().top + y;
    this.tops = { rules: top('[data-flow="rules"]'), get: top('[data-flow="get"]'), end: this.root.getBoundingClientRect().bottom + y };
  }

  /** A place in the scroll, in screens, and the type of Server that is open there (-1 without one). */
  at(y: number) {
    const s = y / this.page.height;
    const l = s - this.page.at.servers;
    return { s, type: l < 0 || s > this.page.at.end + 0.5 ? -1 : typeAt(l) };
  }

  /** Whether the window or the text size changed what `layout` measures. */
  get size() {
    const box = this.find.one("[data-canvas]").getBoundingClientRect();
    const probe = this.find.one("[data-probe]").getBoundingClientRect();
    return `${box.width}x${box.height}x${probe.height}x${probe.width}`;
  }

  private scroll() {
    return scrollY / this.page.height;
  }

  private readonly lean = (event: PointerEvent) => {
    this.tilt.toX = event.clientX / innerWidth - 0.5;
    this.tilt.toY = event.clientY / innerHeight - 0.5;
  };

  private readonly cue = (name: string, reached: boolean) => {
    const before = this.fired.get(name);
    this.fired.set(name, reached);
    // Heard once, when the scroll really passes it; not after a jump to another section.
    if (reached && before === false && !this.jumped) signals.moment(name as Moment);
  };

  private readonly frame = (now: number) => {
    this.request = 0;
    if (!this.running || document.hidden) return;
    const { page } = this;
    const y = scrollY;
    const covered = y >= this.tops.rules + SPARE * page.height && y + (1 + SPARE) * page.height <= this.tops.get;
    if (covered || y >= this.tops.end) {
      this.jumped = true;
      this.last = 0;
      return;
    }
    this.request = requestAnimationFrame(this.frame);

    // The first frame is drawn between two of the browser's, whose clock may then be a little behind.
    const passed = this.last ? Math.max(0, now - this.last) : 1000 / 60;
    const dt = Math.min(0.1, passed / 1000);
    this.last = now;
    const { paused } = signals;
    if (!paused) this.time += dt;
    this.voice.tick(this.time, dt, paused);
    this.watchSpeed(passed, y);

    const target = y / page.height;
    const before = this.s;
    // After a jump there is nothing to follow; a scroll is followed closely.
    this.jumped = Math.abs(target - before) > 1.6;
    this.s = this.jumped ? target : before + (target - before) * (1 - Math.exp(-dt * 13));
    if (Math.abs(target - this.s) < 0.0004) this.s = target;
    const { tilt } = this;
    const follow = paused ? 0 : 1 - Math.exp(-dt * 5);
    tilt.x += (tilt.toX - tilt.x) * follow;
    tilt.y += (tilt.toY - tilt.y) * follow;

    const place = this.s + (y >= this.tops.rules ? y : 0);
    if (paused && place === this.drew && !this.engine.dirty) {
      // Nothing moves and nothing has changed: sleep until something does.
      cancelAnimationFrame(this.request);
      this.request = 0;
      return;
    }
    this.drew = place;
    this.draw(dt, y);
  };

  private draw(dt: number, y: number) {
    const { page, engine, voice, time, s, tilt } = this;
    const { at, k, height } = page;
    const e = (y - this.tops.get) / height;
    const last = e > -1 - SPARE;

    // Where the phone stands, how it breathes, and where the visitor points.
    const pose = last ? risingPhone(page, e) : poseAt(this.path, s);
    if (!last) {
      const near = nearer(page, s);
      pose.h *= 1 + 0.13 * near;
      if (this.spins) pose.ry += 360 * inOut5(seg(time, 0.2, 1.5));
    }
    const awake = seg(time, 0, 1.2) * (last ? 0.8 : 1 - 0.5 * seg(s, 0.2, 1));
    pose.ry += Math.sin(time * 0.72) * 3.4 * awake + tilt.x * 9;
    pose.rx += Math.sin(time * 0.53 + 1) * 1.3 * awake - tilt.y * 5;
    pose.rz += Math.sin(time * 0.47 + 2) * 0.7 * awake;
    pose.y += Math.sin(time * 0.9) * 5 * awake * k;
    if (voice.music) pose.h *= 1 + 0.014 * voice.beat;
    pose.rz += voice.sway * 1.1;

    this.run += voice.music ? dt / (4 * voice.gap) : signals.paused ? 0 : dt / LAP;
    const frame: SceneFrame = {
      time,
      phone: pose,
      phoneOn: true,
      screen: this.screenBefore(pose.ry, s),
      next: "record",
      circle: null,
      ground: [1, 0.16, 0.17],
      flood: 0,
      heat: 0,
      shadow: 0,
      holes: [],
      holesInNext: false,
      press: 0,
      button: [0.5, 1682 / 2532],
      run: this.run,
      light: 0,
      ribbon: null,
    };
    const now: Now = {
      page,
      engine,
      time,
      s,
      r: s - at.record,
      c: s - at.chats,
      l: s - at.servers,
      e,
      voice,
      pose,
      app: (pose.h * BODY.screenWidth) / 390,
      frame,
    };

    const { start, record, chats, servers, get } = this.acts;
    start.bend(now);
    engine.place(pose);
    for (const act of [start, record, chats, servers, get] satisfies Act[]) act.draw(now, this.cue);
    if (last) frame.screen = "start";
    // On a phone the thread is seen from its first message on (LEFT_BEHIND and ON_SCREEN name rows of the whole capture).
    if (page.narrow && frame.screen === "thread") {
      frame.gap = THREAD_GAP;
      frame.holes = frame.holes.map((hole) => ({ ...hole, v: hole.v - THREAD_GAP.share }));
    }

    frame.phoneOn = pose.y - pose.h * 0.62 < height && pose.y + pose.h * 0.62 > 0;
    frame.shadow = 0.55 + 0.4 * frame.flood;
    // The larger the phone, the wider the light falls: close up it is turned down.
    const close = seg(pose.h / height, 1, 1.6);
    frame.light = (1 - frame.flood) * (1 - 0.5 * close) * (voice.music ? 0.62 + 0.4 * voice.beat : 1);
    if (!this.plain) frame.ribbon = ribbon(now, start.loudSince);
    this.keepScreens();
    engine.draw(frame);
  }

  /** The first two screens change while the phone's back is turned. */
  private screenBefore(turn: number, s: number): ScreenName {
    const { record, chats } = this.page.at;
    if (s > chats + AWAY + 0.005) return "thread";
    if (s > record - 0.5) return "mic";
    return turn > 180 && s > (this.page.narrow ? record - 0.84 : 0.05) ? "mic" : "start";
  }

  private keepScreens() {
    this.engine.screens.keep(screensAt(this.s, this.page.at));
  }

  private sharpness() {
    return Math.min(this.cap, SHARPNESS[this.sharp]);
  }

  /** Steps down for good when frames stay slow. Pauses between frames do not count. */
  private watchSpeed(passed: number, y: number) {
    if (passed > 250) return;
    // The share of slow frames, not their average: one long frame says nothing about the graphics card.
    this.slow += (Number(passed > SLOW_FRAME) - this.slow) * 0.03;
    // And another sharpness only while nothing scrolls: it takes a frame of its own.
    if (this.slow < 0.25 || this.time < 2 || y / this.page.height !== this.s) return;
    this.slow = 0;
    if (this.sharp < SHARPNESS.length - 1) {
      this.sharp++;
      this.engine.resize(this.page.width, this.page.height, this.page.eye, this.sharpness());
    } else this.plain = true;
  }
}
