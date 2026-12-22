import type { CSSProperties, ReactNode } from "react";
import { getImageProps } from "next/image";
import Link from "next/link";

import { HOW_IT_WORKS_STEPS } from "@/components/sections/how-it-works-copy";
import { serverTemplates } from "@/content/server-templates";
import { APP_ENTRY_PATH } from "@/lib/auth/auth-redirect";

import { QUESTIONS, RULES, SERVER_FIELDS } from "./copy";
import { HomeStage } from "./home-stage";
import s from "./home.module.css";
import { At, Avatar, Microphone, Part, RecordButton, RecordingCapsule, Seat, Stamp, TextMessage, Typing, VoiceMessage, standStyle } from "./parts";
import { ON_WHEEL, type PersonId } from "./people";
import { PHONES } from "./pictures";
import { CIRCLE_OF_PEOPLE, PLACES, STANDS, inCircle, onWheel, type StandName } from "./places";
import { SERVER_PARTS } from "./server-parts";
import { StillRibbon } from "./still-ribbon";

/**
 * The homepage, "Loud, warm, alive" (direction B, chosen by the owner on
 * 2026-12-22): the sentence as large as the page, a phone that drives up into
 * it, and one voice message followed from the button to the answer.
 *
 * What the server sends is a complete page without movement. Each scene is
 * built of layers (words, people behind the phone, the phone, parts in front),
 * and every part stands where `places.ts` says. `home-stage.tsx` then takes
 * over on browsers that can: it pins the same layers to the window
 * (`data-live`), swaps the pictures of the phone for one canvas and lets the
 * scroll move everything. Nothing it does adds or changes a word.
 */

/** One layer of a scene. In the still page it fills its scene; in the moving one, the window. */
/**
 * One sheet of the picture, `z` deep. In the moving page its frame is held to
 * the window and nothing ever writes to it: a browser that scrolls and draws at
 * the same time can only keep a frame still that does not change. The scene
 * moves, colours and cuts what is inside.
 */
function Layer({ z, pin = "", className = "", hidden, children, ...rest }: { z: number; pin?: string; className?: string; hidden?: boolean; children?: ReactNode; [data: `data-${string}`]: string | undefined }) {
  return (
    <div className={`${s.pin} ${pin}`} style={{ zIndex: z }}>
      <div className={`${s.layer} ${className}`} aria-hidden={hidden || undefined} {...rest}>
        {children}
      </div>
    </div>
  );
}

/** Where a link to this section lands, in both versions. */
const Mark = ({ id }: { id: string }) => <span id={id} className={s.mark} data-mark={id} />;

/** The picture is this many heights of the phone wide and tall, so the light round it fades out inside it. */
const ACROSS = 1.02;
const DOWN = 1.52;

/**
 * The phone, standing still: a picture made with the scene's own engine at the
 * scene's own pose, so the canvas can take its place without anyone noticing.
 * After a change to a stand, a capture or a shader, bake them again:
 * `node tools/bake-home-phones.mjs`.
 */
function StillPhone({ name, eager }: { name: StandName; eager?: boolean }) {
  const source = (narrow: boolean) => {
    const form = narrow ? "narrow" : "wide";
    const { h } = STANDS[name][form];
    return getImageProps({
      alt: "",
      src: PHONES[name][form],
      width: Math.round(h * ACROSS),
      height: Math.round(h * DOWN),
      sizes: `${Math.round((h * ACROSS) / (narrow ? 3.9 : 14.4))}vw`,
      loading: eager ? "eager" : "lazy",
      fetchPriority: eager ? "high" : undefined,
    }).props;
  };
  const wide = source(false);
  const narrow = source(true);
  return (
    <picture className={s.phone} data-phone={name} style={standStyle(name)}>
      <source media="(max-width: 62.49rem), (max-aspect-ratio: 11/10)" srcSet={narrow.srcSet} sizes={narrow.sizes} />
      {/* Two drawings, so two sources; Next prepares both above. */}
      <img {...wide} alt="" />
    </picture>
  );
}

const Actions = () => (
  <p className={s.actions}>
    <Link href={APP_ENTRY_PATH} className={s.button}>
      Open YO Voice
    </Link>
    <Link href="/download" className={`${s.button} ${s.ghost}`}>
      Use it on your phone
    </Link>
  </p>
);

