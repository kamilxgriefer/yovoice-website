/**
 * The three steps of recording, in the order the app has them today (app
 * ADR-274, ADR-278): Record in the middle of the bar opens the microphone,
 * the people you can send to stand around the button while you talk, and a tap
 * on one of them sends it. The homepage sets the titles as large as the page.
 */
export const HOW_IT_WORKS_STEPS = [
  {
    title: "Press",
    body: "Press Record, then the microphone.",
  },
  {
    title: "Say it",
    body: "Up to a minute, in your own voice.",
  },
  {
    title: "Send",
    body: "Tap who it's for. Gone. No typing.",
  },
] as const;

/** Fixed bar heights per step, in percent: a still drawing, not a level meter. */
export const HOW_IT_WORKS_WAVES: readonly (readonly number[])[] = [
  [38, 70, 52, 92, 60, 34, 76, 48, 88, 42, 66, 30, 58, 80, 44, 62, 36, 72, 50, 28],
  [46, 30, 64, 84, 56, 40, 90, 70, 36, 60, 78, 44, 26, 68, 86, 52, 34, 58, 74, 40],
  [30, 56, 78, 44, 90, 62, 36, 70, 52, 82, 40, 64, 28, 76, 48, 60, 88, 38, 54, 32],
];
