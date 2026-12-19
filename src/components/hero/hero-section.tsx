import Link from "next/link";
import { Download, Globe2 } from "lucide-react";

import {
  HeroCopyDepth,
  HeroDuskDepth,
  HeroFramesDepth,
  HeroGlowDepth,
} from "@/components/hero/hero-scroll-depth";
import { StartPosterPeople, StartPosterServers } from "@/components/hero/start-poster";
import { APP_ENTRY_PATH } from "@/lib/auth/auth-redirect";

/**
 * The homepage hero, sketch B "Start na plakacie" (owner's choice
 * 2026-12-19): the app's Start drawn at poster size beside the headline and
 * the two ways in, so the site speaks the app's own language (app ADR-270).
 * The poster is sample content and says so; the headline, the sentence and
 * the actions are the page's own and unchanged from sketch A.
 *
 * On narrow screens the headline comes first, then the people, then the
 * Servers. The scroll cinema's depth layers still take the hero apart as it
 * leaves (reduced motion and the server render get it still).
 */
export function HeroSection() {
  return (
    <section id="start" className="scene-hero poster-hero" aria-labelledby="hero-heading">
      <HeroGlowDepth className="pointer-events-none absolute inset-0 -z-10">
        <div className="scene-hero-glow" />
      </HeroGlowDepth>
      <HeroDuskDepth className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,transparent_calc(100%-14rem),var(--background))]" />
      <div className="frame poster-grid">
        <HeroCopyDepth className="poster-copy origin-top-left">
          <h1 id="hero-heading" className="poster-headline">
            Say it with <span className="scene-gradient text-gradient-descender-safe">your voice.</span>
          </h1>
          <p className="scene-lead poster-lead">
            A voice messenger for small groups. Press Record, say it, send it.
            Your people listen when they have a moment. No long texts to type.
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

        <HeroFramesDepth className="poster-people-slot">
          <StartPosterPeople />
        </HeroFramesDepth>

        <div className="poster-servers-slot">
          <StartPosterServers />
        </div>
      </div>
    </section>
  );
}
