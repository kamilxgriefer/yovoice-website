"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { httpsCallable } from "firebase/functions";

import { getFirebaseFunctions } from "@/lib/firebase/functions";
import { adminErrorMessage } from "@/lib/admin/api";
import { roleLabel } from "@/lib/admin/capabilities";
import { formatDate } from "@/lib/admin/format";
import { card, fieldClass } from "@/components/admin/ui";

/**
 * The owner tools of the original /admin page (find an account, grant or
 * revoke Premium, one-time owner bootstrap), kept as they were and moved
 * into the console. Every call is authorized again by its Cloud Function.
 */

// Must match SUPER_ADMIN_EMAIL in functions/utils/roles.js (app repo).
// Only used to decide whether to OFFER the bootstrap button — the Cloud
// Function re-checks the caller server-side.
export const OWNER_EMAIL = "grieferxgriefer@gmail.com";

type PremiumPlan = "monthly" | "yearly" | "none";

type LookupResult = {
  uid: string;
  email: string | null;
  displayName: string | null;
  username: string | null;
  role: string;
  banned: boolean;
};

/** Firestore Timestamps cross the callable boundary as plain objects. */
function parseTimestampish(value: unknown): Date | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const seconds = record._seconds ?? record.seconds;
  if (typeof seconds === "number") return new Date(seconds * 1000);
  return null;
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <p role="alert" className="status-alert" data-tone="error">
      {message}
    </p>
  );
}

function SuccessBanner({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="status-alert" data-tone="success">
      {children}
    </p>
  );
}

