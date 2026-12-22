import type { CSSProperties, ReactNode } from "react";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, Mic } from "lucide-react";

import { serverLaunchPolicy } from "@/content/server-templates";
import { APP_ENTRY_PATH } from "@/lib/auth/auth-redirect";
import { ServerExplorer } from "./server-explorer";
import styles from "./servers-landing.module.css";

/**
 * /servers: a place that already has people in it. The hero is one live voice
 * channel, large, with the speaking person's ring as the page's one moving
 * thing; then the five types as five rooms; then how to make one; then the
 * plain limits as a picture; and at the end the circle of people from the
 * first screen, with one seat left open.
 */

/** The app's person hues (yovoice: lib/core/theme/person_color.dart):
 * gradient start, gradient end and the light tone for the letter. The same
 * sample person has the same hue on every page (docs/design). */
const HUES = {
  teal: ["#0c7e91", "#1096a8", "#22d3ee"],
  amber: ["#c25e0a", "#d9740e", "#fbbf24"],
  pink: ["#c03a9a", "#d957b5", "#f472b6"],
  blue: ["#2e5bea", "#2f80f0", "#60a5fa"],
  violet: ["#9b3df0", "#c04be0", "#c084fc"],
  green: ["#0b8a5f", "#0fa37a", "#34d399"],
  red: ["#e0284f", "#f0476a", "#fb7185"],
  coral: ["#db3f45", "#e0622a", "#ff8a7a"],
} as const;

const PEOPLE = {
  Mia: "teal",
  Marcus: "amber",
  Ada: "pink",
  Simon: "blue",
  Kate: "violet",
  Tom: "green",
  Zoe: "red",
  Leo: "coral",
} as const satisfies Record<string, keyof typeof HUES>;

type Sample = keyof typeof PEOPLE;

/** A sample person as the app draws one: a disc of tinted glass with a letter. */
function Person({ name, className }: { name: Sample; className?: string }) {
  const [start, end, light] = HUES[PEOPLE[name]];
  return (
    <span
      className={`${styles.person}${className ? ` ${className}` : ""}`}
      data-person={name}
      style={{ "--start": start, "--end": end, "--light": light } as CSSProperties}
    >
      {name[0]}
    </span>
  );
}

/** A real piece of an app screen: `box` is cut from the capture, in its own pixels. */
function Piece({
  src,
  alt,
  full: [width, height],
  box: [x, y, boxWidth, boxHeight],
  sizes,
  className,
}: {
  src: string;
  alt: string;
  full: [number, number];
  box: [number, number, number, number];
  sizes: string;
  className?: string;
}) {
  return (
    <span className={`${styles.piece}${className ? ` ${className}` : ""}`} style={{ aspectRatio: `${boxWidth} / ${boxHeight}` }}>
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        style={{
          width: `${(width / boxWidth) * 100}%`,
          left: `${(-x / boxWidth) * 100}%`,
          top: `${(-y / boxHeight) * 100}%`,
        }}
      />
    </span>
  );
}

function LiveRoom() {
  const alt = "YO Voice inside a Server called Crew: the Lounge is live, four sample people are in the conversation, and Mia is speaking.";
  const { props: { srcSet: windowSet } } = getImageProps({
    src: "/screenshots/build-51/window-server-friends.webp",
    alt,
    width: 2880,
    height: 1800,
    sizes: "(min-width: 64rem) 128vw, 134vw",
  });
  const { props: { srcSet: phoneSet, ...phone } } = getImageProps({
    src: "/screenshots/build-51/live-phone.webp",
    alt,
    width: 1170,
    height: 2532,
    sizes: "92vw",
    loading: "eager",
    fetchPriority: "high",
  });

  return (
    <figure className={styles.live}>
      <div className={styles.liveScreen}>
        <picture>
          <source media="(min-width: 48rem)" srcSet={windowSet} sizes="(min-width: 64rem) 128vw, 134vw" width={2880} height={1800} />
          {/* eslint-disable-next-line jsx-a11y/alt-text -- alt is in the props; getImageProps is Next's own way to art-direct */}
          <img {...phone} srcSet={phoneSet} />
        </picture>
        <span className={styles.speaking} aria-hidden="true"><i /><i /></span>
      </div>
      <div className={styles.around} aria-hidden="true">
        {(["Marcus", "Kate", "Tom", "Zoe", "Leo"] as const).map((name) => <Person key={name} name={name} />)}
      </div>
      <figcaption className={styles.liveCaption}>
        <span>Screens show sample people.</span>
      </figcaption>
    </figure>
  );
}

