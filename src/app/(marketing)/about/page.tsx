import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { PageHero } from "@/components/marketing/page-hero";
import { createPageMetadata } from "@/lib/seo/metadata";
import styles from "./about.module.css";

export const metadata = createPageMetadata({
  title: "About",
  description:
    "Why YO Voice exists: a voice messenger for small groups, for the moments when typing says too little and a call asks too much.",
  path: "/about",
});

/** This site's own repository. The app's is private, so it is not linked. */
const WEBSITE_SOURCE = "https://github.com/kamilxgriefer/yovoice-website";

const story = [
  "A typed message leaves things out. Nobody can hear that you were laughing.",
  "A call has all of that, but you both have to be free at the same moment.",
  "A voice message sits in between. You talk when you have something to say. Your people listen when they have a moment.",
  "So we built an app around it. Press one button, talk, tap a person. The rest keeps out of the way until you need it.",
  "It is made for small groups: friends, a family, a team. People who would know your voice anywhere.",
] as const;

/** Bar lengths of the voice beside the story, in percent of the column. */
const voice = [18, 30, 52, 74, 46, 28, 60, 92, 70, 40, 22, 34, 58, 84, 100, 66, 38, 50, 78, 56, 30, 20, 42, 68, 88, 62, 36, 24, 48, 72, 96, 80, 54, 32, 44, 64, 86, 58, 34, 20, 38, 62, 76, 50, 28, 16, 26, 14];

const promises = [
  { text: "No ads. We do not sell your personal information, and we run no analytics SDK.", href: "/privacy", link: "Read the privacy policy" },
  { text: "Block and report are part of the app, not an extra.", href: "/safety", link: "How we keep people safe" },
  { text: "You can leave whenever you want, and ask us to delete your account.", href: "/delete-account", link: "How to delete your account" },
  { text: "We say what works and what does not work yet.", href: "/roadmap", link: "See the roadmap" },
] as const;

function VoiceBars() {
  return voice.map((length, index) => (
    <rect key={index} y={`${((index + 0.5) / voice.length) * 100}%`} width={`${length}%`} height="6" rx="3" />
  ));
}

export default function AboutPage() {
  return (
    <>
      <PageHero
        bend="sweep"
        title="Some things are better said."
        description="YO Voice is a voice messenger for small groups. It is for the people you would call, at the moments when a call is too much."
      />

      <section className={`frame ${styles.story}`} aria-labelledby="why-heading">
        <h2 id="why-heading" className="sr-only">Why we are building it</h2>
        {/* The story reads like a voice message plays: the bars beside it fill
            with the voice's colours as you go down. Decoration only. */}
        <div className={styles.voice} aria-hidden="true">
          <svg width="100%" height="100%" focusable="false" className={styles.quiet}><VoiceBars /></svg>
          <svg width="100%" height="100%" focusable="false" className={styles.played}>
            <defs>
              <linearGradient id="about-voice" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100%">
                <stop offset="0" stopColor="#FF3D9A" />
                <stop offset=".5" stopColor="#FF9A3D" />
                <stop offset="1" stopColor="#3DE0FF" />
              </linearGradient>
            </defs>
            <g fill="url(#about-voice)"><VoiceBars /></g>
          </svg>
        </div>
        <div className={styles.words}>
          {story.map((line) => <p key={line}>{line}</p>)}
        </div>
      </section>

      <section className={`frame ${styles.promises}`} aria-labelledby="promises-heading">
        <h2 id="promises-heading" className="display-section">What you can count on</h2>
        <ul>
          {promises.map(({ text, href, link }) => (
            <li key={href}>
              <p>{text}</p>
              <Link href={href} className="link-accent focus-ring">
                {link} <ArrowRight className="arrow-nudge size-4" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.open} aria-labelledby="open-heading">
        <div className="frame">
          <h2 id="open-heading" className="display-section">Have a look around.</h2>
          <p className="lead">The code of this website is public. Read it, check it, tell us what is wrong with it.</p>
          <div className={styles.actions}>
            <a href={WEBSITE_SOURCE} target="_blank" rel="noreferrer" className="premium-button-secondary focus-ring">
              Website code on GitHub<span className="sr-only"> (opens in a new tab)</span>
            </a>
            <Link href="/contact" className="premium-button-ghost focus-ring">Write to us</Link>
          </div>
        </div>
      </section>
    </>
  );
}
