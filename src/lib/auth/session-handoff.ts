/**
 * One sign-in for yovoice.app and app.yovoice.app (app repo ADR-286).
 *
 * Firebase Auth keeps a session per origin, so signing in here does not sign
 * the application in. When a freshly signed-in visitor opens the app from this
 * site, the launch route asks the backend for a one-time code
 * (`createSessionHandoffV1`), sets a short-lived verifier cookie both origins
 * can read, and puts the code in the URL fragment. The app redeems code +
 * verifier for a session of its own.
 *
 * This file is the pure half: names, limits and string building, with nothing
 * that touches Firebase or the DOM. `session-handoff-client.ts` is the half
 * that does.
 */

/** Fragment key the app's index.html looks for before Flutter starts. */
export const HANDOFF_FRAGMENT_KEY = "yo_handoff";
/** Cookie the app reads the verifier from. */
export const HANDOFF_COOKIE_NAME = "yo_handoff_v";
/** The code's lifetime on the backend; the cookie lives no longer. */
export const HANDOFF_TTL_SECONDS = 60;
/**
 * The backend issues a code only to a session that signed in this recently
 * (functions/auth/session_handoff.js). Asking for one later is a wasted call.
 */
export const HANDOFF_SOURCE_MAX_AUTH_AGE_SECONDS = 5 * 60;
/** The hand-off never holds the launch longer than this. */
export const HANDOFF_TIMEOUT_MS = 4000;

/** The one registrable domain the site and the app share in production. */
const SHARED_PARENT_DOMAIN = "yovoice.app";
/** 32 random bytes, or a SHA-256 digest, as unpadded base64url. */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export type HandoffCookieScope = {
  /** `Domain` attribute, or null for a host-only cookie. */
  domain: string | null;
};

function isUnder(hostname: string, parent: string): boolean {
  return hostname === parent || hostname.endsWith(`.${parent}`);
}

/**
 * Where a cookie set on `siteHostname` must live for a page on `appHostname`
 * to read it, or null when no cookie can be shared (a preview deployment on
 * another domain): then there is no hand-off and the app shows its sign-in.
 *
 * Cookies ignore ports, so a local site and a local app on the same host
 * share a host-only cookie.
 */
export function resolveHandoffCookieScope(
  siteHostname: string,
  appHostname: string,
): HandoffCookieScope | null {
  const site = siteHostname.trim().toLowerCase();
  const app = appHostname.trim().toLowerCase();
  if (!site || !app) return null;
  if (site === app) return { domain: null };
  if (isUnder(site, SHARED_PARENT_DOMAIN) && isUnder(app, SHARED_PARENT_DOMAIN)) {
    return { domain: SHARED_PARENT_DOMAIN };
  }
  return null;
}

/** The `document.cookie` assignment that stores the verifier. */
export function buildHandoffCookie(
  verifier: string,
  scope: HandoffCookieScope,
  secure: boolean,
): string {
  if (!TOKEN_PATTERN.test(verifier)) {
    throw new Error("The hand-off verifier is malformed.");
  }
  const parts = [
    `${HANDOFF_COOKIE_NAME}=${verifier}`,
    `Max-Age=${HANDOFF_TTL_SECONDS}`,
    "Path=/",
    "SameSite=Lax",
  ];
  if (scope.domain) parts.push(`Domain=${scope.domain}`);
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

/**
 * `appUrl` with the code in its fragment. A fragment is never sent to a
 * server and never appears in a Referer header.
 */
export function withHandoffFragment(appUrl: string, code: string): string {
  if (!TOKEN_PATTERN.test(code)) {
    throw new Error("The hand-off code is malformed.");
  }
  const destination = new URL(appUrl);
  destination.hash = `${HANDOFF_FRAGMENT_KEY}=${code}`;
  return destination.toString();
}

/**
 * Whether a session with these token claims can be handed over at all. The
 * backend decides for real; this only spares a call it would refuse.
 */
export function canRequestHandoff(
  claims: { authTimeSeconds: unknown; signInProvider: unknown },
  nowSeconds: number,
): boolean {
  const authTime = Number(claims.authTimeSeconds);
  if (!Number.isSafeInteger(authTime) || !Number.isSafeInteger(nowSeconds)) {
    return false;
  }
  // A session that itself began from a hand-off cannot start another.
  if (claims.signInProvider === "custom") return false;
  const age = nowSeconds - authTime;
  return age >= 0 && age <= HANDOFF_SOURCE_MAX_AUTH_AGE_SECONDS;
}

export function isHandoffToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
