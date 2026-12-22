"use client";

import { useRef, useState, type KeyboardEvent } from "react";

import { AppShot, type AppShotKind } from "@/components/marketing/app-shot";
import styles from "./tester-build-experience.module.css";

/**
 * A closer look on /updates at three places in the web app, as they are on a
 * computer. The pictures are drawn by the app's own widgets with sample people
 * (how: see tools/capture-app-screens.md). The web app reads 3.9.5 (51) while
 * the phones have a later number (src/content/current-release.ts), so the
 * caption says that these are screens of the web app, and of which version.
 * The version in the caption is written out on purpose: it belongs to the
 * pictures, not to whatever version is current when somebody reads the page.
 */
const surfaces: readonly {
  id: string;
  label: string;
  text: string;
  kind: AppShotKind;
  image: string;
  alt: string;
}[] = [
  {
    id: "home",
    label: "Home",
    text: "One headline counts your new messages. One button opens the latest.",
    kind: "window",
    image: "window-start",
    alt: "Home in YO Voice 3.9.5 on a computer: a narrow bar with Home selected, the list of conversations, a headline that says 3 new messages, and a wide button that says Listen, Mia.",
  },
  {
    id: "chats",
    label: "Chats",
    text: "Your conversations stay in view next to the one you are reading.",
    kind: "window",
    image: "window-chat",
    alt: "Chats in YO Voice 3.9.5 on a computer: a narrow bar with Chats selected, five conversations with unread counts, and an open chat with Mia with voice messages from both sides.",
  },
  {
    id: "servers",
    label: "Servers",
    text: "Channels on the left, the live conversation in the middle, its chat on the right.",
    kind: "server",
    image: "window-server-friends",
    alt: "A Friends Server in YO Voice 3.9.5 on a computer: its text and voice channels, a Lounge that is live with four sample people, and the Lounge chat beside it.",
  },
];

// The tabs scroll sideways on narrow screens. A focused tab is brought fully
// into its strip, whose scroll-padding keeps the keyboard focus ring (outline
// plus offset) inside the visible area instead of clipping it.
function revealTab(tab: HTMLButtonElement) {
  tab.scrollIntoView({ block: "nearest", inline: "nearest" });
}

export function TesterBuildExperience() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home"
      ? 0
      : event.key === "End"
        ? surfaces.length - 1
        : (index + (event.key === "ArrowRight" ? 1 : -1) + surfaces.length) % surfaces.length;
    setSelectedIndex(next);
    buttons.current[next]?.focus();
  }

  return (
    <section className={`frame ${styles.section}`} aria-labelledby="tester-build-experience-heading">
      <div className={styles.heading}>
        <h2 id="tester-build-experience-heading" className="display-section">On a computer, it is one window.</h2>
        <div className={styles.tabs} role="tablist" aria-label="Places in the app">
          {surfaces.map((surface, index) => (
            <button
              key={surface.id}
              type="button"
              id={`surface-tab-${surface.id}`}
              role="tab"
              aria-controls={`surface-panel-${surface.id}`}
              aria-selected={index === selectedIndex}
              tabIndex={index === selectedIndex ? 0 : -1}
              ref={(element) => { buttons.current[index] = element; }}
              onClick={() => setSelectedIndex(index)}
              onFocus={(event) => revealTab(event.currentTarget)}
              onKeyDown={(event) => moveFocus(event, index)}
            >
              {surface.label}
            </button>
          ))}
        </div>
      </div>

      {surfaces.map((surface, index) => (
        <div
          key={surface.id}
          id={`surface-panel-${surface.id}`}
          role="tabpanel"
          aria-labelledby={`surface-tab-${surface.id}`}
          tabIndex={0}
          hidden={index !== selectedIndex}
          className={styles.panel}
        >
          <p className="lead">{surface.text}</p>
          <div className={styles.visual}>
            <AppShot kind={surface.kind} name={surface.image} alt={surface.alt} sizes="(max-width: 63.99rem) 46rem, 1240px" />
          </div>
        </div>
      ))}

      <p className={styles.caption}>Screens of the web app, version 3.9.5 (51), in English, with sample people.</p>
    </section>
  );
}
