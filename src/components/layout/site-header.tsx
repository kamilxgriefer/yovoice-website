"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";

import { LightBar } from "@/components/brand/light-bar";
import { BrandLockup } from "@/components/layout/brand-lockup";
import { siteConfig } from "@/config/site";
import { useAuth } from "@/hooks/use-auth";
import { APP_ENTRY_PATH } from "@/lib/auth/auth-redirect";

/**
 * One breakpoint governs the whole chrome — navigation, action cluster,
 * hamburger and mobile panel all switch here. Splitting them would create
 * widths that show two menus at once.
 *
 * The number is measured in Chrome at 14px Inter, not guessed. Content
 * width of the row, inside 32px gutters and two 16px gaps:
 *
 *   signed out        lockup 117 + nav 476 + actions 406 = 1095px
 *   signed in         lockup 117 + nav 476 + actions 416 = 1105px
 *   mid sign-out      the button reads "Signing out…"    = 1147px
 *
 * So 1024px is impossible: it would need items dropped, type below 14px or
 * targets below 44px, and the brief forbids all three — the row would wrap
 * onto two lines instead. 1160px is the smallest width that clears every
 * state, leaving 65/55px of slack in the two steady variants and still
 * fitting the transient one. The breakpoint is written as 72.5rem, which is
 * 1160px at the default text size: the row is text, so a visitor who sets a
 * larger default text size gets the menu button until the row fits (at
 * 150 % text the row needs about 1740px; the px breakpoint let it wrap).
 *
 * The row sits on the page's frame (`.frame`, 2026-09-27): the lockup
 * starts on the same edge as every section's content and the last action
 * ends on its mirror — 100px at 1440, 340px at 1920. Below the breakpoint
 * the row is only the lockup and the menu button, so it takes the frame's
 * edge itself (`--edge`: the gutter, 20/32/48px, or the frame's margin once
 * the window is wider than the frame). The menu state is not only a narrow
 * window's: at 150 % text a 1440px window shows it too, and its lockup still
 * starts at 100px, over every section's content. From the breakpoint the
 * gutter is the frame's, but never more than leaves the row 69.5rem (1112px
 * at the default size; the "Signing out…" row measured 1104px in September
 * 2026, with today's six links), and never under 2rem: 32px up to 1176px,
 * easing to 48px by 1208px and following the frame's edge from 1336px. The
 * row never has less room than it had with the old fixed 2rem gutters
 * wherever the longest row fitted. (The base padding is the token rather
 * than `sm:`/`lg:` steps: Tailwind orders an arbitrary breakpoint apart from
 * the named ones, and an `lg:` padding could win over it.)
 *
 * The bar is `--header-height` tall, which grows with the visitor's text
 * size (globals.css), so the rem-sized controls and their focus rings stay
 * inside it at 150-200 % text.
 *
 * Tailwind v4 scans source text for candidates, so the classes are written
 * out in full here and reused by reference; a template literal would leave
 * the utilities unbuilt.
 */
const DESKTOP_ROW = "hidden min-[72.5rem]:flex";
const MOBILE_ONLY = "min-[72.5rem]:hidden";
/** Must stay in sync with the two class constants above. */
const DESKTOP_MEDIA_QUERY = "(min-width: 72.5rem)";

const FOCUSABLE_SELECTOR =
  'a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])';

const NAV_LINK =
  "focus-ring inline-flex min-h-11 items-center rounded-full px-3 text-[15px] font-medium link-muted transition hover:bg-[var(--surface)]";

/**
 * The row's action buttons are 3rem tall in a 3.5rem bar, a quarter rem
 * above and below them (4px at the default text size). The site's ring, 2px
 * at a 4px offset, needs 6px, so under 150 % text it stood past the bar: cut
 * off by the top of the window and over the hairline at the bottom. A 2px
 * offset keeps it inside at every size. `!` because the global ring rule is
 * unlayered.
 */
const ACTION_RING = "focus-ring focus-visible:outline-offset-2!";

