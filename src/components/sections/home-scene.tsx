import Link from "next/link";
import { ArrowRight, CalendarCheck, Download, Flag, Globe2, Trash2, UsersRound } from "lucide-react";

import { APP_ENTRY_PATH } from "@/lib/auth/auth-redirect";

/**
 * The homepage below the hero, sketch A "Scena" (owner's choice,
 * 2026-12-06): three steps, the red live band to Servers, a short trust strip
 * and the closing call.
 *
 * Every sentence describes what the app's `main` does today (app ADR-268,
 * ADR-269, ADR-270). Voice messages go to the person picked in Chats; the
 * whole group meets on a Server, with text channels and live voice. Nothing
 * here promises the stage 2+ work of ADR-268 — the play-all queue, text
 * under voice messages, the question of the day — and nothing names a
 * member, a count or an audience.
 *
 * Server components with no motion of their own.
 */

/** Fixed bar heights per step, in percent: a still drawing, not a level meter. */
const WAVES: number[][] = [
  [38, 70, 52, 92, 60, 34, 76, 48, 88, 42, 66, 30, 58, 80, 44, 62, 36, 72, 50, 28],
  [46, 30, 64, 84, 56, 40, 90, 70, 36, 60, 78, 44, 26, 68, 86, 52, 34, 58, 74, 40],
  [30, 56, 78, 44, 90, 62, 36, 70, 52, 82, 40, 64, 28, 76, 48, 60, 88, 38, 54, 32],
];

function Wave({ heights }: { heights: number[] }) {
  return (
    <span className="scene-wave" aria-hidden="true">
      {heights.map((height, index) => (
        <i key={index} style={{ height: `${height}%` }} />
      ))}
    </span>
  );
}

const STEPS = [
  {
    title: "Record",
    body: "Press Record in the middle of the bar, pick who it's for and say it. No typing.",
  },
  {
    title: "Send it",
    body: "It lands in your chat with that person, ready when they are.",
  },
  {
    title: "Listen",
    body: "Hear the people you know instead of a wall of text, and answer with your voice too.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scene-section" aria-labelledby="how-it-works-heading">
      <div className="frame">
        <h2 id="how-it-works-heading" className="scene-section-title">
          How it works
        </h2>
        <ol className="scene-steps">
          {STEPS.map((step, index) => (
            <li key={step.title} className="scene-step">
              <p className="scene-kicker scene-step-number">Step {index + 1}</p>
              <h3 className="scene-step-title">{step.title}</h3>
              <p className="scene-step-body">{step.body}</p>
              <Wave heights={WAVES[index]} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function LiveBand() {
  return (
    <section className="scene-section scene-section-tight" aria-labelledby="live-band-heading">
      <div className="frame">
        <div className="scene-live">
          <span className="scene-live-dot" aria-hidden="true" />
          <div className="scene-live-copy">
            <h2 id="live-band-heading" className="scene-live-title">
              Your group&apos;s Server, sometimes live
            </h2>
            <p className="scene-live-body">
              Voice and text channels for the people you invite. Drop in when
              someone is already talking.
            </p>
          </div>
          <Link href="/servers" className="scene-live-action focus-ring">
            See Servers
            <ArrowRight className="arrow-nudge size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

const TRUST = [
  {
    Icon: UsersRound,
    title: "Your people, not an audience",
    body: "Talk with the friends, family or team you invite.",
  },
  {
    Icon: Flag,
    title: "Report and block",
    body: "Built into the app, for when someone crosses the line.",
  },
  {
    Icon: CalendarCheck,
    title: "16 and over",
    body: "YO Voice is for people aged 16 and over.",
    href: "/terms",
    action: "Terms",
  },
  {
    Icon: Trash2,
    title: "Leave whenever you like",
    body: "Delete your account and its data at any time.",
    href: "/delete-account",
    action: "How to delete an account",
  },
];

export function TrustStrip() {
  return (
    <section className="scene-section scene-section-tight" aria-labelledby="trust-heading">
      <div className="frame">
        <h2 id="trust-heading" className="sr-only">
          Your people, your rules
        </h2>
        <ul className="scene-trust">
          {TRUST.map(({ Icon, title, body, href, action }) => (
            <li key={title} className="scene-trust-item">
              <Icon className="scene-trust-icon" strokeWidth={2} aria-hidden="true" />
              <div className="min-w-0">
                <h3 className="scene-trust-title">{title}</h3>
                <p className="scene-trust-body">
                  {body}
                  {href && action ? (
                    <>
                      {" "}
                      <Link href={href} className="focus-ring link-accent font-semibold">
                        {action}
                      </Link>
                    </>
                  ) : null}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function ClosingCall() {
  return (
    <section className="scene-section scene-section-last" aria-labelledby="closing-heading">
      <div className="frame">
        <div className="scene-end">
          <h2 id="closing-heading" className="scene-end-title">
            Start with one voice message.
          </h2>
          <div className="scene-actions scene-end-actions">
            <Link href="/download" className="scene-cta focus-ring">
              <Download className="size-[1.15em]" strokeWidth={2.2} aria-hidden="true" />
              Get the app
            </Link>
            <Link href={APP_ENTRY_PATH} className="premium-button-secondary scene-cta-secondary focus-ring">
              <Globe2 className="size-[1.1em]" aria-hidden="true" />
              Open in your browser
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