const STEPS: { title: string; body: ReactNode; piece: ReactNode }[] = [
  {
    title: "Create",
    body: "Tap New server, choose one of the five types and give it a name. The channels are waiting inside.",
    piece: (
      <Piece
        src="/screenshots/build-51/servers-phone.webp"
        alt="The New server button in YO Voice, with 5 templates."
        full={[1170, 2532]}
        box={[44, 1160, 530, 402]}
        sizes="(min-width: 64rem) 30rem, 110vw"
        className={styles.pieceNew}
      />
    ),
  },
  {
    title: "Invite",
    body: "Tap Invite and pick from your friends in YO Voice. Each invitation waits for seven days.",
    piece: (
      <Piece
        src="/screenshots/build-51/window-server-friends.webp"
        alt="The top of a Server in YO Voice: Crew, a private server with sample people, Settings and the Invite button."
        full={[2880, 1800]}
        box={[130, 0, 560, 400]}
        sizes="(min-width: 64rem) 110rem, 400vw"
        className={styles.pieceInvite}
      />
    ),
  },
  {
    title: "Drop in",
    body: "When a channel says Live, the conversation has started. Tap Join the conversation and you are in it.",
    piece: (
      <Piece
        src="/screenshots/build-51/server-friends-phone.webp"
        alt="The live Lounge of a Server in YO Voice, with the button Join the conversation."
        full={[1170, 2532]}
        box={[46, 746, 1080, 872]}
        sizes="(min-width: 64rem) 36rem, 100vw"
        className={styles.pieceJoin}
      />
    ),
  },
];

/** The Servers of the captures above, in the colours of their types. */
const OWNED = [
  { letter: "C", room: "friends" },
  { letter: "B", room: "community" },
  { letter: "L", room: "podcast" },
  { letter: "F", room: "family" },
  { letter: "N", room: "company" },
].slice(0, serverLaunchPolicy.freeOwnedServers);

/** Other people's Servers, enough of them to run off the widest screen. */
const JOINED = [..."SKRAMPTOWEHDGJVBZLUNICYSFKTRMA"].map((letter, index) => ({
  letter,
  room: OWNED[(index * 3 + (index % 7)) % OWNED.length].room,
}));

const SEATS: Sample[] = ["Marcus", "Ada", "Tom", "Mia", "Leo", "Kate", "Simon", "Zoe"];

export function ServersLanding() {
  return (
    <div className={styles.landing}>
      <section className={styles.hero} aria-labelledby="server-hero-title">
        <div className={`frame ${styles.heroHead}`}>
          <h1 id="server-hero-title" className="display-hero">A server for every circle.</h1>
          <div className={styles.heroCopy}>
            <p className="lead">Keep a place for your people. When the Lounge is live, tap in and talk. When it is quiet, leave a message for later.</p>
            <div className={styles.actions}>
              <Link href={APP_ENTRY_PATH} className="premium-button">Open YO Voice</Link>
              <Link href="#server-types" className={styles.quiet}>
                See the five types <ArrowDown size={18} aria-hidden="true" />
              </Link>
            </div>
            <p className={styles.status}>On the web today. Phone apps are in testing.</p>
          </div>
        </div>
        <div className="frame">
          <LiveRoom />
        </div>
      </section>

      <ServerExplorer />

      <section className={`frame ${styles.how}`} aria-labelledby="server-how-title">
        <h2 id="server-how-title" className="display-section">Make yours tonight.</h2>
        <ol role="list" className={styles.steps}>
          {STEPS.map(({ title, body, piece }) => (
            <li key={title} className={styles.step}>
              <h3 className="display-hero">{title}</h3>
              <p>{body}</p>
              {piece}
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.limits} aria-labelledby="server-limits-title">
        <div className="frame">
          <h2 id="server-limits-title" className="display-section">Make five. Join as many as you like.</h2>
        </div>
        <div className={`frame ${styles.owned}`}>
          <p>With a Free account you can own up to {serverLaunchPolicy.freeOwnedServers} Servers of any type.</p>
          <div className={styles.tiles} aria-hidden="true">
            {OWNED.map(({ letter, room }) => <span key={letter} data-room={room}>{letter}</span>)}
          </div>
          <p className={styles.familyNote}>One of them can be your Family Server. Each owner has one.</p>
        </div>
        <div className={`frame ${styles.joined}`}>
          <p>There is no limit on the Servers you join.</p>
          <div className={styles.endless} aria-hidden="true">
            {JOINED.map(({ letter, room }, index) => <span key={index} data-room={room}>{letter}</span>)}
          </div>
        </div>
      </section>

      <section className={styles.closing} aria-labelledby="server-closing-title">
        <div className={`frame ${styles.closingFrame}`}>
          <div className={styles.closingCopy}>
            <h2 id="server-closing-title" className="display-page">There is a seat for you.</h2>
            <p className="lead">Open YO Voice in your browser, make a Server and bring the people you already talk to.</p>
            <div className={styles.actions}>
              <Link href={APP_ENTRY_PATH} className="premium-button">Open YO Voice</Link>
              <Link href="/faq" className={styles.quiet}>
                See common questions <ArrowRight className="arrow-nudge" size={18} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className={styles.circle} aria-hidden="true">
            <span className={styles.seat}>You</span>
            {SEATS.map((name) => <Person key={name} name={name} />)}
            <span className={styles.mic}><Mic strokeWidth={1.8} /></span>
          </div>
          <p className={styles.closingNote}>Sample people</p>
        </div>
      </section>
    </div>
  );
}
