import Link from "next/link";
import { CalendarCheck, Download, Flag, Globe2, Trash2, UsersRound } from "lucide-react";

import { Reveal } from "@/components/animations/reveal";
import { APP_ENTRY_PATH } from "@/lib/auth/auth-redirect";

/**
 * The end of the homepage, sketch A "Scena" (owner's choice, 2026-12-06): a
 * short trust strip and the closing call. How it works and the live band
 * have their own modules, because they carry scroll-cinema stages.
 *
 * Server components. With the scroll cinema on, each piece rises into place
 * the first time it scrolls into view (`Reveal`, drawn at rest without it).
 * Nothing names a member, a count or an audience.
 */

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
    <section id="your-rules" className="scene-section" aria-labelledby="trust-heading">
      <div className="frame">
        <p className="scene-kicker">Profile</p>
        <h2 id="trust-heading" className="scene-section-title poster-chapter-title">
          Your people, your rules.
        </h2>
        <ul className="scene-trust poster-trust">
          {TRUST.map(({ Icon, title, body, href, action }, index) => (
            <Reveal as="li" key={title} className="scene-trust-item" delay={index * 0.08} distance={24}>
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
            </Reveal>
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
        <Reveal className="scene-end">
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
        </Reveal>
      </div>
    </section>
  );
}

