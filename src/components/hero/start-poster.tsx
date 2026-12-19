import { MessageCircle, Plus } from "lucide-react";

/**
 * The homepage's poster: the app's Start screen ("Scena C1·YO", app ADR-270)
 * drawn at poster size, sketch B "Start na plakacie", which the owner chose
 * on 2026-12-19 over the quiet phone of sketch A.
 *
 * It is a labelled illustration of sample content, not an account. The people
 * are relationships everyone has (Mom, Flatmate, Team), never invented
 * personal names, and the caption says it is sample content. It shows only
 * what Start already does in the app's main branch: who left a voice message,
 * the Open button for the newest one, a Server that is live and the Server
 * tiles with "+ New server". The play-all queue (ADR-268 stage 2) is not
 * drawn.
 *
 * Two pictures share one caption: the people (beside the headline on wide
 * screens) and the Servers (under the actions). Each is one image with a
 * sentence label for assistive technology.
 */

const PEOPLE = [
  { initial: "M", name: "Mom", state: "2 new" },
  { initial: "F", name: "Flatmate", state: "Voice message" },
  { initial: "T", name: "Team", state: "Voice message" },
] as const;

export function StartPosterPeople() {
  return (
    <div
      className="poster-people"
      role="img"
      aria-label="Illustration of the YO Voice Start screen with sample content: the headline 3 new voices, tiles for Mom, Flatmate and Team who left voice messages, and an Open button for Mom's."
    >
      <div aria-hidden="true">
        <p className="scene-kicker">Saturday · 20:41</p>
        <p className="poster-title">
          3 new
          <span className="scene-gradient text-gradient-descender-safe block">voices.</span>
        </p>
        <ul className="poster-tiles">
          {PEOPLE.map((person) => (
            <li key={person.name} className="poster-tile">
              <span className="poster-avatar">{person.initial}</span>
              <span className="poster-tile-name">{person.name}</span>
              <span className="poster-tile-state">{person.state}</span>
            </li>
          ))}
          <li className="poster-tile poster-tile-quiet">
            <span className="poster-avatar">
              <Plus className="size-[.9em]" strokeWidth={2.6} />
            </span>
            <span className="poster-tile-name">Add</span>
            <span className="poster-tile-state">Invite</span>
          </li>
        </ul>
        <span className="poster-open">
          <MessageCircle className="size-[1.1em]" strokeWidth={2.4} />
          Open · Mom
        </span>
      </div>
    </div>
  );
}

export function StartPosterServers() {
  return (
    <figure className="poster-servers-figure">
      <div
        className="poster-servers"
        role="img"
        aria-label="Illustration of Servers on Start with sample content: a live card for the Weekend crew's voice channel with a Join button, and tiles for Weekend crew, Book club and New server with five templates."
      >
        <div aria-hidden="true">
          <div className="poster-live">
            <span className="poster-live-dot" />
            <span className="min-w-0">
              <span className="poster-live-title">Weekend crew</span>
              <span className="poster-live-line">Live · since 20:14 · Voice channel</span>
            </span>
            <span className="poster-live-join">Join</span>
          </div>
          <ul className="poster-server-tiles">
            <li>
              <b>Weekend crew</b>
              <span>For friends</span>
            </li>
            <li>
              <b>Book club</b>
              <span>For a hobby</span>
            </li>
            <li className="poster-server-new">
              <b>
                <Plus className="size-[.9em]" strokeWidth={2.8} />
                New server
              </b>
              <span>5 templates</span>
            </li>
          </ul>
        </div>
      </div>
      <figcaption className="poster-caption">
        Sample content: Start as it could look a week after you join, with the people and a Server you invite yourself.
      </figcaption>
    </figure>
  );
}
