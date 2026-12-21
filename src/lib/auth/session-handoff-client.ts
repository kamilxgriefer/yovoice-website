import { httpsCallable } from "firebase/functions";

import {
  buildHandoffCookie,
  canRequestHandoff,
  HANDOFF_TIMEOUT_MS,
  isHandoffToken,
  resolveHandoffCookieScope,
  toBase64Url,
  withHandoffFragment,
} from "@/lib/auth/session-handoff";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/config";
import { getFirebaseFunctions } from "@/lib/firebase/functions";

/**
 * The browser half of the sign-in hand-off (see session-handoff.ts).
 *
 * Resolves to the URL the launch route should open: `appUrl` with a one-time
 * code when this visitor is freshly signed in and the backend agreed,
 * otherwise `appUrl` unchanged. It never rejects and never takes longer than
 * HANDOFF_TIMEOUT_MS: a failed hand-off is an ordinary launch, and the app
 * shows its own sign-in.
 */
export async function resolveAppLaunchUrl(appUrl: string): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<string>((resolve) => {
    timer = setTimeout(() => resolve(appUrl), HANDOFF_TIMEOUT_MS);
  });
  try {
    return await Promise.race([attemptHandoff(appUrl).catch(() => appUrl), timeout]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

async function attemptHandoff(appUrl: string): Promise<string> {
  if (!isFirebaseConfigured || !globalThis.crypto?.subtle) return appUrl;
  const scope = resolveHandoffCookieScope(
    window.location.hostname,
    new URL(appUrl).hostname,
  );
  if (!scope) return appUrl;

  const auth = getFirebaseAuth();
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) return appUrl;

  const token = await user.getIdTokenResult();
  const fresh = canRequestHandoff(
    {
      authTimeSeconds: token.claims.auth_time,
      signInProvider: token.signInProvider,
    },
    Math.floor(Date.now() / 1000),
  );
  if (!fresh) return appUrl;

  const verifierBytes = crypto.getRandomValues(new Uint8Array(32));
  const verifier = toBase64Url(verifierBytes);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  const challenge = toBase64Url(new Uint8Array(digest));

  const createHandoff = httpsCallable<{ challenge: string }, { code?: unknown }>(
    getFirebaseFunctions(),
    "createSessionHandoffV1",
  );
  const { data } = await createHandoff({ challenge });
  if (!isHandoffToken(data?.code)) return appUrl;

  // The verifier never travels in the URL: the code alone opens nothing.
  document.cookie = buildHandoffCookie(
    verifier,
    scope,
    window.location.protocol === "https:",
  );
  return withHandoffFragment(appUrl, data.code);
}
