import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";

import { OpenLinkedAnswer } from "@/components/marketing/open-linked-answer";
import { PageHero } from "@/components/marketing/page-hero";
import { LatestReleaseSpotlight } from "@/components/sections/latest-release-spotlight";
import { TesterBuildExperience } from "@/components/sections/tester-build-experience";
import { currentRelease } from "@/content/current-release";
import {
  productUpdates,
  type ProductUpdate,
  type ProductUpdateStatus,
} from "@/content/product-updates";
import { createPageMetadata } from "@/lib/seo/metadata";
import styles from "./updates.module.css";

export const metadata = createPageMetadata({
  title: "Updates",
  description:
    "What is new in YO Voice: the current version, and everything that changed before it, with dates.",
  path: "/updates",
  socialTitle: "YO Voice Updates",
});

const statusPresentation: Record<ProductUpdateStatus, { label: string; description: string }> = {
  live: { label: "Live", description: "Checked and working for everyone" },
  testing: { label: "In testing", description: "You can use it where the note says; we are still checking it" },
  ready: { label: "Ready", description: "Built and tested, not switched on yet" },
  verification: { label: "Being checked", description: "Not available yet" },
  superseded: { label: "Superseded", description: "Replaced by something newer; kept for history" },
};

const currentReleaseSlug = `mobile-build-${currentRelease.buildNumber}-internal-testing`;

/** The ledger is newest first, so its months are too. */
const months = productUpdates.reduce<{ key: string; updates: ProductUpdate[] }[]>((list, update) => {
  const key = update.updatedOn.slice(0, 7);
  const last = list.at(-1);
  if (last?.key === key) last.updates.push(update);
  else list.push({ key, updates: [update] });
  return list;
}, []);
const [latestMonth, ...earlierMonths] = months;

export default function UpdatesPage() {
  return (
    <>
      <PageHero
        bend="phrase"
        title="What's new in YO Voice"
        description="The version people have now, and everything that led to it."
      />

      <LatestReleaseSpotlight />
      <TesterBuildExperience />

      <section className={`frame ${styles.history}`} aria-labelledby="updates-heading">
        {/* A link to an entry inside a folded month opens that month. */}
        <OpenLinkedAnswer />
        <h2 className="display-section" id="updates-heading">Everything so far</h2>
        <p className={`lead ${styles.boundary}`}>
          Servers are open to every signed-in account. Podcast recording remains disabled.
        </p>

        <div className={styles.month}>
          <h3 className={`display-card ${styles.monthName}`}>
            <time dateTime={latestMonth.key}>{formatMonth(latestMonth.key)}</time>
          </h3>
          <ol className={styles.entries}>
            {latestMonth.updates.map((update) => (
              <UpdateEntry key={update.slug} update={update} current={update.slug === currentReleaseSlug} />
            ))}
          </ol>
        </div>

        {earlierMonths.map(({ key, updates }) => (
          <details key={key} className={styles.folded}>
            <summary className="focus-ring">
              <span className={`display-section ${styles.foldedName}`}>{formatMonth(key)}</span>
              {/* One bar for each update, as long as what it had to say. */}
              <span className={styles.voice} style={{ "--of": updates.length } as CSSProperties} aria-hidden="true">
                {updates.map((update, index) => (
                  <i key={update.slug} style={{ blockSize: `${barLength(update)}%`, "--n": index } as CSSProperties} />
                ))}
              </span>
              <span className={styles.count}>{updates.length} updates</span>
              <ChevronDown className={styles.chevron} aria-hidden="true" />
            </summary>
            <ol className={styles.entries}>
              {updates.map((update) => <UpdateEntry key={update.slug} update={update} />)}
            </ol>
          </details>
        ))}

        <div className={styles.end}>
          <Link
            href="/roadmap"
            className="roadmap-cta focus-ring inline-flex min-h-13 items-center gap-2 rounded-full px-7 text-[1.0625rem] font-semibold"
          >
            View roadmap
            <ArrowRight className="arrow-nudge size-4" aria-hidden="true" />
          </Link>
          <dl className={styles.legend} aria-label="What the labels mean">
            {(Object.keys(statusPresentation) as ProductUpdateStatus[]).map((status) => (
              <div key={status}>
                <dt><span data-status={status} className={`release-status ${styles.status}`}>{statusPresentation[status].label}</span></dt>
                <dd>{statusPresentation[status].description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}

function UpdateEntry({ update, current = false }: { update: ProductUpdate; current?: boolean }) {
  return (
    <li id={update.slug} className={styles.entry} data-current={current || undefined}>
      <article aria-labelledby={update.slug + "-title"}>
        <div className={styles.facts}>
          <time dateTime={update.updatedOn}>{formatDay(update.updatedOn)}</time>
          <span data-status={update.status} className={`release-status ${styles.status}`}>
            {statusPresentation[update.status].label}
          </span>
          {update.release ? (
            <span className={styles.build}>
              <span className="sr-only">Build </span>
              {update.release.buildNumber}
            </span>
          ) : null}
        </div>
        <div className={styles.note}>
          <h4 id={update.slug + "-title"} className="display-card">{update.title}</h4>
          <p>{update.summary}</p>
          <ul>
            {update.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
          </ul>
        </div>
      </article>
    </li>
  );
}

const lengths = productUpdates.map(textLength);
const shortest = Math.min(...lengths);
const longest = Math.max(...lengths);

/** The shortest note is 16 % of the height, the longest all of it. */
function barLength(update: ProductUpdate) {
  return Math.round(16 + (84 * (textLength(update) - shortest)) / (longest - shortest));
}

function textLength(update: ProductUpdate) {
  return [update.summary, ...update.highlights].join("").length;
}

function formatDay(isoDate: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${isoDate}T00:00:00Z`));
}

function formatMonth(key: string) {
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${key}-01T00:00:00Z`));
}
