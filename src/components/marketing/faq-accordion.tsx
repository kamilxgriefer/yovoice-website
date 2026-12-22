import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { OpenLinkedAnswer } from "@/components/marketing/open-linked-answer";
import { SectionNav } from "@/components/marketing/section-nav";

import s from "./faq-accordion.module.css";

export type FaqItem = {
  /** The answer's address on the page: /faq#id opens it. */
  id: string;
  question: string;
  answer: string;
  links?: { href: string; label: string }[];
};
export type FaqGroup = { id: string; title: string; items: FaqItem[] };

/**
 * Questions and answers as native <details>, set like a conversation: the
 * question in the headline voice, the answer as the message that comes back.
 * Everything is in the HTML and opens without a script. The id sits on the
 * answer, inside its <details>, because that is what makes a browser open
 * the question for a link such as /faq#delete-account.
 */
export function FaqAccordion({ groups }: { groups: FaqGroup[] }) {
  return (
    <div className={`frame ${s.layout}`}>
      <OpenLinkedAnswer />
      <div className={s.aside}>
        <SectionNav label="Topics" items={groups.map(({ id, title }) => ({ id, title }))} />
      </div>

      <div className={s.groups}>
        {groups.map((group) => (
          <section key={group.id} id={group.id} aria-labelledby={`${group.id}-heading`} className={s.group}>
            <h2 id={`${group.id}-heading`} className="display-section">{group.title}</h2>
            <div className={s.items}>
              {group.items.map((item) => (
                <details key={item.id} className={s.item}>
                  <summary className={`${s.question} focus-ring`}>
                    <h3 className="display-card">{item.question}</h3>
                    <span className={s.mark} aria-hidden="true" />
                  </summary>
                  <div id={item.id} className={s.answer}>
                    <div className={s.bubble}>
                      <p>{withAddresses(item.answer)}</p>
                      {item.links ? (
                        <ul className={s.links}>
                          {item.links.map(({ href, label }) => (
                            <li key={href}>
                              <Link href={href} className={`link-accent focus-ring ${s.link}`}>
                                {label}
                                <ArrowRight className="arrow-nudge size-4 shrink-0" aria-hidden="true" />
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </div>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

/** The e-mail addresses an answer names become links; its words stay as written. */
function withAddresses(answer: string): ReactNode[] {
  return answer.split(/([a-z]+@yovoice\.app)/g).map((part, index) =>
    index % 2 === 1 ? (
      <a key={index} href={`mailto:${part}`} className={`link-accent focus-ring ${s.address}`}>{part}</a>
    ) : (
      part
    ),
  );
}
