"use client";

import { useEffect } from "react";

/**
 * Opens the question a link points at (/faq#delete-account) and goes there. On
 * a full page load browsers open it themselves, but do not always scroll to it;
 * a client-side navigation and an older browser do neither. Renders nothing.
 */
export function OpenLinkedAnswer() {
  useEffect(() => {
    const open = () => {
      const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
      const details = target?.closest("details");
      if (!target || !details) return;
      if (details.open) {
        // Only when the browser stayed at the top; someone who reloads or comes back keeps their place.
        const [load] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
        if (load?.type === "navigate") requestAnimationFrame(() => requestAnimationFrame(() => scrollY === 0 && target.scrollIntoView({ block: "start" })));
        return;
      }
      details.open = true;
      details.scrollIntoView({ block: "start" });
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  return null;
}