export function SiteHeader() {
  const [isOpen, setIsOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const { user, signOut } = useAuth();
  const router = useRouter();
  const isHome = usePathname() === "/";
  const [isScrolled, setIsScrolled] = useState(false);

  const closeMenu = useCallback(() => setIsOpen(false), []);

  /**
   * The homepage fills the window with one colour after another. There the
   * bar has no ground of its own at the top (the page's night is the ground)
   * and becomes a dark pill as soon as the page moves under it. The rest is
   * CSS: "The header on the homepage" in globals.css.
   */
  useEffect(() => {
    if (!isHome) return;
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  /**
   * While the panel is open it covers the page, so the page must not scroll
   * behind it and focus must not leave it. Both are new: the old panel was a
   * dropdown that left the document scrollable and let Tab walk into the
   * content underneath.
   *
   * The trap spans the whole <header>, not just the panel, because the close
   * button lives in the header row — trapping the panel alone would make the
   * only way out unreachable by keyboard. Elements hidden at this width
   * (the desktop row) report no offsetParent and are skipped.
   */
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    /* The Tab trap below does nothing for screen-reader swipes or switch
       access, which never press Tab. Make everything outside the header
       inert instead: walk from the header up to <body> and mark each
       ancestor's siblings (page content, footer, skip link), whatever the
       layout nesting. Only elements this effect changed are restored. */
    const madeInert: HTMLElement[] = [];
    for (
      let node: HTMLElement | null = headerRef.current;
      node && node !== document.body;
      node = node.parentElement
    ) {
      const parent = node.parentElement;
      if (!parent) break;
      for (const sibling of Array.from(parent.children)) {
        if (
          sibling !== node &&
          sibling instanceof HTMLElement &&
          !sibling.inert &&
          // The route announcer is a live region that must keep speaking
          // the page change a menu link triggers.
          !["SCRIPT", "STYLE", "LINK", "TEMPLATE", "NEXT-ROUTE-ANNOUNCER"].includes(
            sibling.tagName,
          )
        ) {
          sibling.inert = true;
          madeInert.push(sibling);
        }
      }
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        mobileToggleRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;

      const header = headerRef.current;
      if (!header) return;

      const focusable = Array.from(
        header.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((element) => element.offsetParent !== null);
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey) {
        if (active === first || !active || !header.contains(active)) {
          event.preventDefault();
          last.focus();
        }
        return;
      }
      if (active === last || !active || !header.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    /** A resize past the breakpoint reveals the desktop row; the panel's own
     *  `hidden` class would leave the body locked with nothing to unlock it. */
    const media = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const onBreakpointChange = () => {
      if (media.matches) setIsOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    media.addEventListener("change", onBreakpointChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      media.removeEventListener("change", onBreakpointChange);
      document.body.style.overflow = previousOverflow;
      for (const element of madeInert) element.inert = false;
    };
  }, [isOpen]);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      setIsOpen(false);
      router.push("/");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header
      ref={headerRef}
      data-home={isHome ? (isOpen ? "open" : isScrolled ? "pill" : "top") : undefined}
      className="fixed inset-x-0 top-0 z-50 bg-[var(--background)]/92 backdrop-blur-xl"
    >
      <LightBar className="header-light" />
      <div className="flex h-[var(--header-height)] w-full items-center justify-between gap-4 px-[var(--edge)] min-[72.5rem]:px-[max(2rem,min(max(var(--gutter),calc((100%_-_var(--frame))_/_2)),calc((100%_-_69.5rem)_/_2)))]">
        <BrandLockup variant="compact" priority />

        <nav className={`${DESKTOP_ROW} items-center gap-0.5`} aria-label="Primary navigation">
          {siteConfig.navigation.map((item) => (
            <Link key={item.href} href={item.href} className={NAV_LINK}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className={`${DESKTOP_ROW} items-center gap-2`}>
          {user ? (
            <>
              <Link href="/account/profile" className={`premium-button-ghost ${ACTION_RING}`}>
                My account
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className={`premium-button-ghost ${ACTION_RING} disabled:opacity-50`}
              >
                <LogOut className="size-4" aria-hidden="true" />
                {signingOut ? "Signing out…" : "Log out"}
              </button>
              <Link href={APP_ENTRY_PATH} className={`premium-button ${ACTION_RING}`}>
                Open YO Voice
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className={`premium-button-ghost ${ACTION_RING}`}>
                Log in
              </Link>
              <Link href={APP_ENTRY_PATH} className={`premium-button ${ACTION_RING}`}>
                Open YO Voice
              </Link>
            </>
          )}
        </div>

        <button
          ref={mobileToggleRef}
          type="button"
          className={`focus-ring flex size-11 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] ${MOBILE_ONLY}`}
          onClick={() => setIsOpen((v) => !v)}
          aria-expanded={isOpen}
          aria-controls="mobile-navigation"
          aria-label={isOpen ? "Close menu" : "Open menu"}
        >
          {isOpen ? (
            <X className="size-5" aria-hidden="true" />
          ) : (
            <Menu className="size-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {isOpen && (
        /* The panel is sized by an explicit height rather than `bottom-0`:
           the header carries `backdrop-blur`, and a backdrop-filter makes an
           element the containing block for its fixed-position descendants,
           so `top`/`bottom` would resolve against the header's own box and
           collapse the panel to its padding. Both read `--header-height`,
           which grows with the visitor's text size, so the panel always
           starts under the bar and never covers the Close button's ring. */
        <div
          id="mobile-navigation"
          className={`fixed inset-x-0 top-[var(--header-height)] z-40 h-[calc(100svh-var(--header-height))] overflow-y-auto bg-[var(--surface)] px-5 py-6 ${MOBILE_ONLY}`}
        >
          <nav
            className="mx-auto flex w-full max-w-[560px] flex-col"
            aria-label="Mobile navigation"
          >
            {siteConfig.navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMenu}
                className="focus-ring link-muted flex min-h-14 items-center border-b border-[var(--border)] text-xl font-bold transition"
              >
                {item.label}
              </Link>
            ))}

            {user ? (
              <>
                <Link
                  href="/account/profile"
                  onClick={closeMenu}
                  className="focus-ring link-muted flex min-h-14 items-center border-b border-[var(--border)] text-xl font-bold transition"
                >
                  My account
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="focus-ring flex min-h-14 items-center gap-2 border-b border-[var(--border)] text-left text-xl font-bold text-[var(--text-secondary)] transition hover:text-[var(--foreground)] disabled:opacity-50"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  {signingOut ? "Signing out…" : "Log out"}
                </button>
                <Link
                  href={APP_ENTRY_PATH}
                  onClick={closeMenu}
                  className="premium-button focus-ring mt-6"
                >
                  Open YO Voice
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={closeMenu}
                  className="focus-ring link-muted flex min-h-14 items-center border-b border-[var(--border)] text-xl font-bold transition"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  onClick={closeMenu}
                  className="premium-button-secondary focus-ring mt-6"
                >
                  Create account
                </Link>
                <Link
                  href={APP_ENTRY_PATH}
                  onClick={closeMenu}
                  className="premium-button focus-ring mt-3"
                >
                  Open YO Voice
                </Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
