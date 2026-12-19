import Link from "next/link";
import { Download, Globe2 } from "lucide-react";

import { VoiceOrb } from "@/components/hero/voice-orb";
import { APP_ENTRY_PATH } from "@/lib/auth/auth-redirect";

/**
 * The homepage hero, "Żywy głos" (V1 · Kula), the owner's choice of
 * 2026-12-19 (`docs/superpowers/specs/2026-12-19-home-living-voice-design.md`):
 * a living voice orb you can hold and talk to, the headline over its lower
 * half, the sentence and the two ways in. The headline's words light up once,
 * one after another, as if spoken; reduced motion shows them lit.
 *
 * A server component: only the orb runs in the browser.
 */
const HEADLINE = [
  ["Say", false],
  ["it", false],
  ["with", false],
  ["your", true],
  ["voice.", true],
] as const;

export function HeroSection() {
  return (
    <section id="start" className="orb-hero" aria-labelledby="hero-heading">
      <VoiceOrb />
      <p className="scene-kicker orb-kicker">Voice messenger for small groups</p>
      <div className="frame orb-copy">
        <h1 id="hero-heading" className="orb-headline">
          {HEADLINE.map(([word, lit], index) => (
            <span key={word}>
              <span
                className={lit ? "orb-word orb-word-lit text-gradient-descender-safe" : "orb-word"}
                style={{ animationDelay: `${0.25 + index * 0.22}s` }}
              >
                {word}
              </span>
              {index === 2 ? <br /> : index < HEADLINE.length - 1 ? " " : null}
            </span>
          ))}
        </h1>
        <p className="orb-lead">
          Press Record, say it, send it. Your people listen when they have a
          moment. Hold the orb and talk to it: it hears you, and nothing is
          recorded.
        </p>
        <div className="scene-actions orb-actions">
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
    </section>
  );
}
