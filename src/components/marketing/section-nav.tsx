"use client";

import { useEffect, useState } from "react";

import s from "./section-nav.module.css";

export type SectionLink = { id: string; title: string };

/**
 * The list of sections beside a long page (FAQ, legal texts). Plain in-page
 * links, so it works before and without the script; the script only marks
 * the section being read. That is the one crossing a line a quarter of the
 * way down the window; between two sections the last one stays marked,
 * and above the first one the first.
 */
export function SectionNav({ label, items }: { label: string; items: SectionLink[] }) {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const sections = items
      .map(({ id }) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const reading = entries.find((entry) => entry.isIntersecting);
        setCurrent((last) => reading?.target.id ?? last ?? items[0]?.id ?? null);
      },
      { rootMargin: "-25% 0px -74% 0px" },
    );
    for (const section of sections) observer.observe(section);
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-label={label}>
      <ul className={s.list}>
        {items.map(({ id, title }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={current === id ? "location" : undefined} className={`${s.link} focus-ring`}>
              {title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
