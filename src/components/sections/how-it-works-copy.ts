/**
 * The three steps of the homepage's How it works, shared by its static
 * layout and its scroll-cinema stage so both say exactly the same thing.
 *
 * Every sentence describes what the app's `main` does today (app ADR-268,
 * ADR-269): Record in the middle of the dock opens the conversation picker
 * and then that conversation's recorder; the voice message lands in the
 * one-to-one chat; the other person plays it and can answer by voice.
 */
export const HOW_IT_WORKS_STEPS = [
  {
    title: "Record",
    body: "Press Record in the middle of the bar, pick who it's for and say it. No typing.",
  },
  {
    title: "Send it",
    body: "It lands in your chat with that person, ready when they are.",
  },
  {
    title: "Listen",
    body: "Hear the people you know instead of a wall of text, and answer with your voice too.",
  },
] as const;

/** Fixed bar heights per step, in percent: a still drawing, not a level meter. */
export const HOW_IT_WORKS_WAVES: readonly (readonly number[])[] = [
  [38, 70, 52, 92, 60, 34, 76, 48, 88, 42, 66, 30, 58, 80, 44, 62, 36, 72, 50, 28],
  [46, 30, 64, 84, 56, 40, 90, 70, 36, 60, 78, 44, 26, 68, 86, 52, 34, 58, 74, 40],
  [30, 56, 78, 44, 90, 62, 36, 70, 52, 82, 40, 64, 28, 76, 48, 60, 88, 38, 54, 32],
];
