import Link from "next/link";
import { Download, Globe2 } from "lucide-react";

import {
  HeroCopyDepth,
  HeroDuskDepth,
  HeroFramesDepth,
  HeroGlowDepth,
} from "@/components/hero/hero-scroll-depth";
import { StartPhone } from "@/components/hero/start-phone";
import { APP_ENTRY_PATH } from "@/lib/auth/auth-redirect";

/**
 * The homepage's first screen, sketch A "Scena" (owner's choice,
 * 2026-12-06): the same story as the app's Start (app ADR-268 and ADR-270).
 * A cyan kicker, one large headline whose last words carry the
 * violet→magenta gradient, one sentence, the two ways in, and beside them a
 * phone with the Start screen.
 *
 * "Get the app" goes to /download, which states plainly who can install what
 * today; "Open in your browser" goes through /app to the web app, which works
 * now. The note under the buttons says the same in one line, so the primary
 * button never reads as a public store listing.
 *
 * A server component. At scroll 0 it is drawn at rest; with the scroll cinema
 * on it comes apart in depth as it scrolls away (`hero-scroll-depth`): the
 * copy drifts up and softens, the phone reclines as if set down for the
 * How it works stage, the corner glow follows the scroll out and the bottom
 * darkens into the page. Nothing moves on its own.
 */
export function HeroSection() {
  return (
    <section className="scene-hero" aria-labelledby="hero-heading">
      <HeroGlowDepth className="pointer-events-none absolute inset-0 -z-10">
        <div className="scene-hero-glow" />
      </HeroGlowDepth>
      <HeroDuskDepth className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,transparent_calc(100%-14rem),var(--background))]" />
      <div className="frame scene-hero-grid">
        <HeroCopyDepth className="scene-hero-copy origin-top-left">
          <p className="scene-kicker">Voice messenger for small groups</p>
          <h1 id="hero-heading" className="scene-headline">
            <span className="block">Say it with</span>
            <span className="scene-gradient text-gradient-descender-safe block">your voice.</span>
          </h1>
          <p className="scene-lead">
            Press Record, say it, send it. Your people listen when they have a
            moment. No long texts to type.
          </p>

          <div className="scene-actions">
            <Link href="/download" className="scene-cta focus-ring">
              <Download className="size-[1.15em]" strokeWidth={2.2} aria-hidden="true" />
              Get the app
            </Link>
            <Link href={APP_ENTRY_PATH} className="premium-button-secondary scene-cta-secondary focus-ring">
              <Globe2 className="size-[1.1em]" aria-hidden="true" />
              Open in your browser
            </Link>
          </div>
          <p className="scene-note">
            In your browser today · phone apps in testing · one account everywhere
          </p>
        </HeroCopyDepth>

        <HeroFramesDepth className="scene-hero-phone">
          <StartPhone />
        </HeroFramesDepth>
      </div>
    </section>
  );
}
