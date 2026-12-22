import { Fragment, type CSSProperties, type ReactNode } from "react";

import s from "./home.module.css";
import { PEOPLE, type PersonId } from "./people";
import { PLACES, STANDS, type Both, type Place, type PlaceName, type StandName } from "./places";

/**
 * The app's own parts, rebuilt at any size: every length in the stylesheet is
 * N app pixels times `--u`, so a part at 2.6 times is laid out at 2.6 and never
 * stretched. They are pictures of the app for the eye; what they say is said
 * in words next to them, so each holder is hidden from assistive technology.
 *
 * `data-part` is the name the moving scene finds a part by.
 */

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const variables = ({ wide, narrow }: Both<Place>): Vars => ({
  "--xw": wide[0].toFixed(1),
  "--yw": wide[1].toFixed(1),
  "--uw": wide[2],
  "--rw": wide[3] ?? 0,
  "--xn": narrow[0].toFixed(1),
  "--yn": narrow[1].toFixed(1),
  "--un": narrow[2],
  "--rn": narrow[3] ?? 0,
});

/** Puts a part at its place in the drawing. */
export function At({ part, place, end, children }: { part: string; place: Both<Place>; end?: boolean; children: ReactNode }) {
  return (
    <div className={s.part} data-part={part} data-end={end ? "" : undefined} style={variables(place)}>
      {children}
    </div>
  );
}
export function Part({ name, end, children }: { name: PlaceName; end?: boolean; children: ReactNode }) {
  return (
    <At part={name} place={PLACES[name]} end={end}>
      {children}
    </At>
  );
}

/** The place of a phone, for its picture in the still version. */
export function standStyle(name: StandName): Vars {
  const { wide, narrow } = STANDS[name];
  return { "--xw": wide.x, "--yw": wide.y, "--hw": wide.h, "--xn": narrow.x, "--yn": narrow.y, "--hn": narrow.h };
}

export function Avatar({ id, named, onAir, badge }: { id: PersonId; named?: boolean; onAir?: boolean; badge?: string }) {
  const { name, hue, from, to } = PEOPLE[id];
  return (
    <div className={s.avatar} data-on-air={onAir ? "" : undefined} style={{ "--hue": hue, "--from": from, "--to": to } as Vars}>
      <span className={s.disc}>
        <em>{name[0]}</em>
      </span>
      {named ? <span className={s.name}>{name}</span> : null}
      {badge ? (
        <span className={s.badge} data-badge>
          {badge}
        </span>
      ) : null}
    </div>
  );
}

/** Heights of a voice message's bars, in app pixels. */
const VOICE = [10, 18, 13, 24, 15, 28, 14, 20, 11, 23, 15, 29, 14, 20, 10, 17, 26, 14, 19, 12, 17, 23, 13, 28];
const RECORDING = [9, 11, 13, 14, 14, 15, 10, 15, 13, 13, 13, 16, 9, 8, 11, 12, 14, 18, 16, 12, 12, 10, 13, 15, 14, 11, 12, 14];
export const VOICE_BARS = VOICE.length;

/** `heard` bars from the left have been played. */
function Bars({ heights, heard = 0 }: { heights: readonly number[]; heard?: number }) {
  return (
    <span className={s.bars}>
      {heights.map((height, i) => (
        <b key={i} data-heard={i < heard ? "" : undefined} style={{ "--h": height, "--i": i } as Vars} />
      ))}
    </span>
  );
}

const Play = () => (
  <svg viewBox="0 0 24 24">
    <path d="M8.2 5.6v12.8c0 .8.9 1.3 1.55.85l9.2-6.4a1.03 1.03 0 0 0 0-1.7l-9.2-6.4C9.1 4.3 8.2 4.8 8.2 5.6Z" />
  </svg>
);
const CAPSULE_ARMS = "M18.4 11.1a.95.95 0 0 0-1.9 0 4.5 4.5 0 0 1-9 0 .95.95 0 0 0-1.9 0 6.4 6.4 0 0 0 5.45 6.32v2.63a.95.95 0 0 0 1.9 0v-2.63a6.4 6.4 0 0 0 5.45-6.32Z";

