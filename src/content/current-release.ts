/**
 * Present-tense release boundary for website copy.
 *
 * Source of truth is the YO Voice app repository as committed (docs/Roadmap.md
 * and docs/Sessions) together with the release evidence read back from the
 * stores and from Hosting. A build may be called available only when those
 * records carry its store read-back. Keep this separate from the historical
 * update ledger, whose entries record what was true at the time.
 *
 * YO Voice 3.9.6 (52), the new logo and the next Kinetyka round, reached
 * testers on 2026-12-22. Records, all in the app repository's
 * docs/DEPLOYMENT.md, "Build 52 (3.9.6+52)" and "New logo, the first Kinetyka
 * round ...":
 * - Source: 8f1a1878 ("chore(release): 3.9.6+52 ..."), the commit both store
 *   builds were made from.
 * - Google Play: internal testing published "52 (3.9.6)" on 22 December 2026.
 *   Nothing was promoted to closed, open or production.
 * - TestFlight: build 52 VALID and IN_BETA_TESTING in the internal group. The
 *   external group was WAITING_FOR_BETA_REVIEW at the last read-back, so the
 *   site says "TestFlight" and never "both TestFlight groups" for this build,
 *   and never that every tester has it.
 * - Web: app.yovoice.app was deployed on 22 December 2026 from ed1fbb33, which
 *   has the same logo and look, but its version still reads 3.9.5 (51). So
 *   `version` is the phones' and `webAppVersion` is the web app's: no page may
 *   say that the web app is `version`.
 * - Not announced: "My story" from the microphone (in the build, never tried
 *   against the real backend) and photo or video stories (not in the build).
 *
 * Nothing later is announced here: no next build, no version and no date
 * until the app records carry its store read-backs.
 */
export const currentRelease = {
  version: "3.9.6 (52)",
  buildNumber: 52,
  webAppVersion: "3.9.5 (51)",
  sourceRevision: "8f1a18788072bd8d82d1956158feaee141283f14",
  stage: "Internal testing",
  mobileChannelsConfirmed: true,
  publicStoreRelease: false,
  serversInterfaceIncluded: true,
  serversBackendActive: true,
  podcastRecordingActive: false,
} as const;

export const currentReleaseAvailability =
  "Available to our existing testers through Google Play Internal Testing and TestFlight. Everyone can use the web app at app.yovoice.app.";
