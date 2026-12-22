import type { ReactNode } from "react";

import { PageRibbon, type RibbonBend } from "@/components/brand/page-ribbon";

/**
 * The top of every page but the homepage: the page's single H1 in the
 * headline voice, one lead, and the ribbon entering from the right. The text
 * starts on the site's frame, the same edge as the header's lockup and the
 * content below. No small label over the title: the title is the label.
 */
export function PageHero({
  title,
  description,
  children,
  bend = "sweep",
}: {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** How this page's ribbon turns. */
  bend?: RibbonBend;
}) {
  return (
    <section className="page-hero">
      <PageRibbon bend={bend} />
      <div className="frame page-hero__text">
        <h1 className="display-page">{title}</h1>
        {description ? <p className="lead">{description}</p> : null}
        {children}
      </div>
    </section>
  );
}