function Start() {
  return (
    <section className={`${s.scene} ${s.night} ${s.start}`} aria-labelledby="hero-heading">
      <Mark id="start" />
      <Layer z={1} pin={s.leaves} className={s.words} data-words="start">
        <h1 id="hero-heading" className={s.headline} data-headline>
          <span className={s.rowOne}>
            <span data-word>Say</span> <span data-word>it</span> <span data-word>with</span>
          </span>{" "}
          <span className={s.rowTwo}>
            <span data-word>your</span> <span data-word>voice.</span>
          </span>
        </h1>
        <div className={s.intro} data-intro>
          <p className={s.lead}>Press Record, say it, send it. Your people listen when they have a moment.</p>
          <Actions />
          <p className={s.note}>In your browser today. Phone apps in testing.</p>
          <p className={s.note}>Screens show sample people.</p>
        </div>
      </Layer>
      <Layer z={9} className={s.behind} hidden>
        <StillRibbon id="start" curve={[[-20, 800], [170, 640], [420, 850], [860, 560]]} spread={[[0, 5], [8, 20], [-12, 26], [0, 32]]} from={-60} to={740} />
        <Part name="ada">
          <Avatar id="ada" />
        </Part>
        <Part name="marcus">
          <Avatar id="marcus" />
        </Part>
        <Part name="simon">
          <Avatar id="simon" />
        </Part>
      </Layer>
      <Layer z={10} className={s.device} hidden>
        <StillPhone name="start" eager />
      </Layer>
      <Layer z={11} className={s.front} hidden>
        <Part name="sayOne" end>
          <TextMessage>So, about yesterday</TextMessage>
        </Part>
        <Part name="sayTwo" end>
          <TextMessage>It&rsquo;s a long one</TextMessage>
        </Part>
        <Part name="typing" end>
          <Typing />
        </Part>
        <Part name="loud">
          <VoiceMessage from="me" time="0:14" heard={24} />
        </Part>
        <Part name="loudStamp">
          <Stamp>9:16 AM</Stamp>
        </Part>
        <Part name="loudMia">
          <Avatar id="mia" />
        </Part>
      </Layer>
    </section>
  );
}

