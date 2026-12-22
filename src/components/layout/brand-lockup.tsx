import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils/cn";
import yoVoiceSymbol from "@/../public/logos/yo-voice-symbol.png";

/**
 * The YO Voice brand lockup: the supplied symbol plus live text.
 *
 * The wordmark and tagline are real HTML rather than the supplied
 * `yo-voice-with-text.png`. That asset is genuinely transparent and would
 * render correctly, but it is a 1307x375 raster — at the ~44px height this
 * sits at, its typography would be resampled down to roughly a tenth of its
 * native size, and it can't reflow when the tagline needs to shrink on
 * narrow screens. Live text stays sharp at every DPI, is selectable and
 * translatable, and costs nothing.
 *
 * The symbol (white YO in a bubble that runs pink, orange, cyan; app ADR-288,
 * 2026-12-22) is drawn with no plate behind it: it carries its own dark inside
 * and reads on any colour. It is imported, not named by its address, because
 * Next keeps resized copies per address and has no way to drop them: a new
 * logo under the old name would go on showing the old one.
 *
 * Intrinsic width/height are given at ~2x the rendered size: they fix the
 * aspect ratio so nothing shifts while the image loads, and they keep Next's
 * generated candidates small (96px/192px) instead of shipping a 750px image
 * into a 44px slot.
 *
 * Two variants:
 * - `full` (footer, auth) sets the name in the headline voice (narrow, heavy)
 *   over the line the whole product stands on.
 * - `compact` (site header) is the mark and the name only, on one line.
 */
export function BrandLockup({
  className,
  priority = false,
  variant = "full",
  onClick,
}: {
  className?: string;
  /** Set on the header — it's above the fold on every page. */
  priority?: boolean;
  variant?: "full" | "compact";
  onClick?: () => void;
}) {
  const compact = variant === "compact";

  return (
    <Link
      href="/"
      aria-label="YO Voice home"
      onClick={onClick}
      className={cn(
        "focus-ring flex items-center rounded-2xl",
        compact ? "gap-2.5" : "gap-3",
        className,
      )}
    >
      <Image
        src={yoVoiceSymbol}
        alt=""
        width={88}
        height={91}
        priority={priority}
        className={cn(
          "w-auto shrink-0",
          compact ? "h-8" : "h-11 sm:h-12",
        )}
      />
      {compact ? (
        <span className="text-[19px] font-extrabold leading-none tracking-[-.01em] text-[var(--foreground)] [font-stretch:85%]">
          YO Voice
        </span>
      ) : (
        <span className="leading-none">
          <span className="block text-[22px] font-extrabold leading-none tracking-[-.01em] text-[var(--foreground)] [font-stretch:80%] sm:text-[24px]">
            YO Voice
          </span>
          <span className="brand-lockup__tagline mt-[6px] block text-[13px] font-medium leading-none text-[var(--accent)] sm:text-[14px]">
            Say it with your voice
          </span>
        </span>
      )}
    </Link>
  );
}