export function VoiceMessage({ from, time, heard }: { from: "me" | "them"; time: string; heard?: number }) {
  return (
    <div className={`${s.bubble} ${s.voice}`} data-from={from}>
      <span className={s.play}>
        <Play />
      </span>
      <Bars heights={VOICE} heard={heard} />
      <span className={s.time} data-time>
        {time}
      </span>
    </div>
  );
}
export const TextMessage = ({ children }: { children: ReactNode }) => (
  <div className={`${s.bubble} ${s.text}`} data-from="me">
    <span>{children}</span>
  </div>
);
export const Typing = () => (
  <div className={`${s.bubble} ${s.text} ${s.typing}`} data-from="me">
    <b />
    <b />
    <b />
  </div>
);
export const Stamp = ({ children }: { children: ReactNode }) => (
  <div className={s.stamp}>
    <span>{children}</span>
    <svg viewBox="0 0 24 24">
      <path d="m1.8 13.8 4.6 4.6M8.4 14.2l4.2 4.2L22.4 8.2M6.6 13.6l9.6-9.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
);

/** The recording: its time, its sound, Stop and Discard. */
export const RecordingCapsule = () => (
  <div className={s.capsule}>
    <span className={s.live} />
    <span className={s.time} data-time>
      0:06
    </span>
    <Bars heights={RECORDING} />
    <span className={s.stop} />
    <span className={s.discard}>
      <svg viewBox="0 0 24 24">
        <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    </span>
  </div>
);

/** One person in a voice channel. */
export function Seat({ letter, name, muted, talking }: { letter: string; name: string; muted?: boolean; talking?: boolean }) {
  return (
    <div className={s.seat} data-talking={talking ? "" : undefined}>
      <span className={s.ring} data-ring />
      <span className={s.ring} data-ring />
      <span className={s.disc}>{letter}</span>
      <span className={s.name}>
        <span>{name}</span>
        <svg viewBox="0 0 24 24" className={s.iconMic}>
          <path fillRule="evenodd" d="M12 14.2a3.1 3.1 0 0 0 3.1-3.1V5.1a3.1 3.1 0 0 0-6.2 0v6a3.1 3.1 0 0 0 3.1 3.1Zm-1.3-9.1a1.3 1.3 0 0 1 2.6 0v6a1.3 1.3 0 0 1-2.6 0Z" />
          <path d={CAPSULE_ARMS} />
          {muted ? (
            <Fragment>
              <path d="M4 3.2 20.4 19.6" stroke="#1d1036" strokeWidth="4.2" />
              <path d="M4.4 3 21 19.6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
            </Fragment>
          ) : null}
        </svg>
        <svg viewBox="0 0 24 24" className={s.iconWave}>
          <path d="M3 10.5v3M7.5 7.5v9M12 3.5v17M16.5 7.5v9M21 10.5v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
    </div>
  );
}

export const MicrophoneSign = () => (
  <svg viewBox="0 0 24 24">
    <path d="M12 14.2a3.1 3.1 0 0 0 3.1-3.1V5.1a3.1 3.1 0 0 0-6.2 0v6a3.1 3.1 0 0 0 3.1 3.1Z" />
    <path d={CAPSULE_ARMS} />
  </svg>
);

/** The app's microphone, the full stop of "Your turn". */
export const Microphone = () => (
  <span className={s.microphone}>
    <i />
    <i />
    <i />
    <span className={s.disc}>
      <MicrophoneSign />
    </span>
  </span>
);

/** The button people stand around while you record. */
export const RecordButton = () => (
  <div className={s.record}>
    <i />
    <i />
    <span className={s.sweep} />
    <span className={s.disc} />
  </div>
);
