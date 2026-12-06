import { House, MessageCircle, Mic, Plus, User, Users } from "lucide-react";

/**
 * The phone beside the homepage headline: a labelled illustration of the
 * app's Start screen ("Scena C1·YO", app ADR-270), drawn in the app's own
 * palette.
 *
 * It shows the state every new account really sees, the quiet one: the
 * kicker, "Quiet.", "Record something for your friends" and the Record
 * button (the app's `home.scene.quietTitle` / `quietLine` copy), the
 * "+ New server" tile and the dock of version 1.0 (Start, Chats, Record,
 * Servers, Profile; app ADR-268). It invents nothing: no member names, no
 * unread counts, no durations, no live card and no audience. The recent
 * conversations are empty placeholder rows, not people. The play-all queue
 * of the design sketch is not in the app yet (ADR-268 stage 2), so it is not
 * drawn here either.
 *
 * Decorative to assistive technology except for its one sentence label; the
 * caption under it says it is an illustration.
 */
export function StartPhone() {
  return (
    <figure className="scene-phone-figure">
      <div className="scene-phone" role="img" aria-label="Illustration of the YO Voice Start screen with nothing new yet: the headline Quiet, a Record button and the bottom bar with Start, Chats, Record, Servers and Profile.">
        <div className="scene-phone-screen" aria-hidden="true">
          <div className="scene-phone-status">
            <span>9:41</span>
            <span className="scene-phone-status-dots">
              <i />
              <i />
              <b />
            </span>
          </div>

          <div className="scene-phone-body">
            <p className="scene-kicker scene-phone-kicker">Saturday · 20:41</p>
            <p className="scene-phone-title">
              <span className="scene-gradient">Quiet.</span>
            </p>
            <p className="scene-phone-line">Record something for your friends</p>

            <span className="scene-phone-cta">
              <Mic className="size-[1.1em]" strokeWidth={2.4} />
              Record
            </span>

            <div className="scene-phone-servers">
              <span className="scene-phone-server-new">
                <Plus className="size-[1em]" strokeWidth={2.6} />
                New server
              </span>
            </div>

            <p className="scene-phone-section">Recent conversations</p>
            <ul className="scene-phone-rows">
              {[0, 1].map((row) => (
                <li key={row}>
                  <i className="scene-phone-avatar" />
                  <span>
                    <i className="scene-phone-bar scene-phone-bar-name" />
                    <i className="scene-phone-bar" />
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="scene-phone-dock">
            <span className="scene-phone-dock-on">
              <House className="size-5" strokeWidth={2.2} />
            </span>
            <MessageCircle className="size-5" strokeWidth={2} />
            <Mic className="size-5" strokeWidth={2} />
            <Users className="size-5" strokeWidth={2} />
            <User className="size-5" strokeWidth={2} />
          </div>
        </div>
      </div>
      <figcaption className="scene-phone-caption">
        Illustration of the Start screen in version 1.0, before anything new arrives.
      </figcaption>
    </figure>
  );
}
