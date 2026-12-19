import Image from "next/image";

/**
 * Real screens, right under the orb (owner's choice 2026-12-19): three
 * English captures of build 45 (3.8.1) from the app's own preview harness,
 * dark theme, sample people. They replace the HTML-drawn poster, dock and
 * Chats list of sketch B. How they were made: `tools/capture-build45-en.md`.
 */
const SCREENS = [
  {
    src: "/screenshots/build-45/chats-phone-en.webp",
    title: "Chats",
    line: "One thread per person, voice and text.",
    alt: "The Chats screen of YO Voice with sample people: recent conversations, several of them voice messages.",
  },
  {
    src: "/screenshots/build-45/start-phone-en.webp",
    title: "Start",
    line: "Who left you a voice message, who's live, and your Servers.",
    alt: "The Start screen of YO Voice with sample people: new voice messages, an Open button, a live Server and recent conversations.",
  },
  {
    src: "/screenshots/build-45/servers-phone-en.webp",
    title: "Servers",
    line: "Channels for the group you invite, sometimes live.",
    alt: "The Servers screen of YO Voice with sample Servers: a live voice studio, a private group and New server.",
  },
] as const;

export function RealScreens() {
  return (
    <section id="inside" className="real-screens" aria-labelledby="inside-heading">
      <div className="frame">
        <h2 id="inside-heading" className="sr-only">
          Inside YO Voice
        </h2>
        <ul className="real-row">
          {SCREENS.map((screen, index) => (
            <li key={screen.title} className="real-item" data-center={index === 1 || undefined}>
              <figure className="real-figure">
                <div className="real-phone">
                  <Image
                    src={screen.src}
                    alt={screen.alt}
                    width={780}
                    height={1688}
                    sizes="(min-width: 64rem) 21rem, (min-width: 48rem) 30vw, 80vw"
                    priority={index === 1}
                    className="real-shot"
                  />
                </div>
                <figcaption className="real-caption">
                  <span className="real-title">{screen.title}</span>
                  <span className="real-line">{screen.line}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
        <p className="real-note">Real screens from YO Voice · sample people</p>
      </div>
    </section>
  );
}
