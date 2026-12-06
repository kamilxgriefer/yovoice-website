import Link from "next/link";
import { Download, Globe2 } from "lucide-react";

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
 * A server component with no motion of its own: nothing here moves unless the
 * visitor hovers or focuses a control, and those transitions stop under
 * reduced motion.
 */
export function HeroSection() {
  return (
    <section className="scene-hero" aria-labelledby="hero-heading">
      <div className="frame scene-hero-grid">
        <div className="scene-hero-copy">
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
        </div>

        <StartPhone />
      </div>
    </section>
  );
}
