/**
 * Public profiles the footer points at. Only the footer reads this object:
 * the JSON-LD `sameAs` list in `src/app/layout.tsx` keeps its own copy of the
 * GitHub and Instagram URLs, so change both places together.
 *
 * `linkedin` is optional on purpose: the footer used to hard-code
 * `https://www.linkedin.com/`, a placeholder that sent people to LinkedIn's
 * own front page instead of a YO Voice profile. The icon is now rendered
 * only when this field holds a real URL, so the link cannot be a placeholder
 * again — set it the day the company page exists.
 */
const social: {
  github: string;
  instagram: string;
  email: string;
  linkedin?: string;
} = {
  github: "https://github.com/kamilxgriefer",
  instagram: "https://www.instagram.com/yovoice.app/",
  // The support address the app itself shows (Settings, Contact support).
  email: "mailto:support@yovoice.app",
};

export const siteConfig = {
  name: "YO Voice",
  tagline: "Say it with your voice.",
  description:
    "A voice messenger for small groups. Say it with your voice; your people listen when they have a moment.",
  url: "https://yovoice.app",
  // The 1.0 story (app ADR-268): Premium, Community (creators and Yeels) and
  // Features no longer sit in the main navigation. Their pages still exist
  // until the owner decides what happens to them.
  navigation: [
    { label: "How it works", href: "/#how-it-works" },
    { label: "Servers", href: "/servers" },
    { label: "Safety", href: "/safety" },
    { label: "Updates", href: "/updates" },
    { label: "Download", href: "/download" },
  ],
  social,
} as const;
