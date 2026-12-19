import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarCheck, Download, Flag, Globe2, House, Lock, MessageCircle, Mic, Trash2, UsersRound, type LucideIcon } from "lucide-react";

import { HOW_IT_WORKS_STEPS } from "@/components/sections/how-it-works-copy";
import { CAPTURES, CHAPTERS } from "@/components/spatial/spatial-chapters";
import { SpatialStage } from "@/components/spatial/spatial-stage";
import { APP_ENTRY_PATH } from "@/lib/auth/auth-redirect";

import s from "./spatial.module.css";

/**
 * The spatial homepage (owner's brief, 2026-12-19): the whole story of YO
 * Voice 1.0 as one flight through a single 3D scene. Each chapter is a
 * section of ordinary, server-rendered text in a glass panel; behind them the
 * stage (`spatial-stage.tsx`) turns the 3D phone to the matching screen.
 *
 * Without the scene (reduced motion, no WebGL 2, before it loads) every
 * chapter shows its capture as an image instead, so nothing is lost.
 *
 * The sentences are the ones the previous homepage and /faq already made;
 * no product promise is new here.
 */

const chapter = (id: string) => {
  const index = CHAPTERS.findIndex((entry) => entry.id === id);
  return { index, entry: CHAPTERS[index] };
};

function Shot({ id, alt, priority }: { id: string; alt: string; priority?: boolean }) {
  const { entry } = chapter(id);
  return (
    <figure className={s.shot}>
      <Image src={CAPTURES[entry.capture]} alt={alt} width={780} height={1688} sizes="(min-width: 48rem) 18rem, 62vw" priority={priority} />
    </figure>
  );
}

function Panel({
  id,
  Icon,
  tab,
  title,
  titleId,
  alt,
  children,
}: {
  id: string;
  Icon: LucideIcon;
  tab: string;
  title: string;
  titleId: string;
  alt: string;
  children: ReactNode;
}) {
  const { entry } = chapter(id);
  return (
    <section id={id} data-chapter data-phone={entry.phone} className={s.chapter} aria-labelledby={titleId}>
      <div className={s.inner}>
        <Shot id={id} alt={alt} />
        <div className={s.panel} data-panel>
          <p className={s.tab}>
            <Icon className="size-4" strokeWidth={2.4} aria-hidden="true" />
            {tab}
          </p>
          <h2 id={titleId} className={s.title}>
            {title}
          </h2>
          {children}
        </div>
      </div>
    </section>
  );
}

const RULES = [
  { Icon: UsersRound, title: "Your people, not an audience", body: "Talk with the friends, family or team you invite." },
  { Icon: Flag, title: "Report and block", body: "Built into the app, for when someone crosses the line." },
  { Icon: CalendarCheck, title: "16 and over", body: "YO Voice is for people aged 16 and over.", href: "/terms", action: "Terms" },
  { Icon: Trash2, title: "Leave whenever you like", body: "Delete your account and its data at any time.", href: "/delete-account", action: "How to delete an account" },
  { Icon: Lock, title: "Your data is not for sale", body: "We do not sell your data.", href: "/privacy", action: "Privacy Policy" },
];

const QUESTIONS = [
  {
    question: "Is YO Voice free?",
    answer:
      "Yes. Creating an account, using the web app, adding friends, starting private Chats and using Servers are free. A Free account can own up to 5 Servers, and everyone can join without a limit.",
  },
  {
    question: "Do I need to verify my email?",
    answer: "Yes. Verifying your email unlocks protected actions such as messaging. It is a short link sent after registration.",
  },
  {
    question: "What are the five Server types?",
    answer:
      "Friends begins with close-group voice and text; Community is shaped for shared interests and events; Podcast brings hosts, guests and audience questions together; Family focuses on private plans and memories; Company points toward team channels, meetings and collaboration tools.",
  },
  {
    question: "Can I use GIFs yet?",
    answer:
      "Yes. The composer offers 16 original YO Voice GIF animations that you can send in private Chats. They are a first-party catalogue; no third-party GIF provider is connected.",
  },
  {
    question: "How do I report abuse?",
    answer: "Use the report or block controls available in the relevant profile or content view, and email safety@yovoice.app if you need further help.",
  },
  {
    question: "Do you sell my data?",
    answer: "No. See our Privacy Policy for exactly what we collect and why.",
  },
];