function Record() {
  return (
    <section className={`${s.scene} ${s.recording}`} aria-labelledby="how-heading">
      <Mark id="how-it-works" />
      {/* The first word is already there in the night, and the colour turns it to ink: the scene puts a copy of it here. */}
      <Layer z={1} className={`${s.words} ${s.early}`} data-early hidden />
      {/* The light at the edge of the opening circle: cyan outside, white inside. */}
      <Layer z={2} className={s.rimCool} data-field="rim-cool" hidden />
      <Layer z={2} className={s.rimHot} data-field="rim-hot" hidden />
      <Layer z={3} className={`${s.words} ${s.hot}`} data-field="hot">
        <div className={s.matte} data-matte />
        <div className={s.steps} data-words="record">
          <h2 id="how-heading" className="sr-only">
            How it works: press, say it, send
          </h2>
          <ol>
            {HOW_IT_WORKS_STEPS.map(({ title, body }) => (
              <li key={title} data-step>
                <h3>{title}.</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </Layer>
      <Layer z={10} className={s.device} hidden>
        <StillPhone name="record" />
      </Layer>
      <Layer z={11} className={s.front} hidden>
        <Part name="hub">
          <RecordButton />
        </Part>
        <Part name="capsule">
          <RecordingCapsule />
        </Part>
        {ON_WHEEL.slice(0, 5).map((id, slot) => (
          <At key={id} part={`wheel-${id}`} place={{ wide: onWheel(slot, PLACES.hub.wide), narrow: onWheel(slot, PLACES.hub.narrow) }}>
            <Avatar id={id} named badge={id === "mia" ? "1" : undefined} />
          </At>
        ))}
        {/* The sixth stands behind the others until the wheel turns. */}
        <div className={s.spare}>
          <At part="wheel-tom" place={{ wide: onWheel(4, PLACES.hub.wide), narrow: onWheel(4, PLACES.hub.narrow) }}>
            <Avatar id="tom" named />
          </At>
          <At part="bloom" place={{ wide: onWheel(2, PLACES.hub.wide), narrow: onWheel(2, PLACES.hub.narrow) }}>
            <div className={s.bloom} />
          </At>
        </div>
      </Layer>
      <p className="sr-only">On the screen: a recording at six seconds, with the people you can send it to around the button.</p>
    </section>
  );
}

const CROWD: readonly PersonId[] = ["mia", "marcus", "ada", "simon", "kate"];

function Chats() {
  return (
    <section className={`${s.scene} ${s.night} ${s.chats}`} aria-labelledby="chats-heading">
      <Mark id="chats" />
      <Layer z={1} className={s.words} data-words="chats">
        <h2 id="chats-heading">
          <span>One thread</span> <span>per person.</span>
        </h2>
        <p className={s.body}>Voice and text side by side, with the people you know.</p>
        <div className={s.crowd} aria-hidden="true">
          {CROWD.map((id) => (
            <Avatar key={id} id={id} named />
          ))}
        </div>
      </Layer>
      <Layer z={9} className={s.behind} hidden>
        <StillRibbon id="chats" curve={[[760, 390], [320, 760], [-170, 480], [-800, 730]]} spread={[[0, 26], [-14, 20], [10, 16], [0, 5]]} from={-760} to={400} faint />
      </Layer>
      <Layer z={10} className={s.device} hidden>
        <StillPhone name="chats" />
      </Layer>
      <Layer z={11} className={s.front} hidden>
        <Part name="sent">
          <VoiceMessage from="me" time="0:14" heard={24} />
        </Part>
        <Part name="reply">
          <VoiceMessage from="them" time="0:23" heard={9} />
        </Part>
        <Part name="miaAnswers">
          <Avatar id="mia" onAir />
        </Part>
      </Layer>
      <p className="sr-only">On the screen: a conversation with Mia. Your voice message of fourteen seconds, and her answer of twenty-three.</p>
    </section>
  );
}

function Servers() {
  return (
    <section className={`${s.scene} ${s.servers}`} aria-labelledby="servers-heading">
      <Mark id="servers" />
      <div className={s.lounge}>
        <Layer z={4} className={s.rimPale} data-field="rim-pale" hidden />
        <Layer z={5} className={`${s.words} ${s.cyan}`} data-field="cyan">
          <div className={s.drop} data-words="live">
            <h2 id="servers-heading" className={s.loud}>
              Drop in live.
            </h2>
            <p className={s.body}>Servers have voice channels. See when one is live, walk in and talk.</p>
          </div>
        </Layer>
        <Layer z={10} className={s.device} hidden>
          <StillPhone name="live" />
        </Layer>
        <Layer z={11} className={s.front} hidden>
          <Part name="you">
            <Seat letter="A" name="you" />
          </Part>
          <Part name="adaLive">
            <Seat letter="A" name="Ada" />
          </Part>
          <Part name="miaLive">
            <Seat letter="M" name="Mia" talking />
          </Part>
          <Part name="simonLive">
            <Seat letter="S" name="Simon" muted />
          </Part>
        </Layer>
        <Layer z={12} className={s.look} data-words="look">
          <Link href="/servers" className={`${s.button} ${s.dark}`}>
            See how Servers work
          </Link>
        </Layer>
      </div>
      <p className="sr-only">On the screen: the Lounge of a Server with four people in it, Mia speaking. There are five types of Server:</p>
      <ol className={s.types}>
        {serverTemplates.map(({ id, name, headline }) => {
          const Shown = SERVER_PARTS[id];
          return (
            <li key={id} className={s.pin} style={{ zIndex: 5 }}>
              <div className={`${s.layer} ${s.type}`} data-type={id} style={{ "--field": SERVER_FIELDS[id] } as CSSProperties}>
                <div className={s.drop} data-words={id}>
                  <h3 className={s.loud} data-name={id}>
                    {name}.
                  </h3>
                  <p className={s.body}>{headline}</p>
                </div>
                {/* The moving page lifts the part into the layer in front of its phone. */}
                <div className={s.typePhone} aria-hidden="true">
                  <StillPhone name={id} />
                  <Part name={id}>
                    <Shown />
                  </Part>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Rules() {
  const { people, report, age, leave, data, ads } = RULES;
  const link = (rule: { href: string; action: string }) => (
    <Link href={rule.href} className={s.inline}>
      {rule.action}
    </Link>
  );
  return (
    <section id="your-rules" className={s.rules} aria-labelledby="rules-heading" data-flow="rules">
      <div className={s.seam} aria-hidden="true">
        <i />
        <b />
      </div>
      <div className={s.sheet}>
        <h2 id="rules-heading">
          <span>Your people,</span>{" "}
          <span>
            your rules.
            <span className={s.together} aria-hidden="true">
              {(["ada", "mia", "marcus"] as const).map((id) => (
                <Avatar key={id} id={id} />
              ))}
            </span>
          </span>
        </h2>
        <ul className={s.facts}>
          <li className={s.factPeople}>
            <h3>{people.title}</h3>
            <p>{people.body}</p>
          </li>
          <li className={s.factAds}>
            <h3>{ads.title}</h3>
            <p>{ads.body}</p>
          </li>
          <li className={s.factReport}>
            <h3>{report.title}</h3>
            <p>{report.body}</p>
          </li>
          <li className={s.factAge}>
            <h3>{age.title}</h3>
            <p>
              {age.body} {link(age)}
            </p>
          </li>
          <li className={s.factLeave}>
            <h3>{leave.title}</h3>
            <p>
              {leave.body} {link(leave)}
            </p>
          </li>
          <li className={s.factData}>
            <h3>{data.title}</h3>
            <p>
              {data.body} {link(data)}
            </p>
          </li>
        </ul>
      </div>
    </section>
  );
}

function Questions() {
  return (
    <section id="questions" className={s.questions} aria-labelledby="questions-heading" data-flow="questions">
      <div className={s.sheet}>
        <h2 id="questions-heading">
          <span>Questions</span> <span>people ask</span>
        </h2>
        <div className={s.asked}>
          {QUESTIONS.map(({ question, answer }) => (
            <details key={question} name="home-questions">
              <summary>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 12h16M12 4v16" />
                </svg>
                <h3>{question}</h3>
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
        <p className={s.more}>
          <Link href="/faq" className={`${s.button} ${s.dark}`}>
            All questions and answers
          </Link>
        </p>
      </div>
    </section>
  );
}

function Get() {
  return (
    <section className={`${s.scene} ${s.night} ${s.get}`} aria-labelledby="get-heading" data-flow="get">
      <Mark id="get" />
      <Layer z={1} className={s.words} data-words="get">
        <h2 id="get-heading">
          Your turn<span className="sr-only">.</span>
          <span className={s.fullStop} data-stop aria-hidden="true">
            <Microphone />
          </span>
        </h2>
        <div className={s.turn}>
          <Actions />
          <p className={s.note}>Free: an account, friends, Chats and Servers.</p>
        </div>
      </Layer>
      <Layer z={9} className={s.behind} hidden>
        <StillRibbon id="get" curve={[[-840, 840], [-290, 820], [70, 540], [870, 660]]} spread={[[0, 5], [12, 19], [-17, 27], [0, 37]]} from={-720} to={720} />
      </Layer>
      <Layer z={10} className={s.device} hidden>
        <StillPhone name="get" />
      </Layer>
      <Layer z={11} className={s.front} hidden>
        {CIRCLE_OF_PEOPLE.map(({ id }, i) => (
          <At key={id} part={`circle-${id}`} place={inCircle(i)}>
            <Avatar id={id} named />
          </At>
        ))}
      </Layer>
      <Layer z={8} className={s.closing} data-field="closing" hidden />
    </section>
  );
}

export function Home() {
  return (
    <div className={s.room}>
      <div className={s.home} data-home>
        <Layer z={0} className={s.sky} data-sky hidden />
        <div className={s.pin} style={{ zIndex: 10 }}>
          <HomeStage className={`${s.layer} ${s.canvas}`} />
        </div>
        <Start />
        <Record />
        <Chats />
        <Servers />
        {/* The length of the scroll while everything above is pinned to the window. */}
        <div className={s.runway} aria-hidden="true" data-runway />
        <Rules />
        <Questions />
        <Get />
      </div>
    </div>
  );
}
