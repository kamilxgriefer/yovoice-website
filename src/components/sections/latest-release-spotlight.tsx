import Image from "next/image";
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
 * ledger entry it points at, so the opening can never run ahead of either.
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
          <li>Your people gather around the microphone while you record.</li>
          <li>You can edit a recording before you send it.</li>
          <li>New colours, backdrops behind your chats and quick settings.</li>
        </ul>
        <p className={styles.where}>
          It is the web app you open today. On phones it is in internal testing,
          not a public App Store or Google Play release.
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
          name="record-phone"
          alt="Recording on a phone: sample people Mia, Marcus, Ada, Simon and Kate stand in an arc around the microphone, above a strip with the recorded voice."
          sizes="(max-width: 63.99rem) 66vw, 380px"
          preload
          className={styles.phone}
        />
        <Image
          src="/screenshots/build-51/quick-settings.webp"
          alt="The quick settings card: do not disturb, sounds, dark, backdrop, your status, voice message volume and microphone mode."
          width={1110}
          height={1314}
          sizes="(max-width: 63.99rem) 50vw, 330px"
          className={styles.card}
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
