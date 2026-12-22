import type { CSSProperties, ReactNode } from "react";

import { SectionNav } from "@/components/marketing/section-nav";

import s from "./legal-document.module.css";

export type LegalSection = {
  id: string;
  title: string;
  body: ReactNode;
};

/** The app's own voice waveform (yo_waveform.dart), 30 bars. */
const WAVE = [
  0.3, 0.55, 0.4, 0.75, 0.5, 0.85, 0.45, 0.6, 0.35, 0.7, 0.5, 0.9, 0.4, 0.65, 0.3,
  0.55, 0.8, 0.45, 0.6, 0.35, 0.5, 0.7, 0.4, 0.85, 0.55, 0.3, 0.65, 0.5, 0.75, 0.4,
];

function Wave({ className }: { className?: string }) {
  return (
    <span className={`${s.wave} ${className ?? ""}`}>
      {WAVE.map((height, index) => (
        <span key={index} style={{ "--h": height } as CSSProperties} />
      ))}
    </span>
  );
}

/**
 * A long text, set to be read: on the site's left edge, 17 px, 68 characters
 * to a line, with its contents kept beside it. Above the contents runs a
 * voice message as long as the page: it fills with the colour of the voice
 * as you read, the way a message does in a chat (CSS scroll timeline; a
 * browser without one shows it unplayed).
 */
export function LegalDocument({
  updatedOn,
  intro,
  sections,
}: {
  updatedOn: string;
  intro: ReactNode;
  sections: LegalSection[];
}) {
  const contents = sections.map(({ id, title }) => ({ id, title }));

  return (
    <div className={`frame ${s.layout}`}>
      <aside className={s.aside}>
        <div className={s.sticky}>
          <div className={s.played} aria-hidden="true">
            <Wave />
            <Wave className={s.voice} />
          </div>
          <SectionNav label="Sections on this page" items={contents} />
        </div>
      </aside>

      <article className={s.document}>
        <p className={s.updated}>Last updated {updatedOn}</p>
        <div className="lead">{intro}</div>

        <details className={s.contents}>
          <summary className="focus-ring">On this page</summary>
          <ul>
            {contents.map(({ id, title }) => (
              <li key={id}>
                <a href={`#${id}`} className="focus-ring">{title}</a>
              </li>
            ))}
          </ul>
        </details>

        {sections.map((section) => (
          <section key={section.id} id={section.id} aria-labelledby={`${section.id}-heading`} className={s.section}>
            <h2 id={`${section.id}-heading`} className="display-card">{section.title}</h2>
            <div className={`prose-legal ${s.body}`}>{section.body}</div>
          </section>
        ))}
      </article>
    </div>
  );
}
