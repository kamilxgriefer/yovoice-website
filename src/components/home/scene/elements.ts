import { clamp } from "./math";

/**
 * The pieces of the page a scene moves: parts of the app and colour fields.
 * Both write only transform, opacity, clip-path, visibility and will-change,
 * and only when a value has changed.
 */

function write(node: HTMLElement | SVGElement, property: "transform" | "opacity" | "clipPath" | "visibility" | "willChange", value: string) {
  if (node.style[property] !== value) node.style[property] = value;
}

/** A part of the app. Its stylesheet place is home; `set` moves it from there. */
export class Part {
  /** Where the stylesheet puts it, in viewport pixels, and one app pixel at that size. */
  x = 0;
  y = 0;
  unit = 1;
  turn = 0;
  private shown: boolean | null = null;

  constructor(readonly node: HTMLElement) {}

  /**
   * Centre in viewport pixels (the right edge for chat bubbles), scale,
   * opacity, turn in degrees, a turn in depth, and how much wider than tall a
   * knock leaves it.
   */
  set(x: number, y: number, scale = 1, alpha = 1, turn = this.turn, depth = "", squash = 0) {
    const shown = alpha > 0.003 && scale > 0.002;
    if (shown !== this.shown) {
      this.shown = shown;
      write(this.node, "visibility", shown ? "visible" : "hidden");
    }
    if (!shown) return;
    write(
      this.node,
      "transform",
      `translate3d(${(x - this.x).toFixed(1)}px,${(y - this.y).toFixed(1)}px,0) ${depth} rotate(${turn.toFixed(2)}deg) scale(${(scale * (1 + squash)).toFixed(4)},${(scale * (1 - squash)).toFixed(4)})`,
    );
    write(this.node, "opacity", alpha >= 0.997 ? "" : alpha.toFixed(3));
  }

  hide() {
    if (this.shown === false) return;
    this.shown = false;
    write(this.node, "visibility", "hidden");
  }

  release() {
    this.shown = null;
    for (const property of ["transform", "opacity", "visibility", "z-index"]) this.node.style.removeProperty(property);
  }
}

/** A colour that fills the window, or as much of it as a shape lets through. */
export class Field {
  private shape = "";

  constructor(readonly node: HTMLElement) {}

  private open(shape: string) {
    if (shape === this.shape) return;
    if (!this.shape) {
      write(this.node, "visibility", "visible");
      // A layer of its own while it is open: Chrome otherwise leaves a stripe of the old shape behind when it closes.
      write(this.node, "willChange", "transform");
    }
    this.shape = shape;
    write(this.node, "clipPath", shape);
  }

  circle(x: number, y: number, r: number) {
    if (r <= 0.5) this.none();
    else this.open(`circle(${r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`);
  }

  inset(top: number, right: number, bottom: number, left: number, corners: string) {
    this.open(`inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px round ${corners})`);
  }

  full() {
    this.open("none");
  }

  none() {
    if (this.shape === "" && this.node.style.visibility === "hidden") return;
    this.shape = "";
    // Shut (the stylesheet's circle of nothing) as well as hidden: the words inside stay visible to assistive technology.
    write(this.node, "clipPath", "");
    write(this.node, "visibility", "hidden");
    write(this.node, "willChange", "");
  }

  release() {
    this.shape = "";
    // Only what was written here: a Server type has its colour in its style attribute.
    for (const property of ["clip-path", "visibility", "will-change", "background"]) this.node.style.removeProperty(property);
  }
}

/** The words of a scene. Out of sight they stay readable for assistive technology and reachable by keyboard. */
export class Words {
  private alpha = -1;

  constructor(readonly node: HTMLElement) {}

  show(alpha: number, transform = "") {
    const next = Math.round(clamp(alpha) * 100) / 100;
    if (next !== this.alpha) {
      this.alpha = next;
      write(this.node, "opacity", next === 1 ? "" : String(next));
      this.node.toggleAttribute("data-off", next < 0.5);
    }
    if (next > 0) write(this.node, "transform", transform);
  }

  release() {
    this.alpha = -1;
    this.node.removeAttribute("data-off");
    for (const property of ["opacity", "transform"]) this.node.style.removeProperty(property);
  }
}

/** Headlines that move with the music: they stretch up from their own line, and lie still without it. */
export class Hop {
  private readonly last: number[];

  constructor(
    private readonly nodes: readonly HTMLElement[],
    private readonly taller = 0.055,
  ) {
    this.last = nodes.map(() => 0);
  }

  draw(by: (index: number) => number) {
    this.nodes.forEach((node, i) => {
      const next = Math.round(by(i) * 100) / 100;
      if (next === this.last[i]) return;
      this.last[i] = next;
      node.style.transformOrigin = "0 88%";
      node.style.transform = next ? `translateY(${(-0.018 * next).toFixed(4)}em) scaleY(${(1 + this.taller * next).toFixed(4)})` : "";
    });
  }

  release() {
    this.last.fill(0);
    for (const { style } of this.nodes) for (const property of ["transform", "transform-origin"]) style.removeProperty(property);
  }
}

/** The bars of a voice message or a recording. */
export class Bars {
  private readonly bars: HTMLElement[];
  private heard = -1;
  private at = 0;
  private readonly last: number[];

  constructor(holder: HTMLElement) {
    this.bars = [...holder.querySelectorAll<HTMLElement>("b")];
    this.last = this.bars.map(() => 1);
  }

  /** How tall every bar stands, as a share of its own height. */
  stretch(by: (index: number) => number) {
    // About 30 times a second is as smooth to the eye, and these are half of all the styles a frame writes.
    const now = performance.now();
    if (now - this.at < 24) return;
    this.at = now;
    this.bars.forEach((bar, i) => {
      const next = Math.round(by(i) * 50) / 50;
      if (next === this.last[i]) return;
      this.last[i] = next;
      bar.style.transform = `scaleY(${next})`;
    });
  }

  /** How many bars from the left have been played. */
  play(share: number) {
    const heard = Math.round(clamp(share) * this.bars.length);
    if (heard === this.heard) return;
    this.heard = heard;
    this.bars.forEach((bar, i) => bar.toggleAttribute("data-heard", i < heard));
  }
}

/** Everything a scene looks up by name in the page. */
export class Finder {
  readonly parts: Part[] = [];

  constructor(readonly root: HTMLElement) {}

  one(selector: string): HTMLElement {
    const node = this.root.querySelector<HTMLElement>(selector);
    if (!node) throw new Error(`The homepage has no ${selector}`);
    return node;
  }

  part(name: string): Part {
    const part = new Part(this.one(`[data-part="${name}"]`));
    this.parts.push(part);
    return part;
  }

  words(name: string) {
    return new Words(this.one(`[data-words="${name}"]`));
  }

  field(name: string) {
    return new Field(this.one(`[data-field="${name}"]`));
  }
}

export function setText(node: HTMLElement, text: string) {
  if (node.textContent === text) return;
  // Written into the text itself: a new text node lays the whole page out again, in the middle of a scroll.
  const [only] = node.childNodes;
  if (only instanceof Text && node.childNodes.length === 1) only.data = text;
  else node.textContent = text;
}

export const seconds = (n: number) => `0:${String(Math.round(n)).padStart(2, "0")}`;
