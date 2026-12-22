"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { CheckCircle2, CircleDashed, ExternalLink, Loader2, RefreshCw, XCircle } from "lucide-react";

import s from "./live-status.module.css";

type CheckState = "checking" | "ok" | "down" | "unmonitored";

// Only the Website row is checked, against /api/health. The site has no
// endpoint that checks the other systems, so their rows say so instead of
// showing a green badge that nothing measured.
const systems = [
  { name: "Website", description: "yovoice.app and its pages", monitored: true },
  { name: "Accounts and sign-in", description: "Registration, login, email verification", monitored: false },
  { name: "Voice services", description: "Real-time voice via LiveKit", monitored: false },
  { name: "Email delivery", description: "Verification and password-reset email", monitored: false },
] as const;

const HEADLINE: Record<Exclude<CheckState, "unmonitored">, string> = {
  checking: "Asking the website…",
  ok: "The website is up.",
  down: "The website didn't answer.",
};

/** The app's own voice waveform (yo_waveform.dart), twice over. */
const WAVE = [
  0.3, 0.55, 0.4, 0.75, 0.5, 0.85, 0.45, 0.6, 0.35, 0.7, 0.5, 0.9, 0.4, 0.65, 0.3,
  0.55, 0.8, 0.45, 0.6, 0.35, 0.5, 0.7, 0.4, 0.85, 0.55, 0.3, 0.65, 0.5, 0.75, 0.4,
];
const BARS = [...WAVE, ...WAVE];

// The viewer's own clock and zone (no timeZone option), written in English
// like the rest of the page rather than in the browser's language.
function checkTime(): string {
  return new Date().toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "long",
  });
}

type Answer = { state: "ok" | "down"; at: string; ms: number | null };

async function askWebsite(): Promise<Answer> {
  const started = performance.now();
  try {
    const response = await fetch("/api/health", { cache: "no-store" });
    const ms = Math.round(performance.now() - started);
    return { state: response.ok ? "ok" : "down", at: checkTime(), ms: response.ok ? ms : null };
  } catch {
    return { state: "down", at: checkTime(), ms: null };
  }
}

export function LiveStatus() {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const website: Exclude<CheckState, "unmonitored"> = answer?.state ?? "checking";

  useEffect(() => {
    let cancelled = false;
    void askWebsite().then((result) => {
      if (!cancelled) setAnswer(result);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const checking = answer === null;
  const checkAgain = useCallback(() => {
    if (checking) return;
    setAnswer(null);
    void askWebsite().then(setAnswer);
  }, [checking]);

  return (
    <div className={`frame ${s.layout}`}>
      <section className={s.now} data-state={website} aria-labelledby="website-now">
        <div role="status">
          <h2 id="website-now" className="display-section">{HEADLINE[website]}</h2>
          <p className={s.when}>
            {answer
              ? `Checked live: ${answer.at}${answer.ms === null ? "." : `. It answered in ${answer.ms} ms.`}`
              : "Checking the website…"}
          </p>
        </div>
        <div className={s.wave} aria-hidden="true">
          {BARS.map((height, index) => (
            <span key={index} style={{ "--h": height, "--i": index } as CSSProperties} />
          ))}
        </div>
        <button type="button" onClick={checkAgain} aria-disabled={checking} className="premium-button-secondary focus-ring">
          <RefreshCw className="size-4" aria-hidden="true" /> Check again
        </button>
      </section>

      <section aria-labelledby="all-systems">
        <h2 id="all-systems" className="display-section">What we check</h2>
        <p className={s.note}>
          Only the website can be checked from this page. The other parts are not monitored here, so we
          don&apos;t show a green light for them.
        </p>
        <ul className={s.systems}>
          {systems.map((system) => (
            <li key={system.name}>
              <div>
                <h3>{system.name}</h3>
                <p>{system.description}</p>
              </div>
              <StatusBadge state={system.monitored ? website : "unmonitored"} />
            </li>
          ))}
        </ul>
      </section>

      <section className={s.partners} aria-labelledby="partners">
        <h2 id="partners" className="display-card">The services we run on</h2>
        <p>YO Voice runs on Firebase, LiveKit and Vercel. For incidents on those platforms, see their status pages.</p>
        <div className={s.links}>
          <a href="https://status.firebase.google.com/" target="_blank" rel="noreferrer" className="link-accent focus-ring">
            Firebase status <NewTab />
          </a>
          <a href="https://status.livekit.io/" target="_blank" rel="noreferrer" className="link-accent focus-ring">
            LiveKit status <NewTab />
          </a>
          <a href="https://www.vercel-status.com/" target="_blank" rel="noreferrer" className="link-accent focus-ring">
            Vercel status <NewTab />
          </a>
        </div>
      </section>
    </div>
  );
}

function NewTab() {
  return (
    <>
      <ExternalLink className="size-4" aria-hidden="true" />
      <span className="sr-only">(opens in a new tab)</span>
    </>
  );
}

function StatusBadge({ state }: { state: CheckState }) {
  if (state === "checking") {
    return (
      <span className={s.badge}>
        <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Checking…
      </span>
    );
  }
  if (state === "unmonitored") {
    return (
      <span className={s.badge}>
        <CircleDashed className="size-4" aria-hidden="true" /> Not monitored here
      </span>
    );
  }
  if (state === "down") {
    return (
      <span className={s.badge} data-tone="error">
        <XCircle className="size-4" aria-hidden="true" /> Unreachable
      </span>
    );
  }
  return (
    <span className={s.badge} data-tone="success">
      <CheckCircle2 className="size-4" aria-hidden="true" /> Operational (live)
    </span>
  );
}
