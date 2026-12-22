"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import {
  AudioLines,
  BriefcaseBusiness,
  CalendarDays,
  Folder,
  Hash,
  Heart,
  Images,
  ListChecks,
  LockKeyhole,
  Megaphone,
  Mic,
  PencilLine,
  Radio,
  Sparkles,
  Users,
} from "lucide-react";

import {
  nextTemplateIndex,
  serverChannelKinds,
  serverTemplates,
  type ServerTemplateId,
} from "@/content/server-templates";
import styles from "./servers-landing.module.css";

const icons = {
  friends: Users,
  community: Sparkles,
  podcast: Mic,
  family: Heart,
  company: BriefcaseBusiness,
};

const channelIcons = {
  text: Hash,
  voice: AudioLines,
  stage: Radio,
  plan: CalendarDays,
  notice: Megaphone,
  album: Images,
  list: ListChecks,
  board: PencilLine,
  files: Folder,
  restricted: LockKeyhole,
};

/** What the two captures of each type show (public/screenshots/build-51). */
const captures: Record<ServerTemplateId, { window: string; phone: string }> = {
  friends: {
    window: "YO Voice in a browser window on a computer: the Server Crew with its channels on the left, and the live Lounge with four sample people, Mia speaking.",
    phone: "The same Lounge on a phone, live since 9:12, with the button Join the conversation and the card for the next event.",
  },
  community: {
    window: "YO Voice in a browser window on a computer: the Server Book club on its live Stage, with Watch, Follow and Share under it and the next event below.",
    phone: "The live Stage of Book club on a phone, with the live chat under it and the button Watch.",
  },
  podcast: {
    window: "YO Voice in a browser window on a computer: the Server Late radio in its live Studio, with the next episode and the show's program below.",
    phone: "The live Studio of Late radio on a phone, with the button Listen and the card for the next episode.",
  },
  family: {
    window: "YO Voice in a browser window on a computer: an invite-only Family Server with its Lounge open and Calendar, Memories and Shopping list in the channel list.",
    phone: "The Family Lounge on a phone, live since 9:12, with the button Join the conversation.",
  },
  company: {
    window: "YO Voice in a browser window on a computer: the Server North studio in a live meeting, with tabs for the presentation and the whiteboard.",
    phone: "The live meeting of North studio on a phone, with the button Join the meeting and the team whiteboard.",
  },
};

// On narrow screens the tabs scroll horizontally. A focused tab is brought
// fully into its strip, whose scroll-padding keeps the keyboard focus ring
// (outline plus offset) inside the visible area instead of clipping it.
function revealTab(tab: HTMLButtonElement) {
  tab.scrollIntoView({ block: "nearest", inline: "nearest" });
}

/**
 * The five types as five rooms. Each tab is the door of its room: the chosen
 * one takes the room's colour and joins the stage below, and the colour
 * spreads from that door while the screens slide in from its side. Without a
 * script every room is open, one under the other (`scripting: none` in the
 * stylesheet); with reduced motion the rooms change at once.
 */
export function ServerExplorer() {
  const [{ selectedIndex, previousIndex, moved }, setRooms] = useState({ selectedIndex: 0, previousIndex: 0, moved: false });
  const [near, setNear] = useState(false);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const stage = useRef<HTMLDivElement>(null);

  // A capture in a closed room is not loaded. Once the visitor is near the
  // rooms, load the others too, so a door never opens on an empty stage.
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setNear(true);
      observer.disconnect();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function open(index: number) {
    setRooms((rooms) => (rooms.selectedIndex === index ? rooms : { selectedIndex: index, previousIndex: rooms.selectedIndex, moved: true }));
  }

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = nextTemplateIndex(index, event.key);
    open(next);
    buttons.current[next]?.focus();
  }

  return (
    <section className={styles.rooms} id="server-types" aria-labelledby="server-types-heading">
      <div className={`frame ${styles.roomsOpener}`}>
        <h2 id="server-types-heading" className="display-section">Five kinds of room. Pick yours.</h2>
        <p className="lead">Each type opens with its channels already in place. Rename them, or add your own.</p>
      </div>

      <div className={styles.doorsFrame}>
        <div className={styles.doors} role="tablist" aria-label="Server types">
          {serverTemplates.map((template, index) => {
            const Icon = icons[template.id];
            return (
              <button
                key={template.id}
                type="button"
                role="tab"
                id={`type-${template.id}`}
                aria-controls={`preview-${template.id}`}
                aria-selected={selectedIndex === index}
                tabIndex={selectedIndex === index ? 0 : -1}
                ref={(element) => {
                  buttons.current[index] = element;
                }}
                onClick={() => open(index)}
                onFocus={(event) => revealTab(event.currentTarget)}
                onKeyDown={(event) => moveFocus(event, index)}
                className={styles.door}
                data-room={template.id}
              >
                <Icon className={styles.doorIcon} strokeWidth={2.2} aria-hidden="true" />
                <strong>{template.name}</strong>
                <small>{template.short}</small>
              </button>
            );
          })}
        </div>
      </div>

      <div
        ref={stage}
        className={styles.stage}
        data-room={serverTemplates[previousIndex].id}
        data-moved={moved ? (selectedIndex > previousIndex ? "forward" : "back") : undefined}
      >
        {serverTemplates.map((template, index) => (
          <div
            key={template.id}
            id={`preview-${template.id}`}
            role="tabpanel"
            aria-labelledby={`type-${template.id}`}
            hidden={index !== selectedIndex}
            tabIndex={0}
            className={styles.room}
            data-room={template.id}
            data-door={index}
          >
            <div className={`frame ${styles.roomGrid}`}>
              <div className={styles.roomTitle}>
                <h3 className="display-page">{template.headline}</h3>
                <p className={styles.roomLead}>{template.description}</p>
              </div>

              <div className={styles.screens}>
                <div className={styles.window}>
                  <Image
                    src={`/screenshots/build-51/window-server-${template.id}.webp`}
                    alt={captures[template.id].window}
                    width={2880}
                    height={1800}
                    sizes="(min-width: 64rem) 68rem, 150vw"
                    loading={near ? "eager" : "lazy"}
                  />
                </div>
                <div className={styles.phone}>
                  <Image
                    src={`/screenshots/build-51/server-${template.id}-phone.webp`}
                    alt={captures[template.id].phone}
                    width={1170}
                    height={2532}
                    sizes="(min-width: 64rem) 19rem, 58vw"
                    loading={near ? "eager" : "lazy"}
                  />
                </div>
              </div>

              <div className={styles.roomFacts}>
                <h4>What you can do there today</h4>
                <ul role="list" className={styles.today}>
                  {template.tools.map((tool) => <li key={tool}>{tool}</li>)}
                </ul>
                {template.limit ? <p className={styles.limit}>{template.limit}</p> : null}
                <h4>Channels it starts with</h4>
                <ul role="list" className={styles.channels}>
                  {template.channels.map((channel) => {
                    const ChannelIcon = channelIcons[serverChannelKinds[channel]];
                    return (
                      <li key={channel}>
                        <ChannelIcon size={17} strokeWidth={2.4} aria-hidden="true" />
                        {channel}
                      </li>
                    );
                  })}
                </ul>
                <p className={styles.privacy}>{template.privacy}.</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
