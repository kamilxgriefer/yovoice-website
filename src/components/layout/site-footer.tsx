import Link from "next/link";
import { BriefcaseBusiness, Camera, Code2, Mail, type LucideIcon } from "lucide-react";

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
 * LinkedIn is conditional: `siteConfig.social.linkedin` is unset while the
 * company page does not exist, and an icon that led to LinkedIn's front page
 * was a dead end dressed as a profile. Every other destination is a real
 * account and always renders.
 */
const socialLinks: { Icon: LucideIcon; href: string; label: string }[] = [
  { Icon: Code2, href: siteConfig.social.github, label: "GitHub" },
  ...(siteConfig.social.linkedin
    ? [{ Icon: BriefcaseBusiness, href: siteConfig.social.linkedin, label: "LinkedIn" }]
    : []),
  { Icon: Camera, href: siteConfig.social.instagram, label: "Instagram" },
  { Icon: Mail, href: siteConfig.social.email, label: "Email" },
];

export function SiteFooter() {
  return (
    <footer id="footer" className="border-t border-[var(--border)] bg-[var(--background)]">
      <div className="frame grid gap-12 py-14 lg:grid-cols-[minmax(0,1fr)_1.5fr] lg:gap-16">
        <div className="max-w-sm">
          <p className="text-sm leading-6 text-[var(--text-secondary)]">A voice messenger for small groups. Say it with your voice; your people listen when they have a moment.</p>
          <p className="eyebrow mt-5">Voice first.</p>
        </div>

        {/* Below sm the columns size to their words: two side by side where
            the longest label fits (a 320px phone at the default text size),
            one under the other at 200 % text, so no label runs into the
            next column or past the page's edge. */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,6.5rem),1fr))] gap-8 sm:grid-cols-4">
          {columns.map((column) => (
            <div key={column.title}>
              <h2 className="text-sm font-bold text-white">{column.title}</h2>
              <ul className="mt-2">
                {column.links.map(([label,href]) => <li key={label}><Link href={href} className="link-muted inline-flex min-h-11 items-center text-sm transition">{label}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* One line: lockup, copyright, profiles. */}
      <div className="border-t border-[var(--border)]">
        <div className="frame flex flex-col gap-5 py-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <BrandLockup className="w-fit" />
            <p className="text-sm text-[var(--text-tertiary)]">© {new Date().getFullYear()} YO Voice. All rights reserved.</p>
          </div>
          <div className="flex items-center gap-2">
            {socialLinks.map(({ Icon, href, label }) => {
              const opensNewTab = href.startsWith("http");
              return (
                <a key={label} href={href} target={opensNewTab ? "_blank" : undefined} rel={opensNewTab ? "noreferrer" : undefined} className="focus-ring flex size-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] link-muted transition hover:border-[var(--border-strong)]" aria-label={`${label}${opensNewTab ? " (opens in a new tab)" : ""}`}>
                  <Icon className="size-4" aria-hidden="true"/>
                </a>
              )
            })}
          </div>
        </div>
      </div>
    </footer>
  );
}
