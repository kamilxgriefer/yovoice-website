/**
 * The height of the window on a touch screen, kept still.
 *
 * The bars of a phone's browser slide away while a finger scrolls. Most
 * browsers answer 100svh and 100lvh the same before and after, but some, and
 * many of those inside other apps, resize the whole page with their bars: the
 * drawing would change its size and the visitor's place in it with every
 * swipe. So the page is told both heights once, in pixels, and again only when
 * the window really becomes another one.
 */
export type Heights = { width: number; short: number; tall: number };

/** Where the layers of the moving page are fixed; the same query as in home.module.css. */
export const TOUCH = "(hover: none) and (pointer: coarse)";
/** No phone's bars are taller together. */
const BARS = 160;
/** A browser that tells the two heights apart does so by more than this. */
const SAME = 8;

/** `long` is how tall the screen itself is, held the way it is held now. */
export function nextHeights(kept: Heights | null, now: Heights, long: number): Heights {
  if (kept && kept.width === now.width && now.tall <= kept.tall && now.short >= kept.short && now.short - kept.short <= BARS) return kept;
  // It says the same for both when it resizes the page, and also when it has no bars: leave room for the tallest it may become.
  const tall = now.tall - now.short < SAME ? Math.max(now.tall, Math.min(long, now.short + BARS)) : now.tall;
  const known = kept && kept.width === now.width && Math.abs(now.short - kept.short) <= BARS ? kept : null;
  return { width: now.width, short: Math.min(now.short, known?.short ?? now.short), tall: Math.max(tall, known?.tall ?? 0) };
}

function measure(): Heights {
  const ruler = document.createElement("i");
  ruler.style.cssText = "position:fixed;visibility:hidden;width:0;height:100svh";
  document.body.append(ruler);
  const short = ruler.getBoundingClientRect().height;
  ruler.style.height = "100lvh";
  const tall = ruler.getBoundingClientRect().height;
  ruler.remove();
  return { width: document.documentElement.clientWidth, short, tall };
}

/** Writes the heights onto the page (`--short`, `--tall`) and keeps them. Returns how to stop. */
export function keepScreen(root: HTMLElement): () => void {
  // Without these units (before iOS 15.4) the stylesheet has nothing to keep either.
  if (!matchMedia(TOUCH).matches || !CSS.supports("height", "100lvh")) return () => {};
  let kept: Heights | null = null;
  const look = () => {
    const upright = innerHeight >= innerWidth;
    const long = upright ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
    const next = nextHeights(kept, measure(), long);
    if (next === kept) return;
    kept = next;
    root.style.setProperty("--short", `${next.short}px`);
    root.style.setProperty("--tall", `${next.tall}px`);
  };
  look();
  addEventListener("resize", look);
  return () => {
    removeEventListener("resize", look);
    root.style.removeProperty("--short");
    root.style.removeProperty("--tall");
  };
}
