/**
 * The chapters of the spatial homepage, in page order, shared by the
 * server-rendered panels (`spatial-home.tsx`) and the WebGL stage
 * (`spatial-stage.tsx`), so the 3D phone and the words always agree.
 */

export type Rgb = readonly [number, number, number];

const rgb = (hex: number): Rgb => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];

/** The app's palette (docs/design/design-system.md). */
const VIOLET = rgb(0x7b2ff7);
const MAGENTA = rgb(0xc026ff);
const LILAC = rgb(0xd986ff);
const CYAN = rgb(0x5ce1e6);
const LIVE = rgb(0xff335c);

/** English captures of the current app (Kinetyka look, 2026-12-22 logo) from the app's preview harness (tools/capture-app-screens.md). */
export const CAPTURES = [
  "/screenshots/build-51/start-phone-en.webp",
  "/screenshots/build-51/chats-phone-en.webp",
  "/screenshots/build-51/record-phone-en.webp",
  "/screenshots/build-51/servers-phone-en.webp",
  "/screenshots/build-51/friends-phone-en.webp",
] as const;

/** A label pinned to a point of the phone's screen (u, v from its top-left). */
export type Callout = { v: number; text: string };

export type Chapter = {
  id: string;
  /** The name on the page's rail. */
  label: string;
  /** Index into CAPTURES: what the phone shows. */
  capture: number;
  tint: Rgb;
  /** How loud the voice rings on the floor are, 0 → 1. */
  energy: number;
  /** Where the phone floats; the words take the other side. */
  phone: "left" | "right" | "centre";
  /** The phone's attitude in this chapter. */
  attitude: "spin" | "upright" | "lying" | "row";
  callouts: readonly Callout[];
};

export const CHAPTERS: readonly Chapter[] = [
  { id: "start", label: "Hello", capture: 0, tint: VIOLET, energy: 0.5, phone: "right", attitude: "spin", callouts: [] },
  {
    id: "inside",
    label: "Start",
    capture: 0,
    tint: VIOLET,
    energy: 0.2,
    phone: "left",
    attitude: "upright",
    callouts: [
      { v: 0.378, text: "New voice messages" },
      { v: 0.607, text: "Live right now" },
      { v: 0.704, text: "Your Servers" },
    ],
  },
  {
    id: "chats",
    label: "Chats",
    capture: 1,
    tint: MAGENTA,
    energy: 0.25,
    phone: "right",
    attitude: "upright",
    callouts: [
      { v: 0.256, text: "Your people" },
      { v: 0.4, text: "Text" },
      { v: 0.566, text: "Voice message" },
    ],
  },
  { id: "how-it-works", label: "Record", capture: 2, tint: LILAC, energy: 1, phone: "left", attitude: "lying", callouts: [{ v: 0.311, text: "Press Record" }] },
  {
    id: "servers",
    label: "Servers",
    capture: 3,
    tint: LIVE,
    energy: 0.6,
    phone: "right",
    attitude: "upright",
    callouts: [
      { v: 0.204, text: "Live now" },
      { v: 0.363, text: "Your Servers" },
      { v: 0.559, text: "New server" },
    ],
  },
  {
    id: "your-rules",
    label: "Your rules",
    capture: 4,
    tint: CYAN,
    energy: 0.2,
    phone: "left",
    attitude: "upright",
    callouts: [
      { v: 0.196, text: "Add a friend" },
      { v: 0.27, text: "Requests and blocked" },
      { v: 0.416, text: "Who's online" },
    ],
  },
  { id: "get", label: "Get it", capture: 2, tint: VIOLET, energy: 0.45, phone: "centre", attitude: "row", callouts: [] },
];
