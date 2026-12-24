import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";

const highPriorityRoutes = ["/", "/features", "/servers", "/download"];

const routes = [
  "/",
  "/features",
  "/servers",
  "/about",
  "/updates",
  "/roadmap",
  "/careers",
  "/contact",
  "/help-center",
  "/faq",
  "/safety",
  "/status",
  "/privacy",
  "/terms",
  "/cookies",
  "/delete-account",
  "/download",
];

export default function sitemap(): MetadataRoute.Sitemap {
  // Pages edited after the last site-wide refresh carry their own date, so a
  // crawler is told when the text it indexes actually changed.
  const release300Pass = "2026-09-25T00:00:00Z";
  // 2026-12-06: the 1.0 story (app ADR-268); the Terms and Privacy raised the
  // minimum age to 16. /premium, /achievements and /community now redirect.
  const story10Pass = "2026-12-06T00:00:00Z";
  // 2026-12-22: the Kinetyka redesign and the move to YO Voice 3.9.6 (52)
  // (src/content/current-release.ts). Every page but the legal ones and the
  // deletion page was rewritten.
  const kinetykaPass = "2026-12-22T00:00:00Z";
  // 2026-12-24: YO Voice 3.9.7 (53) on the two pages that name the version.
  const release397Pass = "2026-12-24T00:00:00Z";
  // 2026-12-24: the child safety standards that Google Play links to.
  const childSafetyPass = "2026-12-24T00:00:00Z";
  // 2026-12-20: the Privacy Policy names the two weather services.
  const weatherPass = "2026-12-20T00:00:00Z";
  const editedOn = new Map([
    ["/privacy", weatherPass],
    ["/terms", story10Pass],
    ["/delete-account", release300Pass],
    ["/updates", release397Pass],
    ["/faq", release397Pass],
    ["/safety", childSafetyPass],
    ["/cookies", "2026-09-05T00:00:00Z"],
  ]);

  return routes.map((route) => ({
    url: `${siteConfig.url}${route}`,
    lastModified: new Date(editedOn.get(route) ?? kinetykaPass),
    changeFrequency: route === "/" || route === "/updates" ? "weekly" : "monthly",
    priority:
      route === "/"
        ? 1
        : route === "/updates"
          ? 0.75
          : highPriorityRoutes.includes(route)
            ? 0.8
            : 0.5,
  }));
}
