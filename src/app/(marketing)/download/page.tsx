import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { AppShot } from "@/components/marketing/app-shot";
import { PageHero } from "@/components/marketing/page-hero";
import { APP_ENTRY_PATH } from "@/lib/auth/auth-redirect";
import { createPageMetadata } from "@/lib/seo/metadata";
import styles from "./download.module.css";

export const metadata = createPageMetadata({
  title: "Download",
  description:
    "YO Voice runs in your browser, on a phone or a computer, with nothing to install. The iPhone and Android apps are in testing.",
  path: "/download",
});

/**
 * There is nothing to download yet, so the page says so and hands over the
 * thing that works: the web app. The home-screen steps are true because the
 * app ships a web manifest with `display: standalone` and Apple's
 * `apple-mobile-web-app-capable` (yovoice web/site.webmanifest, index.html).
 * Phone apps and computers get one plain sentence each: no store badge, no
 * invitation to test, no dead card.
 */
export default function DownloadPage() {
  return (
    <>
      <PageHero
        bend="sweep"
        title="Nothing to download."
        description="YO Voice runs in your browser, on a phone or on a computer. Open it, sign in and say something to someone."
      >
        <Link href={APP_ENTRY_PATH} className={`premium-button focus-ring ${styles.open}`}>
          Open YO Voice <ArrowRight className="arrow-nudge size-5" aria-hidden="true" />
        </Link>
      </PageHero>

      <section className={styles.stage} aria-label="YO Voice in a browser">
        <div className={`frame ${styles.grid}`}>
          <figure className={styles.browser}>
            <div className={styles.bar} aria-hidden="true">
              <span>app.yovoice.app</span>
            </div>
            <Image
              src="/screenshots/build-51/window-chat.webp"
              alt="YO Voice open on a computer: a narrow bar on the left, the list of conversations beside it, and an open chat with sample person Mia, with voice messages going both ways."
              width={2560}
              height={1600}
              sizes="(max-width: 63.99rem) 46rem, 1240px"
              preload
              className={styles.window}
            />
          </figure>

          <figure className={styles.phone}>
            <AppShot
              name="start-phone"
              alt="Home in YO Voice on a phone: the headline says 6 new messages, sample people Mia, Ada and Simon are waiting, and one button opens the conversation with Mia."
              sizes="(max-width: 63.99rem) 58vw, 330px"
            />
            <figcaption className={styles.sample}>Sample people</figcaption>
          </figure>

          <div className={styles.keep}>
            <h2 className="display-section">Keep it on your home screen.</h2>
            <p className="lead">Add YO Voice there once. After that it opens full screen, like any other app.</p>
            <ol className={styles.steps}>
              <li>
                <h3 className="display-card">iPhone</h3>
                <p>Open app.yovoice.app in Safari, tap Share and choose Add to Home Screen.</p>
              </li>
              <li>
                <h3 className="display-card">Android</h3>
                <p>Open app.yovoice.app in Chrome, tap the menu and choose Add to Home screen.</p>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section className={`frame ${styles.rest}`} aria-labelledby="phone-apps-heading">
        <h2 id="phone-apps-heading" className="display-section">The phone apps are in testing.</h2>
        <div className={styles.restCopy}>
          <p className="lead">When the iPhone and Android apps are ready for everyone, you will find them here.</p>
          <p className="lead">On Windows and Mac, use YO Voice in your browser. Recording works in Chrome, Edge and Safari.</p>
        </div>
      </section>
    </>
  );
}
