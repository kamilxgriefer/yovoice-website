import Link from "next/link";
import { ArrowDown } from "lucide-react";

import { AppShot } from "@/components/marketing/app-shot";
import { currentRelease } from "@/content/current-release";
import { productUpdates } from "@/content/product-updates";
import styles from "./latest-release-spotlight.module.css";

/**
 * The version people have now, at the top of /updates: its number as large as
 * a headline, what changed in three sentences, and two real screens of it.
 * The number, the channel and the date come from the release record and the
 * ledger entry it points at, so the opening can never run ahead of either. The
 * web app carries its own number, so that number comes from the record too.
 */
export function LatestReleaseSpotlight() {
  const update = productUpdates.find(
    (item) => item.slug === `mobile-build-${currentRelease.buildNumber}-internal-testing`,
  );

  if (!update?.release) return null;

  const [number] = currentRelease.version.split(" ");

  return (
    <section aria-labelledby="latest-release-heading" className={`frame ${styles.spotlight}`}>
      <div className={styles.copy}>
        <h2 id="latest-release-heading" className={styles.number}>
          <span className="sr-only">Version </span>
          {number}
          <small>
            <span className="sr-only">Build </span>
            {update.release.buildNumber}
          </small>
        </h2>
        <p className={styles.meta}>
          <time dateTime={update.updatedOn}>{formatDate(update.updatedOn)}</time>
        </p>
        <ul className={styles.changes}>
          <li>A new logo, and more of the app in its own colours.</li>
          <li>On a phone, Home shows your people first and your recent chats below them.</li>
          <li>Before a recording begins, one tap on the bar opens Home, Chats, Servers or Profile.</li>
        </ul>
        <p className={styles.where}>
          On phones it is in internal testing, not a public App Store or Google Play release.
          The web app you open today has the same look; its number is still {currentRelease.webAppVersion}.
        </p>
        <Link
          href={`/updates#mobile-build-${currentRelease.buildNumber}-internal-testing`}
          className="premium-button-secondary focus-ring mt-8 min-h-12"
        >
          Read the full note <ArrowDown className="size-4" aria-hidden="true" />
        </Link>
      </div>

      <figure className={styles.screens}>
        <AppShot
          name="quiet-phone"
          alt="Home on a phone: the new logo at the top, a Record button, then a row of sample people Ada, Kate, Marcus and Mia, and recent conversations below them."
          sizes="(max-width: 63.99rem) 58vw, 330px"
          preload
          className={styles.phone}
        />
        <AppShot
          name="mic-phone"
          alt="Record on a phone before the first word: a large microphone in the middle, and the bar with Home, Chats, Record, Servers and Profile below it."
          sizes="(max-width: 63.99rem) 40vw, 220px"
          className={styles.second}
        />
        <figcaption>Sample people</figcaption>
      </figure>
    </section>
  );
}

function formatDate(isoDate: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${isoDate}T00:00:00Z`));
}
