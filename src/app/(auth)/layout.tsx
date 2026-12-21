import type { Metadata } from "next";
import localFont from "next/font/local";
import { BrandLockup } from "@/components/layout/brand-lockup";
import { AuthVoiceHeader } from "@/components/auth/auth-stage";
import { AuthModeSwitch } from "@/components/auth/auth-mode-switch";
import { AuthRibbon } from "@/components/auth/auth-ribbon";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** The app's own family (OFL, see fonts/OFL-BricolageGrotesque.txt), loaded
 * for the auth surface only. Variable: weight 200-800, width 75-100 %. */
const bricolage = localFont({
  src: "./fonts/BricolageGrotesque-Variable.ttf",
  variable: "--font-bricolage",
  display: "swap",
  weight: "200 800",
  declarations: [{ prop: "font-stretch", value: "75% 100%" }],
});

/**
 * One surface for all seven auth pages, including the mail-action pages
 * people open from their inbox on a cold device.
 *
 * "Wstęga": no card and no split panel. A full-bleed canvas in the app's
 * Kinetyka palette (`.auth-kinetic` re-points the colour tokens for this
 * surface only), one decorative ribbon behind the content, and a single
 * left-aligned column (350-380 px) inside a 1180 px content box.
 *
 * Log in and Create account additionally share the spoken title and the mode
 * switch. They live here rather than in the pages because this layout
 * survives the navigation between the two routes, which is what lets them
 * animate from one mode to the other. While the switch is on screen the
 * column is pinned to the top (`.auth-shell`, `.auth-pane`) so the shared
 * fields do not jump when the taller form arrives.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main
      id="main-content"
      className={`${bricolage.variable} auth-kinetic auth-shell relative flex min-h-screen items-center justify-center overflow-hidden py-10 lg:py-16`}
    >
      <AuthRibbon />
      <div className="relative z-10 w-full min-w-0 max-w-[1180px] px-[22px] lg:px-[70px]">
        <section className="auth-pane w-full max-w-[380px]">
          <BrandLockup className="w-fit flex-wrap" />
          <AuthVoiceHeader />
          <AuthModeSwitch />
          {children}
        </section>
      </div>
    </main>
  );
}
