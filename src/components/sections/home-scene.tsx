import Link from "next/link";
import { CalendarCheck, Download, Flag, Globe2, House, MessageCircle, Mic, Trash2, User, Users, UsersRound } from "lucide-react";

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

/**
 * The app's dock as the page's table of contents (sketch B, owner's choice
 * 2026-12-19): the five tabs of version 1.0 (Start, Chats, Record, Servers,
 * Profile; app ADR-268), each a link to the part of the page about it. Record
 * sits in the middle, raised, as it does in the app.
 */
const DOCK = [
  { href: "#start", Icon: House, label: "Start", line: "Who wrote, who recorded, who's live." },
  { href: "#chats", Icon: MessageCircle, label: "Chats", line: "One thread per person, voice and text." },
  { href: "#how-it-works", Icon: Mic, label: "Record", line: "The big button in the middle. Say it." },
  { href: "#servers", Icon: Users, label: "Servers", line: "Channels for the group you invite." },
  { href: "#your-rules", Icon: User, label: "Profile", line: "Your account and your rules." },
] as const;

export function HomeDock() {
  return (
    <nav className="frame poster-dock-frame" aria-label="Inside YO Voice">
      <ul className="poster-dock">
        {DOCK.map(({ href, Icon, label, line }) => (
          <li key={label}>
            <a href={href} className="poster-dock-link focus-ring" data-record={label === "Record" || undefined}>
              <span className="poster-dock-icon">
                <Icon className="size-[1.15em]" strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span className="poster-dock-label">{label}</span>
              <span className="poster-dock-line">{line}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * Chats, the first chapter under the dock: one thread per person. The list
 * beside it is a labelled illustration of sample content with the same three
 * people as the poster.
 */
const CHAT_WAVE = [34, 62, 48, 86, 58, 30, 72, 44, 90, 40, 64, 28, 56, 78, 42, 60, 36, 70, 50, 26, 46, 66];

export function ChatsChapter() {
  return (
    <section id="chats" className="scene-section" aria-labelledby="chats-heading">
      <div className="frame poster-chapter">
        <Reveal className="min-w-0">
          <p className="scene-kicker">Chats</p>
          <h2 id="chats-heading" className="scene-section-title poster-chapter-title">
            Hear them, then <span className="scene-gradient text-gradient-descender-safe">answer.</span>
          </h2>
          <p className="scene-lead">
            Everyone you talk to gets one thread for voice and text. Open it,
            listen, and reply with your voice too.
          </p>
        </Reveal>
        <figure className="poster-chats-figure">
          <div
            className="poster-chats"
            role="img"
            aria-label="Illustration of the Chats list with sample content: a new voice message from Mom, a text from Flatmate asking about milk, and a new voice message from Team."
          >
            <ul aria-hidden="true">
              <li className="poster-chat">
                <span className="poster-avatar">M</span>
                <span className="poster-chat-body">
                  <b>Mom</b>
                  <span className="scene-wave poster-chat-wave">
                    {CHAT_WAVE.map((height, index) => (
                      <i key={index} style={{ height: `${height}%` }} />
                    ))}
                  </span>
                </span>
                <span className="poster-chat-time poster-chat-time-new">now</span>
              </li>
              <li className="poster-chat">
                <span className="poster-avatar">F</span>
                <span className="poster-chat-body">
                  <b>Flatmate</b>
                  <span className="poster-chat-text">Did you buy milk?</span>
                </span>
                <span className="poster-chat-time">20:02</span>
              </li>
              <li className="poster-chat">
                <span className="poster-avatar">T</span>
                <span className="poster-chat-body">
                  <b>Team</b>
                  <span className="scene-wave poster-chat-wave">
                    {CHAT_WAVE.slice().reverse().map((height, index) => (
                      <i key={index} style={{ height: `${height}%` }} />
                    ))}
                  </span>
                </span>
                <span className="poster-chat-time poster-chat-time-new">now</span>
              </li>
            </ul>
          </div>
          <figcaption className="poster-caption">Sample content.</figcaption>
        </figure>
      </div>
    </section>
  );
}
