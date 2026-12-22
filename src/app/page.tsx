import type { Metadata } from "next";

import { Home } from "@/components/home/home";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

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

/**
 * The homepage, "Loud, warm, alive" (direction B, the owner's choice of
 * 2026-12-22): the sentence as large as the page with a 3D phone driving up
 * into it, one voice message followed from the button to the answer, the five
 * kinds of Server, the rules, the questions, and the visitor's turn.
 *
 * Everything lives in src/components/home: `home.tsx` is the whole page as
 * the server sends it, complete without movement; `home-stage.tsx` adds the
 * movement where the browser and the visitor want it.
 */
export default function HomePage() {
  return (
    <div>
      <SiteHeader />
      <main id="main-content">
        <Home />
      </main>
      <SiteFooter />
    </div>
  );
}
