import Image from "next/image";
import Link from "next/link";

import { AddressLine } from "@/components/marketing/address-line";
import { PageHero } from "@/components/marketing/page-hero";
import { createPageMetadata } from "@/lib/seo/metadata";

import { MessageGate } from "./message-gate";
import s from "./safety.module.css";

export const metadata = createPageMetadata({
  title: "Community Safety",
  description:
    "Choose who can message you, block or report anyone, and keep your Server for the people you invite.",
  path: "/safety",
});

// The app's own labels, in the order it shows them on a person's profile.
const actions = [
  {
    name: "Report user",
    text: "Pick a reason and send it. A moderator can open the report and what it points at. Supported messages and posts have the same control.",
  },
  {
    name: "Remove friend",
    text: "They leave your friends list.",
  },
  {
    name: "Block user",
    text: "They are removed as a friend and can't message you, follow you or send you requests. Unblock them any time from Blocked users.",
  },
];

const promises = [
  {
    line: "No ads.",
    text: (
      <>We show no advertising and use no third-party advertising or cross-site tracking cookies.</>
    ),
  },
  {
    line: "Nothing sold.",
    text: (
      <>
        We do not sell your personal information and we run no analytics SDK. The{" "}
        <Link href="/privacy#who-processes-it">Privacy Policy</Link> names the companies that process your data.
      </>
    ),
  },
  {
    line: "No pretending.",
    text: (
      <>
        Your data is encrypted on its way to us, but not end to end: our infrastructure carries your voice.{" "}
        <Link href="/privacy#security">How we protect your data</Link> says exactly what that means.
      </>
    ),
  },
];

const rules = [
  "No harassment, hate speech, threats or targeted abuse.",
  "No child sexual abuse or exploitation, in any form.",
  "No doxxing or sharing someone else's private information without consent.",
  "No recording or redistributing live audio without the participants' consent.",
  "No spam, scams or coordinated inauthentic behavior.",
  "No impersonating another person, brand or YO Voice staff.",
];

// Google Play's child safety declaration links to #child-safety. Promise only
// what a moderator really does: no response times, no automatic detection.
const childSafety = [
  {
    name: "Report it in the app",
    text: "Choose Report on the profile, message or post, then pick Child safety. If your version doesn't show that reason yet, email us instead.",
  },
  {
    name: "Report it by email",
    text: (
      <>
        Write to <a href="mailto:safety@yovoice.app?subject=Child%20safety%20report">safety@yovoice.app</a>. You
        don&apos;t need an account. Tell us the profile name and where you saw it, but don&apos;t save, attach or
        forward the images or videos themselves.
      </>
    ),
  },
  {
    name: "What we do",
    text: "We review these reports with priority, remove the content and suspend the accounts responsible. We report confirmed child sexual abuse material to the competent authorities as required by law.",
  },
];

export default function SafetyPage() {
  return (
    <>
      <PageHero
        title="You decide who gets in."
        description="Your voice is personal, so the controls are yours: who can write to you, who gets into your Server, and what happens when someone goes too far."
      >
        <a href="#report" className={`premium-button-secondary focus-ring ${s.jump}`}>Report something</a>
      </PageHero>

      <div className={s.sections}>
        <section className="frame" aria-label="Who can message you">
          <MessageGate />
          <p className={s.verified}>
            Before anyone can write to you at all, they have to verify their email. It keeps throwaway
            accounts and spam down.
          </p>
        </section>

        <section className={`frame ${s.enough}`} aria-labelledby="enough">
          <figure className={s.phone}>
            <Image
              src="/screenshots/build-51/friends-phone.webp"
              width={1170}
              height={2532}
              sizes="(min-width: 64rem) 25rem, (min-width: 32rem) 24rem, 82vw"
              alt="The Friends screen of YO Voice with sample people: Mia, Marcus, Ada, Simon and Kate, each with a message button and a menu, and a Blocked tab above the list."
            />
            <figcaption>Screen shows sample people.</figcaption>
          </figure>
          <div>
            <h2 id="enough" className="display-section">Had enough of someone?</h2>
            <p className={s.text}>Open their profile. These three are in the same menu, one tap apart.</p>
            <dl className={s.actions}>
              {actions.map(({ name, text }) => (
                <div key={name}>
                  <dt className="display-card">{name}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="frame" aria-labelledby="guest-list">
          <div className={s.guests}>
            <h2 id="guest-list" className="display-section">Your Server, your guest list</h2>
            <div className={s.text}>
              <p>
                Friends, Family and Company Servers are never public: people come in because someone invited
                them. Only a Community or Podcast Server can be opened to everyone, and that is its owner&apos;s choice.
              </p>
              <p>
                Owners and admins can give people roles, remove members and ban them. In live voice, hosts and
                moderators have their own controls.
              </p>
            </div>
          </div>
          <figure className={s.window}>
            <Image
              src="/screenshots/build-51/window-server-friends.webp"
              width={2880}
              height={1800}
              sizes="(min-width: 80rem) 1240px, 94vw"
              alt="A private friends Server in YO Voice on a computer, with sample people: Ada, Mia and Simon talk in the Lounge, and an Invite button sits above the list of channels."
            />
            <figcaption>Screen shows sample people.</figcaption>
          </figure>
        </section>

        <section className={`frame ${s.promises}`} aria-label="What we promise about your data">
          {promises.map(({ line, text }) => (
            <div key={line}>
              <h2>{line}</h2>
              <p>{text}</p>
            </div>
          ))}
        </section>

        <section className={`frame ${s.rules}`} aria-labelledby="rules">
          <div className={s.rulesIntro}>
            <h2 id="rules" className="display-section">What&apos;s never okay on YO Voice</h2>
            <p className={s.text}>
              YO Voice is for people aged 16 and over. Breaking these rules can lead to content removal,
              community restrictions or account suspension. See our <Link href="/terms">Terms of Service</Link>.
            </p>
          </div>
          <ul>
            {rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>

        <section id="child-safety" className={`frame ${s.child}`} aria-labelledby="child-safety-heading">
          <div className={s.guests}>
            <h2 id="child-safety-heading" className="display-section">Child safety standards</h2>
            <div className={s.text}>
              <p>
                YO Voice strictly prohibits child sexual abuse and exploitation (CSAE). That includes child
                sexual abuse material (CSAM), grooming a child, sextortion, sexualising minors in any way, and
                trafficking or soliciting a child.
              </p>
              <p>
                <strong>If a child is in immediate danger, call your local emergency number first</strong> (112
                in the EU).
              </p>
            </div>
          </div>
          <dl className={s.actions}>
            {childSafety.map(({ name, text }) => (
              <div key={name}>
                <dt className="display-card">{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="report" className={`frame ${s.report}`} aria-labelledby="report-heading">
          <div className={s.reportCard}>
            <h2 id="report-heading" className="display-section">Tell us what happened</h2>
            <p className={s.text}>
              Email us with what happened, who was involved, and a screenshot or content or profile name if you
              have one. Urgent safety issues get priority.
            </p>
            <AddressLine email="safety@yovoice.app" subject="Safety report" />
          </div>
        </section>
      </div>
    </>
  );
}
