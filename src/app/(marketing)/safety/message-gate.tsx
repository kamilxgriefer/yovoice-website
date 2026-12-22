import type { CSSProperties } from "react";

import s from "./message-gate.module.css";

/**
 * "Who can message you", the app's own setting, to try on the page: choose,
 * and see whose voice still reaches you. Native radio buttons and `:has()`;
 * no script. The rules are the server's (assertDirectMessagePrivacy in the
 * app's functions/messaging/direct_integrity.js), which is why a friend you
 * do not follow is left out under "People you follow".
 */
const CHOICES = [
  { id: "everyone", label: "Everyone", detail: "Any active YO Voice member can start a conversation with you. A new account starts here." },
  { id: "follow", label: "People you follow", detail: "Only people you chose to follow can send you a direct message." },
  { id: "friends", label: "Friends only", detail: "Only accepted friends can send new text, photo or voice messages." },
  { id: "nobody", label: "Nobody", detail: "No one can send you new direct messages. Your existing history stays visible." },
] as const;

const PEOPLE = [
  { name: "Mia", hue: "teal", tie: "a friend you follow", friend: true, follow: true, lanes: [-5, -4] },
  { name: "Marcus", hue: "amber", tie: "a friend", friend: true, follow: false, lanes: [-3, -2] },
  { name: "Ada", hue: "pink", tie: "a friend", friend: true, follow: false, lanes: [-1, 0] },
  { name: "Tom", hue: "green", tie: "you follow him", friend: false, follow: true, lanes: [1, 2] },
  { name: "Zoe", hue: "red", tie: "you follow her", friend: false, follow: true, lanes: [3, 4] },
  { name: "Leo", hue: "coral", tie: "a stranger", friend: false, follow: false, lanes: [5] },
] as const;

/** Every person's row is 100 high; the eleven strands gather at the middle. */
const ROW = 100;
const MIDDLE = (PEOPLE.length * ROW) / 2;

function strand(row: number, index: number, lanes: readonly number[]) {
  const from = row * ROW + ROW / 2 + (index - (lanes.length - 1) / 2) * 7;
  const to = MIDDLE + lanes[index] * 7;
  return `M 0,${from} C 190,${from} 210,${to} 400,${to}`;
}

export function MessageGate() {
  return (
    <div className={s.gate}>
      <fieldset className={s.choices}>
        <legend className="display-section">Who can message you?</legend>
        <p className={s.where}>
          Try it. In the app this lives in Settings, and you can change it whenever you like.
        </p>
        {CHOICES.map(({ id, label, detail }) => (
          <label key={id} className={s.choice}>
            <input type="radio" name="who-can-message" value={id} defaultChecked={id === "friends"} aria-describedby={`gate-${id}`} />
            <span className={s.label}>{label}</span>
            <span id={`gate-${id}`} className={s.detail}>{detail}</span>
          </label>
        ))}
      </fieldset>

      <figure className={s.stage}>
        <div className={s.scene}>
          <ul className={s.people}>
            {PEOPLE.map(({ name, hue, tie, friend, follow }) => (
              <li key={name} data-hue={hue} data-friend={friend || undefined} data-follow={follow || undefined} className={s.person}>
                <span className={s.avatar} aria-hidden="true">{name[0]}</span>
                <span>
                  <b>{name}</b>
                  <span className={s.tie}>{tie}</span>
                  {/* What the lines draw, in words: always there for a screen
                      reader, on screen where large text leaves no room to draw. */}
                  <span className={s.reaches}>Can message you</span>
                  <span className={s.stopped}>Can&apos;t message you</span>
                </span>
              </li>
            ))}
          </ul>
          <svg viewBox={`0 0 400 ${PEOPLE.length * ROW}`} preserveAspectRatio="none" aria-hidden="true" focusable="false" className={s.voices}>
            <defs>
              <linearGradient id="gate-voice" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="400" y2="0">
                <stop offset="0" stopColor="#FF3D9A" />
                <stop offset=".5" stopColor="#FF9A3D" />
                <stop offset="1" stopColor="#3DE0FF" />
              </linearGradient>
            </defs>
            {PEOPLE.map(({ name, friend, follow, lanes }, row) => (
              <g key={name} data-friend={friend || undefined} data-follow={follow || undefined} className={s.voice} style={{ "--i": row } as CSSProperties}>
                {lanes.map((lane, index) => (
                  <path key={lane} pathLength={1} d={strand(row, index, lanes)} fill="none" strokeWidth={Math.abs(lane) % 3 === 0 ? 6 : 2.5} />
                ))}
              </g>
            ))}
          </svg>
          <span className={s.you}>You</span>
        </div>
        <figcaption>
          Sample people.<span className={s.legend}> A line that reaches you is a person who can message you.</span>
        </figcaption>
      </figure>
    </div>
  );
}
