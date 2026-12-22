import Link from "next/link";

import { BrandLockup } from "@/components/layout/brand-lockup";
import { siteConfig } from "@/config/site";

const columns = [
  // The 1.0 story (app ADR-268): no Features, Community (creators and Yeels)
  // or Achievements links. Those pages still exist until the owner decides.
  { title: "Product", links: [["How it works","/#how-it-works"],["Servers","/servers"],["Download","/download"],["Updates","/updates"]] },
  { title: "Company", links: [["About","/about"],["Roadmap","/roadmap"],["Careers","/careers"],["Contact","/contact"]] },
  { title: "Support", links: [["Help Center","/help-center"],["Safety","/safety"],["Status","/status"],["FAQ","/faq"]] },
  { title: "Legal", links: [["Privacy","/privacy"],["Terms","/terms"],["Cookies","/cookies"],["Delete account","/delete-account"]] },
];

/**
 * Written out, not drawn: an icon set without the networks' marks left a
 * camera and a code bracket nobody could read. LinkedIn is conditional:
 * `siteConfig.social.linkedin` is unset while the company page does not
 * exist, and every other destination is a real account.
 */
const socialLinks: { href: string; label: string }[] = [
  { href: siteConfig.social.instagram, label: "Instagram" },
  { href: siteConfig.social.github, label: "GitHub" },
  ...(siteConfig.social.linkedin ? [{ href: siteConfig.social.linkedin, label: "LinkedIn" }] : []),
  { href: siteConfig.social.email, label: siteConfig.social.email.replace("mailto:", "") },
];

export function SiteFooter() {
  return (
    <footer id="footer" className="relative border-t border-[var(--border)] bg-[var(--background)]">
      <div className="frame grid gap-12 py-14 lg:grid-cols-[minmax(0,1fr)_1.5fr] lg:gap-16 lg:py-20">
        <div className="max-w-sm">
          <BrandLockup className="w-fit" />
          <p className="mt-6 text-[17px] leading-7 text-[var(--text-secondary)]">A voice messenger for small groups. Your people listen when they have a moment.</p>
        </div>

        {/* Below sm the columns size to their words: two side by side where
            the longest label fits (a 320px phone at the default text size),
            one under the other at 200 % text, so no label runs into the
            next column or past the page's edge. */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,6.5rem),1fr))] gap-8 sm:grid-cols-4">
          {columns.map((column) => (
            <div key={column.title}>
              <h2 className="text-[15px] font-bold text-[var(--foreground)]">{column.title}</h2>
              <ul className="mt-2">
                {column.links.map(([label,href]) => <li key={label}><Link href={href} className="focus-ring link-muted inline-flex min-h-11 items-center rounded-lg text-[15px] transition">{label}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-[var(--border)]">
        {/* Room under the last row for the deck in the corner (sound-deck.tsx: 104 px high with its margin). */}
        <div className="frame flex flex-col gap-3 pt-6 pb-6 max-[112rem]:pb-32 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-[15px] text-[var(--text-tertiary)]">© {new Date().getFullYear()} YO Voice. All rights reserved.</p>
          <ul className="flex flex-wrap items-center gap-x-6">
            {socialLinks.map(({ href, label }) => {
              const opensNewTab = href.startsWith("http");
              return (
                <li key={label}>
                  <a href={href} target={opensNewTab ? "_blank" : undefined} rel={opensNewTab ? "noreferrer" : undefined} className="focus-ring link-muted inline-flex min-h-11 items-center rounded-lg text-[15px] transition">
                    {label}
                    {opensNewTab ? <span className="sr-only"> (opens in a new tab)</span> : null}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </footer>
  );
}
