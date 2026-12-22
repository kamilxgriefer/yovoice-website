import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowRight, Play } from "lucide-react";

import { AppShot } from "@/components/marketing/app-shot";
import { PageHero } from "@/components/marketing/page-hero";
import { APP_ENTRY_PATH } from "@/lib/auth/auth-redirect";
import { createPageMetadata } from "@/lib/seo/metadata";
import styles from "./features.module.css";

export const metadata = createPageMetadata({
  title: "Features",
  description:
    "A short tour of YO Voice as it is today: record and tap a person, edit before you send, one thread for each person, Servers for your group and a look of your own.",
  path: "/features",
});

/**
 * A tour in the order a person meets the app: record, fix, talk one to one,
 * see what is waiting, talk as a group, then make it yours. Every beat has a
 * real screen of app 3.9.5 (public/screenshots/build-51) and a layout of its
 * own. What is still being checked (calls, some translations) says so.
 */
const servers = [
  { id: "friends", name: "Friends", text: "Drop into the Lounge when someone is already there.", alt: "a Lounge that is live, with a button to join the conversation and the next event below" },
  { id: "community", name: "Community", text: "A live stage, announcements and questions.", alt: "a live stage to watch and listen to, with a live chat under it" },
  { id: "podcast", name: "Podcast", text: "Go live and answer questions. Episode recording is still switched off.", alt: "a live studio to listen to, a note that the session is not being recorded, and the next episode" },
  { id: "family", name: "Family", text: "A calendar, a shared list and memories, by invitation only.", alt: "an invite-only Family Server with a Lounge that is live" },
  { id: "company", name: "Company", text: "Meetings, files and channels that only some people see.", alt: "a meeting to join, with the team whiteboard below" },
] as const;

/** The app's own hues (lib/core/theme/person_color.dart): light, start, end. */
const people = [
  { id: "mia", name: "Mia", light: "#22d3ee", start: "#0c7e91" },
  { id: "marcus", name: "Marcus", light: "#fbbf24", start: "#c25e0a" },
  { id: "ada", name: "Ada", light: "#f472b6", start: "#c03a9a" },
  { id: "simon", name: "Simon", light: "#60a5fa", start: "#2e5bea" },
  { id: "kate", name: "Kate", light: "#c084fc", start: "#9b3df0" },
  { id: "tom", name: "Tom", light: "#34d399", start: "#0b8a5f" },
  { id: "zoe", name: "Zoe", light: "#fb7185", start: "#e0284f" },
  { id: "leo", name: "Leo", light: "#ff8a7a", start: "#db3f45" },
] as const;

const wave = [22, 38, 60, 44, 72, 95, 64, 40, 56, 82, 100, 70, 46, 30, 52, 78, 90, 58, 36, 48, 68, 86, 62, 34, 44, 74, 54, 28, 40, 24];

const backdrops = [
  { name: "Waves", shot: "thread-phone", alt: "The chat with Mia over thin moving waves of magenta, orange and cyan." },
  { name: "Aurora", shot: "thread-aurora-phone", alt: "The same chat over a soft glow of magenta and teal." },
  { name: "Dust", shot: "thread-dust-phone", alt: "The same chat over small floating specks of colour." },
] as const;

const alsoHere = [
  ["Photos and videos", "Photos up to 8 MB and videos up to 60 seconds. You see each one before you send it, and it opens in a responsive full-screen viewer."],
  ["GIFs of our own", "Sixteen original YO Voice GIF animations ship in the app and can be sent in private Chats."],
  ["Voice and video calls", "Call a friend from your chat. We are still checking calls on real phones, and quality still depends on the devices and network involved."],
  ["Invitations", "On a public Server any member can invite friends; on a private Server invites stay with its admins and moderators."],
  ["Block and report", "Both are built in, next to the message or the person they are about."],
  ["Languages", "Choose from 43, with an English fallback where specialist screens are still being translated."],
] as const;

