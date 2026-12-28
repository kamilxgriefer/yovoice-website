import type { NextConfig } from "next";

const authActionHeaders = [
  { key: "Cache-Control", value: "private, no-store, max-age=0" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Robots-Tag", value: "noindex" },
];

const authActionPaths = [
  "/auth/action",
  "/reset-password",
  "/verify-email",
  "/recover-email",
  "/revert-second-factor",
];

// Enforce in release builds. The dev server needs eval and a local WebSocket,
// so it only reports violations. Static Next pages use inline bootstrap
// scripts. Block HTML event handlers independently of those scripts.
//
// Google / Apple sign-in: the Firebase SDK loads gapi from apis.google.com
// (script-src) and frames `https://<authDomain>/__/auth/iframe` (frame-src) to
// receive the popup's result; the popup itself is a new window, which CSP does
// not govern. The authDomain is the project's Firebase handler domain, not
// auth.yovoice.app (src/lib/firebase/auth-domain.ts), and the page never
// loads a script from it or fetches from it, so it is listed in frame-src
// only.
const FIREBASE_AUTH_HANDLER_ORIGIN = "https://yovoice-ec54a.firebaseapp.com";
const webAppCheck = Boolean(
  process.env.NEXT_PUBLIC_RECAPTCHA_V3_SITE_KEY?.trim() &&
  !process.env.NEXT_PUBLIC_AUTH_EMULATOR_HOST,
);
const recaptchaSource = webAppCheck ? " https://www.google.com/recaptcha/" : "";
const recaptchaFrame = webAppCheck ? " https://recaptcha.google.com/recaptcha/" : "";

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self' https://checkout.stripe.com https://billing.stripe.com https://accounts.google.com https://appleid.apple.com",
  "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com https://accounts.google.com https://appleid.cdn-apple.com" + recaptchaSource,
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.googleusercontent.com https://firebasestorage.googleapis.com https://storage.googleapis.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.cloudfunctions.net https://*.run.app https://api.stripe.com" + recaptchaSource,
  `frame-src 'self' ${FIREBASE_AUTH_HANDLER_ORIGIN} https://accounts.google.com https://appleid.apple.com https://checkout.stripe.com https://billing.stripe.com` + recaptchaSource + recaptchaFrame,
  "worker-src 'self' blob:",
  "media-src 'self' blob:",
  "upgrade-insecure-requests",
].join("; ");

const globalSecurityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000",
  },
  {
    key: "Permissions-Policy",
    value:
      'accelerometer=(), browsing-topics=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(self "https://checkout.stripe.com"), usb=()',
  },
  {
    key: process.env.NODE_ENV === "development"
      ? "Content-Security-Policy-Report-Only"
      : "Content-Security-Policy",
    value: contentSecurityPolicy,
  },
];

// Small public settings files the YO Voice apps read (today:
// /app-config/start-weather.json, the switch for the city search of "Weather
// on Start"). The web app reads them from another origin, so any origin may;
// they hold no secrets. Five minutes of caching: the apps read a file at most
// once an hour, and a switch flipped here has to reach them quickly.
const appConfigHeaders = [
  { key: "Access-Control-Allow-Origin", value: "*" },
  { key: "Cache-Control", value: "public, max-age=300, s-maxage=300" },
];

// The song behind the sound deck. Its address carries a mark of its contents
// (?v=..., written by tools/prepare-homepage-track.py), so a new song has a new
// address and a browser may keep this one for a year. Without the mark the
// rule does not match and the default of `public` stands (max-age=0).
const songHeaders = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: globalSecurityHeaders,
      },
      ...authActionPaths.map((source) => ({
        source,
        headers: authActionHeaders,
      })),
      {
        source: "/app-config/:path*",
        headers: appConfigHeaders,
      },
      {
        source: "/audio/homepage.mp3",
        has: [{ type: "query", key: "v" }],
        headers: songHeaders,
      },
    ];
  },
  // www.yovoice.app served a byte-identical copy of the site. Send it to the
  // apex instead, keeping the path and query. The same redirect can also be
  // set on the www domain in the Vercel project (Settings, Domains).
  async redirects() {
    return [
      {
        source: "/:path*",
        // `has` values are anchored regular expressions, so the dots are
        // escaped: an unescaped "." would also match hosts like wwwxyovoice.app.
        has: [{ type: "host", value: "www\\.yovoice\\.app" }],
        destination: "https://yovoice.app/:path*",
        permanent: true,
      },
      // App builds up to 41 shared Voice Moments as https://yovoice.app/?moment=<id>,
      // and the app's profile links use ?user=<id>. The marketing homepage has no
      // handler for either, so they are forwarded to the web app, which parses
      // them (ADR-238 in the app repo). Next.js passes the request's query
      // through to the destination unchanged. Only an id-shaped value matches
      // (the value is an anchored regular expression); anything else stays on
      // the homepage. Temporary (307), so browsers do not cache it for good.
      ...["moment", "user"].map((key) => ({
        source: "/",
        has: [{ type: "query" as const, key, value: "[A-Za-z0-9_-]{1,128}" }],
        destination: "https://app.yovoice.app/",
        permanent: false,
      })),
    ];
  },
  images: {
    // No component sets a quality prop, so only Next's default is allowed.
    qualities: [75],
  },
};

export default nextConfig;
