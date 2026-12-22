import type { SceneEngine, SceneFrame } from "./engine";
import type { Pose } from "./math";
import type { Voice } from "./voice";

/** The window, measured once per layout. Every length below is in CSS pixels. */
export type Page = {
  width: number;
  /** The tallest the window gets on a phone (--tall): the canvas and the layers. */
  height: number;
  /** What is visible with the browser's bars shown (--short). */
  visible: number;
  /** The narrow drawing (390 x 844) instead of the wide one (1440 x 900). */
  narrow: boolean;
  /** A touch screen: the layers are fixed to the window, and the first words scroll by themselves. */
  fixed: boolean;
  /** One pixel of the drawing, and how far the drawing starts from the top. */
  k: number;
  o: number;
  /** The distance of the camera, the same as the CSS perspective of the parts. */
  eye: number;
  /** Where each scene stands complete, in screens of scroll, and where the stage begins to be covered. */
  at: { record: number; chats: number; servers: number; end: number };
};

/**
 * How far past the window's edge the scenes go on while the ordinary sections
 * cover them, in screens: a fast flick shows the edge before a frame is drawn.
 */
export const SPARE = 0.25;

/** From the drawing to the window. */
export const px = (page: Page, x: number) => page.width / 2 + x * page.k;
export const py = (page: Page, y: number) => page.o + y * page.k;

/** What every act is told each frame. */
export type Now = {
  page: Page;
  engine: SceneEngine;
  /** Scene time in seconds: stands still while motion is paused. */
  time: number;
  /** The scroll in screens, smoothed, and measured from each scene. */
  s: number;
  r: number;
  c: number;
  l: number;
  /** Screens from the place where "Your turn" fills the window: below zero while it rises. */
  e: number;
  voice: Voice;
  pose: Pose;
  /** One app pixel on the phone, in CSS pixels. */
  app: number;
  /** The picture being put together for this frame. */
  frame: SceneFrame;
};

/** Reports a thing that can be heard, once, as the scroll reaches it. */
export type Cue = (name: string, reached: boolean) => void;

export interface Act {
  layout(page: Page): void;
  draw(now: Now, cue: Cue): void;
  release(): void;
}