export function SpatialHome() {
  return (
    <>
      <div data-spatial className={s.spatial}>
        <SpatialStage />
        <div className={s.chapters}>
          <section id="start" data-chapter data-phone="right" data-in className={`${s.chapter} ${s.hero}`} aria-labelledby="hero-heading">
            <div className={s.inner}>
              <Shot id="start" alt="The Start screen of YO Voice with sample people: new voice messages, a live Server and recent conversations." priority />
              <div className={s.heroCopy}>
                <p className={s.tab}>Voice messenger for small groups</p>
                <h1 id="hero-heading" className={s.headline}>
                  Say it with <span className={s.lit}>your voice.</span>
                </h1>
                <p className={s.lead}>Press Record, say it, send it. Your people listen when they have a moment.</p>
                <div className={s.actions}>
                  <Link href="/download" className="scene-cta focus-ring">
                    <Download className="size-[1.15em]" strokeWidth={2.2} aria-hidden="true" />
                    Get the app
                  </Link>
                  <Link href={APP_ENTRY_PATH} className="premium-button-secondary scene-cta-secondary focus-ring">
                    <Globe2 className="size-[1.1em]" aria-hidden="true" />
                    Open in your browser
                  </Link>
                </div>
                <p className={s.note}>In your browser today · phone apps in testing · one account everywhere</p>
              </div>
            </div>
            <p className={s.scrollHint} aria-hidden="true">
              Scroll to fly through the app
            </p>
          </section>

          <Panel
            id="inside"
            Icon={House}
            tab="Start"
            title="Everyone who spoke to you, on one screen."
            titleId="inside-heading"
            alt="The Start screen of YO Voice with sample people: new voice messages, an Open button, a live Server and recent conversations."
          >
            <p className={s.body}>Start shows who left you a voice message, who&apos;s live, and your Servers.</p>
            <ul className={s.facts}>
              <li>New voice messages wait at the top; one tap opens the newest.</li>
              <li>A red band appears when your group is already talking.</li>
              <li>Your Servers sit right under it.</li>
            </ul>
          </Panel>

          <Panel
            id="chats"
            Icon={MessageCircle}
            tab="Chats"
            title="One thread per person."
            titleId="chats-heading"
            alt="The Chats screen of YO Voice with sample people: recent conversations, several of them voice messages."
          >
            <p className={s.body}>Voice and text live side by side, with the people you know.</p>
            <ul className={s.facts}>
              <li>Add a friend from the top of Chats.</li>
              <li>Send one of 16 original YO Voice GIFs.</li>
              <li>Verify your email once to unlock messaging.</li>
            </ul>
          </Panel>

          <Panel
            id="how-it-works"
            Icon={Mic}
            tab="Record"
            title="How it works"
            titleId="how-heading"
            alt="An empty Start screen of YO Voice with the Record button."
          >
            <ol className={s.steps}>
              {HOW_IT_WORKS_STEPS.map((step) => (
                <li key={step.title}>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </li>
              ))}
            </ol>
          </Panel>

          <Panel
            id="servers"
            Icon={UsersRound}
            tab="Servers"
            title="Your group's Server, sometimes live"
            titleId="servers-heading"
            alt="The Servers screen of YO Voice with sample Servers: a live voice studio, a private group and New server."
          >
            <p className={s.body}>Voice and text channels for the people you invite. Drop in when someone is already talking.</p>
            <ul className={s.facts}>
              <li>Five types: Friends, Community, Podcast, Family and Company.</li>
              <li>A Free account can own up to 5 Servers.</li>
              <li>Join as many as you like.</li>
            </ul>
            <Link href="/servers" className={`${s.more} focus-ring`}>
              See Servers
              <ArrowRight className="arrow-nudge size-4" aria-hidden="true" />
            </Link>
          </Panel>

          <Panel
            id="your-rules"
            Icon={Lock}
            tab="Profile"
            title="Your people, your rules."
            titleId="rules-heading"
            alt="The Friends screen of YO Voice with sample people: Add friend, requests, blocked and who is online."
          >
            <ul className={s.rules}>
              {RULES.map(({ Icon, title, body, href, action }) => (
                <li key={title}>
                  <Icon className={s.ruleIcon} strokeWidth={2} aria-hidden="true" />
                  <div>
                    <h3>{title}</h3>
                    <p>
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
          </Panel>

          <section id="get" data-chapter data-phone="centre" className={`${s.chapter} ${s.finale}`} aria-labelledby="get-heading">
            <div className={s.inner}>
              <div className={s.finaleCopy}>
                <h2 id="get-heading" className={s.finaleTitle}>
                  Start with one <span className={s.lit}>voice message.</span>
                </h2>
                <ul className={s.where}>
                  <li>
                    <strong>Free</strong> An account, the web app, friends, Chats and Servers.
                  </li>
                  <li>
                    <strong>On the web today</strong> In a modern browser at app.yovoice.app.
                  </li>
                  <li>
                    <strong>Phone apps</strong> In testing; one account everywhere.
                  </li>
                </ul>
                <div className={s.actions}>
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
        </div>
      </div>

      <section className={s.questions} aria-labelledby="questions-heading">
        <div className={s.inner}>
          <h2 id="questions-heading" className={s.title}>
            Questions people ask
          </h2>
          <div className={s.answers}>
            {QUESTIONS.map(({ question, answer }) => (
              <details key={question} className={s.answer}>
                <summary className="focus-ring">{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
          <Link href="/faq" className={`${s.more} focus-ring`}>
            All questions
            <ArrowRight className="arrow-nudge size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}
