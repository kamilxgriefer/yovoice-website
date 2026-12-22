/**
 * Present-tense release boundary for website copy.
 *
 * Source of truth is the YO Voice app repository as committed (docs/Roadmap.md
 * and docs/Sessions) together with the release evidence read back from the
 * stores and from Hosting. A build may be called available only when those
 * records carry its store read-back. Keep this separate from the historical
 * update ledger, whose entries record what was true at the time.
 *
 * YO Voice 3.9.5 (51), the Kinetyka look, reached testers on 2026-12-20 and
 * the web app on 2026-12-22. Records, all in the app repository's
 * docs/DEPLOYMENT.md, "Build 51 (3.9.5+51)" and "Release record, 2026-12-22":
 * - Source: 89ce6a47 ("chore(release): 3.9.5+51 ..."), the commit the store
 *   builds were made from. The web was deployed from a later main, 80f291fd,
 *   which adds the desktop window (ADR-287) and nothing to the phones.
 * - Google Play: internal testing published "51 (3.9.5)" on 20 December 2026.
 *   Nothing was promoted to closed, open or production.
 * - TestFlight: build 51 VALID and IN_BETA_TESTING in the internal group. The
 *   external group was WAITING_FOR_BETA_REVIEW at the last read-back, so the
 *   site says "TestFlight" and never "both TestFlight groups" for this build.
 * - Web: app.yovoice.app moved from 3.8.1+45 to 3.9.5+51 on 22 December 2026
 *   and was looked at in production in Chrome.
 *
 * Nothing later is announced here: no next build, no version and no date
 * until the app records carry its store read-backs.
 */
export const currentRelease = {
  version: "3.9.5 (51)",
  buildNumber: 51,
  sourceRevision: "89ce6a47503eb1b394cab25404a2a4b1531aeb72",
  stage: "Internal testing",
  mobileChannelsConfirmed: true,
  publicStoreRelease: false,
  serversInterfaceIncluded: true,
  serversBackendActive: true,
  podcastRecordingActive: false,
} as const;

export const currentReleaseAvailability =
  "Available to our existing testers through Google Play Internal Testing and TestFlight, and running as the web app at app.yovoice.app.";