/** Owner sign-in exists but the superAdmin role is not active yet. */
export function OwnerBootstrapCard({ onActivated }: { onActivated: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [activating, setActivating] = useState(false);

  async function activate() {
    setError(null);
    setActivating(true);
    try {
      await httpsCallable(getFirebaseFunctions(), "bootstrapSuperAdmin")();
      onActivated();
    } catch (err) {
      setError(adminErrorMessage(err));
      setActivating(false);
    }
  }

  return (
    <div className={card}>
      <h2 className="text-xl font-bold">Dostęp właściciela nie jest aktywny</h2>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        To konto właściciela, ale bieżąca sesja nie ma jeszcze roli superAdmin.
        Aktywuj ją raz, a sesja odświeży się z uprawnieniami.
      </p>
      <div className="mt-5 space-y-4">
        {error ? <ErrorBanner message={error} /> : null}
        <button
          type="button"
          onClick={activate}
          disabled={activating}
          className="premium-button min-h-11 disabled:opacity-60"
        >
          {activating ? "Aktywuję…" : "Aktywuj dostęp właściciela"}
        </button>
      </div>
    </div>
  );
}

export function FindUserCard({ onUseUid }: { onUseUid: (uid: string) => void }) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<LookupResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setError(null);
    setResult(null);
    setSearching(true);
    try {
      const lookup = httpsCallable<{ email: string } | { uid: string }, LookupResult>(
        getFirebaseFunctions(),
        "getUserRole",
      );
      const response = await lookup(trimmed.includes("@") ? { email: trimmed } : { uid: trimmed });
      setResult(response.data);
    } catch (err) {
      setError(adminErrorMessage(err));
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className={card}>
      <h2 className="text-xl font-bold">Znajdź konto</h2>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Wyszukaj konto po adresie e-mail albo uid, żeby potwierdzić, kogo zmieniasz.
      </p>
      <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
        {error ? <ErrorBanner message={error} /> : null}
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="glass-field">
            <input
              type="text"
              aria-label="Adres e-mail lub uid"
              placeholder="email@example.com albo uid"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className={fieldClass}
            />
          </div>
          <button
            type="submit"
            disabled={searching || !query.trim()}
            className="premium-button min-h-11 shrink-0 disabled:opacity-60"
          >
            {searching ? "Szukam…" : "Szukaj"}
          </button>
        </div>
      </form>
      {result ? (
        <div className="mt-5 rounded-[var(--radius-field)] border border-[var(--border)] bg-[var(--background)] p-5">
          <p className="font-semibold text-white">
            {result.displayName ?? "Konto bez nazwy"}
            {result.username ? (
              <span className="ml-2 text-sm font-normal text-[var(--text-tertiary)]">@{result.username}</span>
            ) : null}
          </p>
          <dl className="mt-3 space-y-1.5 text-sm text-[var(--text-secondary)]">
            <div className="flex gap-2">
              <dt className="w-16 shrink-0 text-[var(--text-tertiary)]">e-mail</dt>
              <dd className="break-all">{result.email ?? "—"}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-16 shrink-0 text-[var(--text-tertiary)]">uid</dt>
              <dd className="break-all font-mono text-xs leading-5">{result.uid}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-16 shrink-0 text-[var(--text-tertiary)]">rola</dt>
              <dd>
                {roleLabel(result.role)}
                {result.banned ? <span className="ml-2 text-[var(--error)]">zablokowane</span> : null}
              </dd>
            </div>
          </dl>
          <button
            type="button"
            onClick={() => onUseUid(result.uid)}
            className="premium-button-secondary focus-ring mt-4 min-h-11"
          >
            Użyj tego uid poniżej
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function GrantPremiumCard({
  uid,
  onUidChange,
}: {
  uid: string;
  onUidChange: (uid: string) => void;
}) {
  const [plan, setPlan] = useState<PremiumPlan>("monthly");
  const [days, setDays] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    uid: string;
    plan: PremiumPlan;
    status: string;
    currentPeriodEnd: Date | null;
  } | null>(null);
  const [granting, setGranting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const targetUid = uid.trim();
    if (!targetUid) return;
    setError(null);
    setResult(null);
    setGranting(true);
    try {
      const grant = httpsCallable<
        { uid: string; plan: PremiumPlan; days?: number },
        Record<string, unknown>
      >(getFirebaseFunctions(), "adminSetPremiumEntitlements");
      const parsedDays = Number(days);
      const response = await grant({
        uid: targetUid,
        plan,
        ...(plan !== "none" && Number.isFinite(parsedDays) && parsedDays > 0 ? { days: parsedDays } : {}),
      });
      const data = response.data;
      setResult({
        uid: targetUid,
        plan,
        status: typeof data.status === "string" ? data.status : "nieznany",
        currentPeriodEnd: parseTimestampish(data.currentPeriodEnd),
      });
    } catch (err) {
      setError(adminErrorMessage(err));
    } finally {
      setGranting(false);
    }
  }

  return (
    <div className={card}>
      <h2 className="text-xl font-bold">Premium dla konta</h2>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Zapisuje dokument uprawnień konta po stronie serwera do końca okresu.
        „Brak” odbiera Premium od razu.
      </p>
      <form className="mt-5 max-w-md space-y-4" onSubmit={handleSubmit}>
        {error ? <ErrorBanner message={error} /> : null}
        {result ? (
          <SuccessBanner>
            {result.plan === "none" ? (
              <>
                Premium odebrane: <span className="font-mono text-xs">{result.uid}</span>.
              </>
            ) : (
              <>
                Premium ({result.plan}) dla <span className="font-mono text-xs">{result.uid}</span>, status{" "}
                {result.status}, do {formatDate(result.currentPeriodEnd)}.
              </>
            )}
          </SuccessBanner>
        ) : null}
        <div className="glass-field">
          <input
            type="text"
            aria-label="uid konta"
            placeholder="uid konta"
            required
            value={uid}
            onChange={(event) => onUidChange(event.target.value)}
            className={`${fieldClass} font-mono text-sm`}
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="glass-field">
            <select
              aria-label="Plan"
              value={plan}
              onChange={(event) => setPlan(event.target.value as PremiumPlan)}
              className={`${fieldClass} appearance-none [color-scheme:dark]`}
            >
              <option value="monthly">Miesięczny (30 dni)</option>
              <option value="yearly">Roczny (365 dni)</option>
              <option value="none">Brak — odbierz</option>
            </select>
          </div>
          <div className="glass-field">
            <input
              type="number"
              aria-label="Liczba dni (opcjonalnie)"
              min={1}
              max={400}
              placeholder="Dni (opcjonalnie)"
              value={days}
              disabled={plan === "none"}
              onChange={(event) => setDays(event.target.value)}
              className={`${fieldClass} disabled:opacity-40`}
            />
          </div>
        </div>
        <button type="submit" disabled={granting || !uid.trim()} className="premium-button min-h-11 disabled:opacity-60">
          {granting ? "Zapisuję…" : plan === "none" ? "Odbierz Premium" : "Nadaj Premium"}
        </button>
      </form>
    </div>
  );
}
