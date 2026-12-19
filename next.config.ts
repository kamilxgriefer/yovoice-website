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

// Start CSP in report-only mode: the policy is deliberately compatible with
// Firebase Auth/Firestore/Functions and Stripe redirects, but it must collect
// real production violations before it can safely become enforcing. The
// remaining headers are low-risk, global browser hardening controls.
//
// Google / Apple sign-in: the Firebase SDK loads gapi from apis.google.com
// (script-src) and frames `https://<authDomain>/__/auth/iframe` (frame-src) to
// receive the popup's result; the popup itself is a new window, which CSP does
// not govern. The authDomain is the project's Firebase handler domain, not
// auth.yovoice.app (src/lib/firebase/auth-domain.ts), and the page never
// loads a script from it or fetches from it, so it is listed in frame-src
// only.
const FIREBASE_AUTH_HANDLER_ORIGIN = "https://yovoice-ec54a.firebaseapp.com";

const contentSecurityPolicyReportOnly = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self' https://checkout.stripe.com https://billing.stripe.com https://accounts.google.com https://appleid.apple.com",
  "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com https://accounts.google.com https://appleid.cdn-apple.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.googleusercontent.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.cloudfunctions.net https://*.run.app https://api.stripe.com",
  `frame-src 'self' ${FIREBASE_AUTH_HANDLER_ORIGIN} https://accounts.google.com https://appleid.apple.com https://checkout.stripe.com https://billing.stripe.com`,
  "worker-src 'self' blob:",
  "media-src 'self' blob:",
  "upgrade-insecure-requests",
].join("; ");

/**
 * Every route keeps the microphone off, except the homepage: its voice orb
 * (owner's choice 2026-12-19) listens while the visitor holds it, in the
 * browser only. There the policy allows our own origin and nothing else.
 */
function permissionsPolicy(microphone: "()" | "(self)") {
  return `accelerometer=(), browsing-topics=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=${microphone}, payment=(self "https://checkout.stripe.com"), usb=()`;
}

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
    value: permissionsPolicy("()"),
  },
  {
    key: "Content-Security-Policy-Report-Only",
    value: contentSecurityPolicyReportOnly,
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: globalSecurityHeaders,
      },
      // After the global entry, so this value wins on the homepage only.
      {
        source: "/",
        headers: [{ key: "Permissions-Policy", value: permissionsPolicy("(self)") }],
      },
      ...authActionPaths.map((source) => ({
        source,
        headers: authActionHeaders,
      })),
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
