import type { Metadata } from "next";
import localFont from "next/font/local";

import { SoundDeck } from "@/components/sound/sound-deck";
import { AuthProvider } from "@/providers/auth-provider";
import { MotionProvider } from "@/providers/motion-provider";

import "./globals.css";

/** The app's own family on every page (OFL, see fonts/OFL-BricolageGrotesque.txt),
 * cut to Latin and Latin Extended-A. Variable: weight 400-800, width 75-100 %
 * and the optical size, which the browser follows on its own. */
const bricolage = localFont({
  src: "./fonts/bricolage-grotesque-latin.woff2",
  variable: "--font-bricolage",
  display: "swap",
  weight: "400 800",
  declarations: [{ prop: "font-stretch", value: "75% 100%" }],
});

const DESCRIPTION =
  "A voice messenger for small groups. Record a voice message, send it to someone you know, and meet your group on a Server. On the web at app.yovoice.app; phone apps are in testing.";

export const metadata: Metadata = {
  metadataBase: new URL("https://yovoice.app"),
  title: {
    default: "YO Voice — Say it with your voice",
    template: "%s | YO Voice",
  },
  description: DESCRIPTION,
  applicationName: "YO Voice",
  keywords: [
    "YO Voice",
    "voice messenger",
    "voice messages",
    "voice chat",
    "voice channels",
    "servers for friends",
  ],
  openGraph: {
    title: "Say it with your voice.",
    description: DESCRIPTION,
    url: "https://yovoice.app",
    siteName: "YO Voice",
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "YO Voice. Say it with your voice.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Say it with your voice.",
    description: DESCRIPTION,
    images: ["/opengraph-image"],
  },
  // No site-wide robots entry: index/follow is the default, and an explicit
  // "index, follow" here was emitted next to Next's own "noindex" on 404s.
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // data-scroll-behavior: Next 16 only switches the smooth scrolling in
    // globals.css off during route changes when asked to, so a navigation or
    // a back/forward arrival jumps instead of sweeping through the page.
    <html lang="en" data-scroll-behavior="smooth">
      <body className={bricolage.variable}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "YO Voice",
              url: "https://yovoice.app",
              logo: "https://yovoice.app/logos/yo-voice-symbol.png",
              sameAs: [
                "https://github.com/kamilxgriefer",
                "https://www.instagram.com/yovoice.app/",
              ],
            }).replace(/</g, "\\u003c"),
          }}
        />
        <a
          href="#main-content"
          className="skip-link focus-ring fixed left-4 top-4 z-[100] -translate-y-24 rounded-full px-5 py-3 text-sm font-black shadow-xl transition focus:translate-y-0"
        >
          Skip to content
        </a>
        <MotionProvider>
          <AuthProvider>{children}</AuthProvider>
          <SoundDeck />
        </MotionProvider>
      </body>
    </html>
  );
}
