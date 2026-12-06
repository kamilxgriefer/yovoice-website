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
  const refreshedRoutes = new Set(["/", "/servers", "/features", "/faq", "/help-center", "/about", "/roadmap", "/updates"]);

  // Pages edited after the last site-wide refresh carry their own date, so a
  // crawler is told when the text it indexes actually changed. The legal pages
  // and the deletion page were rewritten together in the 2026-09-18 account
  // deletion round. On 2026-09-25 every page below either had its copy edited
  // or renders release data that moved to YO Voice 3.0.0 (34)
  // (src/content/current-release.ts, src/content/product-updates.ts).
  const release300Pass = "2026-09-25T00:00:00Z";
  // 2026-12-06: the 1.0 story (app ADR-268). The homepage was rebuilt, the
  // Terms and Privacy raised the minimum age to 16, and the pages below
  // stopped selling the surfaces that left the app's navigation. /premium,
  // /achievements and /community now redirect and left this list.
  const story10Pass = "2026-12-06T00:00:00Z";
  const editedOn = new Map([
    ["/", story10Pass],
    ["/features", story10Pass],
    ["/servers", release300Pass],
    ["/about", story10Pass],
    ["/updates", release300Pass],
    ["/roadmap", story10Pass],
    ["/contact", release300Pass],
    ["/help-center", story10Pass],
    ["/faq", story10Pass],
    ["/safety", release300Pass],
    ["/privacy", story10Pass],
    ["/terms", story10Pass],
    ["/delete-account", release300Pass],
    ["/status", release300Pass],
    ["/download", release300Pass],
  ]);

  return routes.map((route) => ({
    url: `${siteConfig.url}${route}`,
    lastModified: new Date(
      editedOn.get(route) ??
        (refreshedRoutes.has(route) ? "2026-09-16T00:00:00Z" : "2026-09-05T00:00:00Z"),
    ),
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
