/**
 * The sample people of the captures (public/screenshots/build-51), each with
 * the app's own hues: the bright one for the ring and the letter, two deeper
 * ones for the glass (app: lib/core/theme/person_color.dart).
 */
export const PEOPLE = {
  mia: { name: "Mia", hue: "#22d3ee", from: "#0c7e91", to: "#1096a8" },
  marcus: { name: "Marcus", hue: "#fbbf24", from: "#c25e0a", to: "#d9740e" },
  ada: { name: "Ada", hue: "#f472b6", from: "#c03a9a", to: "#d957b5" },
  simon: { name: "Simon", hue: "#60a5fa", from: "#2e5bea", to: "#2f80f0" },
  kate: { name: "Kate", hue: "#c084fc", from: "#9b3df0", to: "#c04be0" },
  tom: { name: "Tom", hue: "#34d399", from: "#0b8a5f", to: "#0fa37a" },
} as const;
export type PersonId = keyof typeof PEOPLE;

/** Who stands on the wheel while you record. Mia is the one it is for. */
export const ON_WHEEL: readonly PersonId[] = ["mia", "marcus", "ada", "simon", "kate", "tom"];
