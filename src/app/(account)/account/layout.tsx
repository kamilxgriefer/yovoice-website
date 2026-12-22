"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Download, LogOut, Monitor, Shield, Trash2, User } from "lucide-react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { VerifyEmailBanner } from "@/components/auth/verify-email-banner";
import { useAuth } from "@/hooks/use-auth";
import { useRequireAuth } from "@/hooks/use-require-auth";

import s from "./account.module.css";

const NAV = [
  { href: "/account/profile", label: "Profile", icon: User },
  { href: "/account/security", label: "Security", icon: Shield },
  { href: "/account/devices", label: "Devices & sessions", icon: Monitor },
  { href: "/account/notifications", label: "Notifications", icon: Bell },
  { href: "/account/downloads", label: "Downloads", icon: Download },
  // Last, and styled apart from the rest: it is the one entry whose page
  // cannot be undone.
  { href: "/account/delete", label: "Delete account", icon: Trash2, danger: true },
] as const;

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useRequireAuth();
  const { signOut } = useAuth();
  const pathname = usePathname();

  if (loading || !user) {
    return (
      <main id="main-content" className="flex min-h-screen items-center justify-center">
        <p className="text-text-secondary">Loading…</p>
      </main>
    );
  }

  return (
    <div>
      <SiteHeader />
      <main id="main-content" className="min-h-screen pb-24 pt-26">
        <div className={`frame ${s.account}`}>
          <VerifyEmailBanner />

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
            <nav aria-label="Account navigation" className={s.nav}>
              {NAV.map((item) => {
                const { href, label, icon: Icon } = item;
                const danger = "danger" in item && item.danger;
                const active = pathname === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    // Text colour comes from the unlayered `.account-nav-link*`
                    // classes: the global `a { color: inherit }` outranks any
                    // colour utility on an anchor.
                    className={`focus-ring flex min-h-12 items-center gap-3 rounded-[var(--radius-field)] border px-3 font-semibold transition ${
                      danger ? "lg:mt-3 " : ""
                    }${
                      danger
                        ? active
                          ? "account-nav-link-danger border-[color-mix(in_srgb,var(--error)_38%,transparent)] bg-[var(--danger-surface)]"
                          : "account-nav-link-danger border-transparent bg-[var(--danger-surface)] hover:border-[color-mix(in_srgb,var(--error)_38%,transparent)]"
                        : active
                          ? "account-nav-link border-border bg-[var(--surface)]"
                          : "account-nav-link border-transparent hover:bg-[var(--surface)]"
                    }`}
                  >
                    <Icon className="size-5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                    {label}
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={() => signOut()}
                className="focus-ring flex min-h-12 items-center gap-3 rounded-[var(--radius-field)] border border-transparent px-3 text-left font-semibold text-text-secondary transition hover:bg-[var(--surface)] hover:text-[var(--foreground)] lg:mt-3"
              >
                <LogOut className="size-5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                Sign out
              </button>
            </nav>

            <div className={s.content}>{children}</div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
