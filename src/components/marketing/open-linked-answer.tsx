"use client";

import { useEffect } from "react";

/**
 * Opens the question a link points at (/faq#delete-account). On a full page
 * load browsers do this themselves; a client-side navigation and an older
 * browser do not. Renders nothing.
 */
export function OpenLinkedAnswer() {
  useEffect(() => {
    const open = () => {
      const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
      const details = target?.closest("details");
      if (!details || details.open) return;
      details.open = true;
      details.scrollIntoView({ block: "start" });
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  return null;
}
