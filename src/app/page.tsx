import type { Metadata } from "next";

import { CinemaScrollAnchor } from "@/components/animations/cinema-scroll-anchor";
import { ScrollProgress } from "@/components/animations/scroll-progress";
import { HeroSection } from "@/components/hero/hero-section";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ClosingCall, TrustStrip } from "@/components/sections/home-scene";
import { HowItWorks } from "@/components/sections/how-it-works";
import { LiveBand } from "@/components/sections/live-band";
import { RealScreens } from "@/components/sections/real-screens";

/**
 * The homepage tells the story of version 1.0 (app ADR-268): a voice
 * messenger for small groups. Its layout is sketch A "Scena", which the owner
 * chose on 2026-12-06 so the site looks like the app's new Start (app
 * ADR-270): the headline and a phone with Start, three steps, the red live
 * band to Servers, a short trust strip and the closing call.
 *
 * Pages and posts, Reels, Creator tools, Achievements and Premium left the
 * app's navigation in 1.0, so they are not sold here either.
 *
 * It moves with the scroll ("scroll cinema 2.0", owner's choice 2026-12-06)
 * on the cinema layer of the previous homepage (`useCinema`, the progress
 * line, the scroll anchor that keeps links and restored positions landing
 * while pinned stages lengthen the page): the hero comes apart in depth, How
 * it works is a pinned stage whose phone follows the steps, the live band
 * floods red, and the rest rises in. Reduced motion, large text on a short
 * window and the server render get the static layout. The previous scenes'
 * files stay in the repository until the owner decides their fate.
 */
/**
 * The homepage's own canonical. It lives here, not in the root layout, so the
 * routes that set no alternates (/login, /app, /account/*, not-found and so
 * on) do not inherit a canonical that calls them copies of the homepage.
 */
export const metadata: Metadata = {
  title: { absolute: "YO Voice — Say it with your voice" },
  description:
    "A voice messenger for small groups. Record a voice message, send it to someone you know, and meet your group on a Server. On the web at app.yovoice.app; phone apps are in testing.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <div>
      <SiteHeader />
      <ScrollProgress />
      <CinemaScrollAnchor />
      <main id="main-content">
        <HeroSection />
        <RealScreens />
        <HowItWorks />
        <LiveBand />
        <TrustStrip />
        <ClosingCall />
      </main>
      <SiteFooter />
    </div>
  );
}