export default function FeaturesPage() {
  return (
    <>
      <PageHero
        bend="phrase"
        title="See what your voice can do."
        description="A short tour of YO Voice as it is today, from the first tap on the microphone to a backdrop of your own."
      />

      <section className={`frame ${styles.record}`} aria-labelledby="record-heading">
        <div className={styles.recordCopy}>
          <h2 id="record-heading" className="display-section">Talk, then tap a person.</h2>
          <p className="lead">Press Record and tap the microphone. On a phone, your people come up around it while you talk. Tap one and your message is on its way.</p>
          <p className={styles.note}>Up to 60 seconds a message. Screens on this page show sample people.</p>
        </div>
        <Image
          src="/screenshots/build-51/record-arc.webp"
          alt="Recording in YO Voice: sample people Mia, Marcus, Ada, Simon and Kate stand in an arc above a large stop button, and a strip below shows six seconds of the recorded voice."
          width={2000}
          height={1913}
          sizes="(max-width: 63.99rem) 100vw, 60vw"
          preload
          className={styles.wheel}
        />
      </section>

      <section className={`frame ${styles.studio}`} aria-labelledby="studio-heading">
        <div className={styles.studioCopy}>
          <h2 id="studio-heading" className="display-section">Stop, and it is yours to fix.</h2>
          <p className="lead">Trim the ends, cut out a part, change the volume, give it a name. If you cut too much, undo it. Then send it to one person or to several at once.</p>
        </div>
        <Image
          src="/screenshots/build-51/studio-editor.webp"
          alt="Editing a recording in YO Voice: a wide sound wave from magenta to cyan, with three seconds selected in the middle and buttons to listen, cut and undo."
          width={1918}
          height={1101}
          sizes="(max-width: 63.99rem) 544px, 920px"
          className={styles.editor}
        />
        <div className={styles.sendTo}>
          <AppShot
            name="send-to-phone"
            alt="Choosing who gets the recording: Marcus and Ada are selected, and the button says Send to 2 people."
            sizes="(max-width: 63.99rem) 60vw, 330px"
          />
        </div>
      </section>

      <section className={styles.threadBand} aria-labelledby="thread-heading">
        <div className={`frame ${styles.thread}`}>
          <h2 id="thread-heading" className="display-section">One thread for each person.</h2>
          <div className={styles.threadPhone}>
            <AppShot
              name="thread-phone"
              alt="A chat with sample person Mia: voice messages of 14, 23 and 8 seconds and short texts, one under the other."
              sizes="(max-width: 63.99rem) 72vw, 380px"
            />
          </div>
          <p className={`lead ${styles.threadCopy}`}>Say it, type it or send a picture. It all stays in one place, in order, and your people listen when they have a moment.</p>
        </div>
      </section>

      <section className={styles.home} aria-labelledby="home-heading">
        <div className={styles.homeCopy}>
          <h2 id="home-heading" className="display-section">Home tells you what is waiting.</h2>
          <p className="lead">One headline counts your new messages and one button opens the latest.</p>
          <p className="lead">When nothing is waiting, the headline says something about the moment instead. It can mention the weather, if you type in a city.</p>
        </div>
        <div className={styles.homeShot}>
          <AppShot
            kind="window"
            name="window-start"
            alt="Home in YO Voice on a computer: the headline says 3 new messages, sample people Mia and Simon are waiting, and a wide button says Listen, Mia."
            sizes="(max-width: 63.99rem) 46rem, 1080px"
          />
        </div>
      </section>

      <section className={styles.servers} aria-labelledby="servers-heading">
        <div className={`frame ${styles.serversCopy}`}>
          <h2 id="servers-heading" className="display-section">A Server for the whole group.</h2>
          <div>
            <p className="lead">Voice and text channels for the people you invite. Choose Friends, Community, Podcast, Family or Company, and drop in when someone is already talking.</p>
            <Link href="/servers" className={`link-accent focus-ring ${styles.more}`}>
              Look inside Servers <ArrowRight className="arrow-nudge size-5" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className={styles.strip} role="region" aria-label="Five kinds of Server" tabIndex={0}>
          <ul>
            {servers.map(({ id, name, text, alt }) => (
              <li key={id}>
                <AppShot name={`server-${id}-phone`} alt={`A ${name} Server on a phone: ${alt}.`} sizes="(max-width: 63.99rem) 66vw, 300px" />
                <h3 className="display-card">{name}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`frame ${styles.colours}`} aria-labelledby="colour-heading">
        <h2 id="colour-heading" className="display-section">Everyone has a colour.</h2>
        <p className="lead">It comes with your account and it is the same on every device. The wave of your voice wears it, and so does your initial when you have no photo.</p>
        <fieldset className={styles.people}>
          <legend>Pick one of our sample people to see their voice.</legend>
          {people.map(({ id, name, light, start }, index) => (
            <label key={id} style={{ "--light": light, "--start": start } as CSSProperties}>
              <input type="radio" name="person" value={id} defaultChecked={index === 0} />
              <span className={styles.glass} aria-hidden="true">{name[0]}</span>
              <span>{name}</span>
            </label>
          ))}
        </fieldset>
        <div className={styles.track} aria-hidden="true">
          <div className={styles.bubble}>
            <span className={styles.play}><Play className="size-6 fill-current" /></span>
            <span className={styles.wave}>
              {wave.map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}
            </span>
            <span>0:12</span>
          </div>
        </div>
      </section>

      <section className={`frame ${styles.look}`} aria-labelledby="look-heading">
        <ul className={styles.backdrops}>
          {backdrops.map(({ name, shot, alt }) => (
            <li key={name}>
              <Image src={`/screenshots/build-51/${shot}.webp`} alt={alt} width={1170} height={2532} sizes="(max-width: 63.99rem) 50vw, 420px" />
              <p className="display-card">{name}</p>
            </li>
          ))}
        </ul>
        <div className={styles.lookCopy}>
          <h2 id="look-heading" className="display-section">Set the mood.</h2>
          <p className="lead">Something quiet can move behind your chats: Waves, Aurora or Dust. Or use your own photo, which stays on your device.</p>
          <p className="lead">Quick settings keep the rest one tap away: do not disturb, sounds, dark, how loud voice messages play and how your microphone listens.</p>
        </div>
        <Image
          src="/screenshots/build-51/quick-settings.webp"
          alt="The quick settings card: do not disturb, sounds, dark and backdrop, your status, voice message volume, and a microphone mode of Natural, Boosted or Less noise."
          width={1110}
          height={1314}
          sizes="(max-width: 63.99rem) 84vw, 400px"
          className={styles.quick}
        />
      </section>

      <section className={`frame ${styles.also}`} aria-labelledby="also-heading">
        <h2 id="also-heading" className="display-section">Also in the app</h2>
        <dl>
          {alsoHere.map(([term, text]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={`frame ${styles.end}`} aria-labelledby="end-heading">
        <h2 id="end-heading" className="display-page">Your turn to talk.</h2>
        <Link href={APP_ENTRY_PATH} className={`premium-button focus-ring ${styles.open}`}>
          Open YO Voice <ArrowRight className="arrow-nudge size-5" aria-hidden="true" />
        </Link>
        <p>On the web today. Phone apps are in testing.</p>
      </section>
    </>
  );
}
