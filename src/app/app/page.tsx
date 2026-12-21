"use client";

import { useEffect } from "react";

import { buildAppHandoffUrl, getAppUrl } from "@/lib/auth/auth-redirect";
import { resolveAppLaunchUrl } from "@/lib/auth/session-handoff-client";

const APP_URL = getAppUrl();

/**
 * The landing-site hand-off does no visual loading of its own. The app origin
 * owns the one real startup surface, so direct entry and entry through the
 * landing page are identical and no fixed animation delays navigation.
 *
 * A visitor who has just signed in on this site is carried into the app
 * signed in (session-handoff.ts): the launch waits, at most a few seconds,
 * for a one-time code. Everyone else, and every failure, is the plain launch
 * this route has always done.
 */
export default function AppEntryPage() {
  useEffect(() => {
    let cancelled = false;
    const plainUrl = buildAppHandoffUrl(APP_URL, window.location.search);
    void resolveAppLaunchUrl(plainUrl).then((url) => {
      if (!cancelled) window.location.replace(url);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main id="main-content" className="flex min-h-[100dvh] items-center justify-center bg-[var(--background)]">
      <noscript>
        <a href={APP_URL} className="text-sm text-fuchsia-300 underline">
          Continue to YO Voice
        </a>
      </noscript>
    </main>
  );
}
