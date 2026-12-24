/**
 * Present-tense release boundary for website copy.
 *
 * Source of truth is the YO Voice app repository as committed (docs/Roadmap.md
 * and docs/Sessions) together with the release evidence read back from the
 * stores and from Hosting. A build may be called available only when those
 * records carry its store read-back. Keep this separate from the historical
 * update ledger, whose entries record what was true at the time.
 *
 * YO Voice 3.9.7 (53) reached the web and TestFlight on 2026-12-23. Records,
 * in the app repository's docs/DEPLOYMENT.md, "Build 53 (3.9.7+53)":
 * - Source: f9ed5208 ("chore(release): 3.9.7+53 ..."), tag store-build-53. The
 *   web app and both phone files were built from it.
 * - Web: app.yovoice.app reads 3.9.7 (53) (version.json, read back again on
 *   2026-12-24), so `version` and `webAppVersion` are the same again.
 * - TestFlight: build 53 VALID and open to the internal group. The external
 *   group was WAITING_FOR_REVIEW at the last read-back, so the site says
 *   "TestFlight" and never "both TestFlight groups" for this build.
 * - Google Play: the file is built and signed, but the owner uploads it by hand
 *   and no read-back says that it is in Play. Until then Android testers have
 *   `androidTesterVersion`. When the read-back is there, set that field to
 *   `version`, set `mobileChannelsConfirmed` to true, and say it in the ledger
 *   entry and in the spotlight on /updates.
 * - Not announced: deleting your account in the app. The website says that
 *   through SELF_SERVICE_DELETION_LIVE (account-deletion.ts) and nowhere else.
 *
 * Nothing later is announced here: no next build, no version and no date
 * until the app records carry its store read-backs.
 */
export const currentRelease = {
  version: "3.9.7 (53)",
  buildNumber: 53,
  webAppVersion: "3.9.7 (53)",
  androidTesterVersion: "3.9.6 (52)",
  sourceRevision: "f9ed520844d4ade70644a3c1f36e2d08418ce4e9",
  stage: "Internal testing",
  mobileChannelsConfirmed: false,
  publicStoreRelease: false,
  serversInterfaceIncluded: true,
  serversBackendActive: true,
  podcastRecordingActive: false,
} as const;

export const currentReleaseAvailability =
  "Available to our existing testers through Google Play Internal Testing and TestFlight. Everyone can use the web app at app.yovoice.app.";
