import { FirebaseError } from "firebase/app";

/**
 * What a refused console action says. Kept free of the Firebase client so
 * the sentences can be tested without a browser.
 */

/** The server's reason for "this needs a sign-in from the last five minutes". */
export const FRESH_SIGN_IN_REASON = "recent-authentication-required";

const REASON_MESSAGES: Record<string, string> = {
  [FRESH_SIGN_IN_REASON]:
    "Ta akcja wymaga logowania z ostatnich 5 minut. Zaloguj się ponownie i powtórz ją.",
  "multi-factor-authentication-required":
    "Ta akcja wymaga logowania z drugim składnikiem. Zaloguj się ponownie z kodem i powtórz ją.",
};

/** The machine-readable reason a callable attached to its error, if any. */
export function adminErrorReason(error: unknown): string | null {
  const details = (error as { details?: unknown } | null | undefined)?.details;
  if (!details || typeof details !== "object") return null;
  const reason = (details as { reason?: unknown }).reason;
  return typeof reason === "string" && reason ? reason : null;
}

/** True when signing in again, and nothing else, lets the action through. */
export function needsFreshSignIn(error: unknown): boolean {
  return adminErrorReason(error) === FRESH_SIGN_IN_REASON;
}

/** A Polish sentence for a failed call; never shows a raw stack. */
export function adminErrorMessage(error: unknown): string {
  const known = REASON_MESSAGES[adminErrorReason(error) ?? ""];
  if (known) return known;
  if (error instanceof FirebaseError) {
    const code = error.code.replace(/^functions\//, "");
    switch (code) {
      case "permission-denied":
        return "Twoja rola nie pozwala na tę akcję. Jeśli rola się zmieniła, odśwież sesję.";
      case "unauthenticated":
        return "Sesja wygasła. Zaloguj się ponownie.";
      case "aborted":
        return "Ktoś inny właśnie się tym zajmuje. Odśwież i spróbuj ponownie.";
      case "failed-precondition":
        return error.message || "Ten stan już się zmienił. Odśwież widok.";
      case "not-found":
        return "Nie znaleziono. Mogło zostać usunięte.";
      case "invalid-argument":
        return error.message || "Sprawdź wpisane dane.";
      case "resource-exhausted":
        return "Za dużo prób naraz. Odczekaj chwilę.";
      case "unavailable":
      case "deadline-exceeded":
        return "Serwer nie odpowiada. Sprawdź połączenie i spróbuj ponownie.";
      default:
        return error.message || "Coś poszło nie tak. Spróbuj ponownie.";
    }
  }
  return "Coś poszło nie tak. Spróbuj ponownie.";
}

/** What a view keeps after an action: the sentence and whether a new sign-in helps. */
export type ActionMessage = { tone: "success" | "danger"; text: string; freshSignIn?: boolean };

export function actionFailure(error: unknown): ActionMessage {
  return { tone: "danger", text: adminErrorMessage(error), freshSignIn: needsFreshSignIn(error) };
}
