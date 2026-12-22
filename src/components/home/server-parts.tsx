import type { ReactNode } from "react";

import s from "./home.module.css";
import { Avatar, MicrophoneSign } from "./parts";
import type { PersonId } from "./people";

/**
 * One large part of each of the five rooms, as the app draws it (the captures
 * server-*-phone.webp), stepping out beside the phone. The words on them are
 * the app's own. `data-pop` marks what arrives one after the other once the
 * part stands, `data-wave` what follows the voice, `data-drawn` the line that
 * is drawn.
 */

const CALENDAR = "M19 4h-1V2h-2v2H8V2H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2Zm0 16H5V10h14v10Zm0-12H5V6h14v2ZM9 14H7v-2h2v2Zm4 0h-2v-2h2v2Zm4 0h-2v-2h2v2Zm-8 4H7v-2h2v2Zm4 0h-2v-2h2v2Zm4 0h-2v-2h2v2Z";
const BROADCAST = [
  "M14 12a2 2 0 0 1-1 1.72V22h-2v-8.28A2 2 0 1 1 14 12Z",
  "M12 6a6 6 0 0 0-4.06 10.4l1.42-1.42a4 4 0 1 1 5.28 0l1.42 1.42A6 6 0 0 0 12 6Z",
  "M12 2A10 10 0 0 0 5.11 19.24l1.42-1.42a8 8 0 1 1 10.94 0l1.42 1.42A10 10 0 0 0 12 2Z",
];

const Icon = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 24 24">{children}</svg>;
const Line = ({ d }: { d: string }) => <path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />;
const Pen = () => (
  <Icon>
    <Line d="M3.5 8.3c2-3.4 5.6-4.7 6.1-2.9.6 2.2-5 4.4-4.3 6.9.6 2 3.6-.5 5.4-2.4" />
    <Line d="m8.6 20.2 1-4.1 8.2-8.2 3.1 3.1-8.2 8.2-4.1 1Z" />
  </Icon>
);

const Live = ({ since }: { since?: boolean }) => (
  <span className={s.onAir}>
    <b>LIVE</b>
    {since ? <span>Live since 9:12 AM</span> : null}
  </span>
);

/** The app's card: an icon, a name, a sentence, and what you can press. */
function Card({ icon, title, body, press, open }: { icon: ReactNode; title: string; body: string; press?: ReactNode; open: ReactNode }) {
  return (
    <div className={s.card}>
      <span className={s.tile}>{icon}</span>
      <strong>{title}</strong>
      <p>{body}</p>
      <span className={s.presses}>
        {press ? <span className={s.press}>{press}</span> : null}
        <span className={s.open}>{open}</span>
      </span>
    </div>
  );
}

/** People who come in one after the other. */
const People = ({ ids, className }: { ids: readonly PersonId[]; className: string }) => (
  <span className={className}>
    {ids.map((id) => (
      <span key={id} data-pop="">
        <Avatar id={id} />
      </span>
    ))}
  </span>
);

/** Friends: the next evening, and who is coming. */
const Friends = () => (
  <>
    <Card
      icon={<Icon><path d={CALENDAR} /></Icon>}
      title="Next event"
      body="Plan a date and time, then see who is coming."
      press="Open events"
      open="Events"
    />
    <People ids={["mia", "marcus", "ada", "simon"]} className={s.coming} />
  </>
);

/** Community: the stage on air, and the people who listen. */
const Community = () => (
  <>
    <div className={s.stage}>
      <Live />
      <span className={s.tower}>
        <Icon>
          {BROADCAST.map((d, i) => (
            <path key={d} d={d} data-wave={i} />
          ))}
        </Icon>
      </span>
      <strong>LIVE Stage</strong>
      <span className={s.watch}>Watch</span>
    </div>
    <People ids={["kate", "tom", "marcus", "mia", "simon"]} className={s.audience} />
  </>
);

/** Podcast: the studio's microphone, and the next episode. */
const Podcast = () => (
  <>
    <Card
      icon={<Icon><path d={CALENDAR} /></Icon>}
      title="Next episode"
      body="Open the show schedule to see upcoming live episodes and reminders."
      press="Open program"
      open="Program"
    />
    <span className={s.studio} data-pop="">
      <i data-wave="1" />
      <i data-wave="2" />
      <b>
        <MicrophoneSign />
      </b>
    </span>
  </>
);

/** Family: home, and the people who are somewhere else. */
const Family = () => (
  <>
    <div className={s.place}>
      <strong>A place for your conversation</strong>
      <Live since />
      <span className={s.join}>Join the conversation</span>
    </div>
    <span className={s.house} data-pop="">
      <Icon>
        <Line d="M3.4 11 12 4l8.6 7M5.8 9.4V20h12.4V9.4" />
        <Line d="M12 17.2c-2.7-1.9-3.7-3.1-3.7-4.5a1.95 1.95 0 0 1 3.7-.9 1.95 1.95 0 0 1 3.7.9c0 1.4-1 2.6-3.7 4.5Z" />
      </Icon>
    </span>
    <People ids={["ada", "tom"]} className={s.apart} />
  </>
);

/** Company: a line drawn on the shared canvas. */
const Company = () => (
  <>
    <svg className={s.sketch} viewBox="0 0 290 150">
      <path
        data-drawn=""
        pathLength={1}
        d="M26 104c-14-34 8-70 40-66 30 4 36 48 10 62-22 12-50-2-46-30 4-30 44-42 74-22 22 15 24 40 50 38 24-2 26-34 50-34 18 0 24 18 20 34-4 18-26 24-36 10-12-18 6-52 34-54 22-2 34 14 40 30l-24-2 25 4 7-24"
      />
    </svg>
    <Card icon={<Pen />} title="Team whiteboard" body="Open the shared canvas. Completed lines are saved for everyone on this server." open="Whiteboard" />
  </>
);

export const SERVER_PARTS = { friends: Friends, community: Community, podcast: Podcast, family: Family, company: Company } as const;
