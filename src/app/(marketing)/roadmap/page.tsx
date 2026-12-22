import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { PageHero } from "@/components/marketing/page-hero";
import { createPageMetadata } from "@/lib/seo/metadata";
import styles from "./roadmap.module.css";

export const metadata = createPageMetadata({
  title: "Roadmap",
  description: "What works in YO Voice now, what we are working on next, and what comes later.",
  path: "/roadmap",
});

/**
 * Checked against the app's docs/Roadmap.md, Features.md and DEPLOYMENT.md on
 * 22 December 2026. "Now" is what the web app does today; "Next" is built and
 * being checked, or waiting to be switched on; "Later" is not started.
 * No dates, and nothing the app team has not listed for itself.
 */
const now = [
  { title: "Voice messages", text: "Record for up to 60 seconds, edit, and send to one person or to several." },
  { title: "Chats", text: "One thread for each person, with voice, text, photos, videos and GIFs." },
  { title: "Servers", text: "Five kinds for a whole group, open to every signed-in account." },
  { title: "In your browser", text: "On a phone or a computer, with notifications when someone writes." },
  { title: "A look of your own", text: "Your colour, a backdrop behind your chats and quick settings." },
] as const;

const next = [
  { title: "iPhone and Android for everyone", text: "The phone apps are in testing. Next, anyone can install them." },
  { title: "Calls you can rely on", text: "You can call a friend today, with voice or video. We are still checking how it goes on real phones." },
  { title: "Delete your account in the app", text: "Today you ask us by e-mail. Next, the app does it for you." },
] as const;

const later = [
  { title: "Record a podcast episode", text: "Podcast Servers can go live today. Recording is still switched off." },
  { title: "Recording in Firefox", text: "Firefox saves sound in a format we cannot accept yet." },
  { title: "Apps for Windows and Mac", text: "Until then, YO Voice opens in your browser." },
] as const;

/**
 * The line of travel. Eleven strands while things are here, five while they
 * are on the way, one when they are only a plan: the further away, the
 * thinner the voice. Each piece ends where the next one starts.
 */
const OFFSETS = Array.from({ length: 11 }, (_, i) => i - 5);
const x = (o: number) => 50 + o * 8.6;
const clamp = (o: number, most: number) => Math.max(-most, Math.min(most, o));

function Line({ from, most, ends, stops, id }: { from: number; most: number; ends: number; stops: readonly [string, string]; id: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 100 100" preserveAspectRatio="none" className={styles.line}>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
          {/* The first piece comes out of the dark; the rest carry on. */}
          <stop offset="0" stopColor={stops[0]} stopOpacity={from === 5 ? 0 : 1} />
          {from === 5 ? <stop offset=".07" stopColor={stops[0]} /> : null}
          <stop offset="1" stopColor={stops[1]} />
        </linearGradient>
      </defs>
      {OFFSETS.filter((o) => Math.abs(o) <= from).map((o) => {
        const start = x(clamp(o, from));
        const end = x(clamp(o, ends));
        return (
          <path
            key={o}
            d={`M ${start},0 C ${start + 5},${18 + most} ${start - 5},${44 + most} ${start},62 S ${end},84 ${end},100`}
            fill="none"
            stroke={`url(#${id})`}
            strokeWidth={o % 3 === 0 ? 4.5 : 2}
            opacity={1 - Math.abs(o) * 0.12}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </svg>
  );
}

export default function RoadmapPage() {
  return (
    <>
      <PageHero
        bend="loop"
        title="Where we are going."
        description="What works now, what we are working on, and what comes later. No dates: you will see each thing here when it is done."
      />

      <div className={`frame ${styles.route}`}>
        <section className={styles.stage} aria-labelledby="now-heading">
          <Line id="route-now" from={5} most={0} ends={2} stops={["#FF3D9A", "#FF9A3D"]} />
          <div className={styles.body}>
            <h2 id="now-heading" className={styles.word}>Now</h2>
            <ul className={styles.now}>
              {now.map(({ title, text }) => (
                <li key={title}>
                  <h3 className="display-card">{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={styles.stage} aria-labelledby="next-heading">
          <Line id="route-next" from={2} most={6} ends={0} stops={["#FF9A3D", "#3DE0FF"]} />
          <div className={styles.body}>
            <h2 id="next-heading" className={styles.word}>Next</h2>
            <ol className={styles.next}>
              {next.map(({ title, text }) => (
                <li key={title}>
                  <h3 className="display-section">{title}</h3>
                  <p className="lead">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={styles.stage} aria-labelledby="later-heading">
          <Line id="route-later" from={0} most={0} ends={0} stops={["#3DE0FF", "#0B0420"]} />
          <div className={styles.body}>
            <h2 id="later-heading" className={styles.word}>Later</h2>
            <ul className={styles.later}>
              {later.map(({ title, text }) => (
                <li key={title}><strong>{title}.</strong> {text}</li>
              ))}
            </ul>
            <Link href="/updates" className={`premium-button-secondary focus-ring ${styles.updates}`}>
              See what has changed lately <ArrowRight className="arrow-nudge size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
