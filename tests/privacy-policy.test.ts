import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  DELETION_LIMITS,
  DELETION_REMOVES,
  SELF_SERVICE_DELETION_LIVE,
  accountDeletionRetains,
  accountDeletionRoutes,
  accountDeletionSummary,
  accountDeletionTiming,
} from "../src/content/account-deletion.ts";

/**
 * The privacy policy is the document Google Play cross-checks the Data safety
 * declaration against, so every sentence in it has to match what the app code
 * actually does. This test pins the claims that were wrong before — retired
 * Rooms and Clubs as the product, live Stripe/PayPal billing, an avatar from
 * Apple, a consent record that is "deleted" on withdrawal, Android-only device
 * attestation — and the disclosures the page had been missing.
 *
 * Grounding for each claim is recorded with file-and-line citations in
 * yovoice-evidence/2026-09-18/privacy-policy/fact-sheet.md.
 */

function prose(relativePath: string): string {
  return readFileSync(new URL(relativePath, import.meta.url), "utf8")
    .replace(/\{"\s*"\}/g, " ")
    .replace(/<\/?[A-Za-z][^>]*>/g, " ")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
}

const privacy = prose("../src/app/(marketing)/privacy/page.tsx");
const terms = prose("../src/app/(marketing)/terms/page.tsx");
const faq = prose("../src/app/(marketing)/faq/page.tsx");

test("the policy describes Servers, and never Rooms or Clubs as a current product", () => {
  assert.match(privacy, /voice-first social product built around Servers/);
  assert.match(privacy, /Those are retired surfaces/);
  // The single permitted mention is the sentence that retires them.
  assert.equal((privacy.match(/\bClubs?\b/g) ?? []).length, 1);
  assert.equal((privacy.match(/\bRooms?\b/g) ?? []).length, 1);
  assert.doesNotMatch(terms, /\bvoice room\b|\bclub owners?\b|\bclub content\b/i);
});

test("no payment provider is presented as live, because no checkout is deployed", () => {
  assert.doesNotMatch(privacy, /Stripe|PayPal|BLIK/i);
  assert.match(privacy, /Premium is not available for purchase yet/);
  assert.match(privacy, /no payment data at all/);
});

test("the data the app really collects is disclosed", () => {
  assert.match(privacy, /Firebase Crashlytics/);
  assert.doesNotMatch(privacy, /no in-app switch to turn crash reporting off/);
  // PP-6: the switch, where it lives, its default, and the data the in-app
  // "More" paragraph lists (crash_reports_settings_tile.dart in the app repo).
  assert.match(privacy, /Settings → Privacy →\s+Crash reports/);
  assert.match(privacy, /The switch is on until you turn it off/);
  assert.match(privacy, /in app build 44 and later, and earlier builds have no switch/);
  assert.match(privacy, /technical state \(such as free memory\)/);
  assert.match(privacy, /a random installation ID/);
  assert.match(privacy, /\(not while crash reports are\s+off\)/);
  assert.match(privacy, /The switch does not change these server logs/);
  assert.match(privacy, /Music and other audio files/);
  assert.match(privacy, /Files and documents/);
  assert.match(privacy, /push notification token/);
  assert.match(privacy, /your account identifier travels as the participant identity/);
});

test("account creation is described as the code performs it", () => {
  // username is always collected, never optional.
  assert.match(privacy, /profile holds a display name and a username/);
  assert.doesNotMatch(privacy, /display name \(required\)/);
  // Apple returns no avatar, and no provider photo becomes the profile picture.
  assert.match(privacy, /Apple returns only your name and an email address/);
  assert.match(privacy, /and no photo/);
  assert.doesNotMatch(privacy, /returns your name, email address and avatar/);
});

test("device attestation covers Apple devices and the web app", () => {
  assert.match(privacy, /App Attest with a DeviceCheck fallback/);
  assert.match(privacy, /On the web app this check is not enabled/);
  assert.match(privacy, /Apple .{0,80}device-attestation check on iPhone, iPad and Mac/);
});

test("processors and internal moderation access are both named", () => {
  for (const processor of ["Google Firebase", "LiveKit Cloud", "Resend", "Vercel", "Apple"]) {
    assert.ok(privacy.includes(processor), processor);
  }
  assert.match(privacy, /moderator or administrator role can open a report/);
  assert.match(privacy, /internal audit log/);
});

test("the GIF claim admits the legacy third-party surface", () => {
  assert.doesNotMatch(privacy, /no third-party GIF provider receives anything/);
  assert.match(privacy, /first-party animations that ship inside the app itself/);
  assert.match(privacy, /which sees your IP address/);
  assert.match(privacy, /turning GIF auto-loading off in settings/);
});

test("website showcase withdrawal keeps a record instead of deleting one", () => {
  assert.doesNotMatch(privacy, /deletes the consent record/);
  assert.match(privacy, /records the withdrawal/);
  assert.match(privacy, /deleted when the account itself is deleted/);
});

test("retention states the two enforced expiries and does not generalise them", () => {
  assert.match(privacy, /kept for as long as your account exists/);
  assert.match(privacy, /90 days after that view/);
  assert.doesNotMatch(privacy, /equivalent record for Voice Moments has no expiry/);
  // momentViews (ADR-259): about 90 days after the last listen, only for rows
  // app build 44+ writes; rows from older builds are never expired, so the
  // policy must not promise to delete them.
  assert.match(privacy, /about 90 days after your last listen/);
  assert.match(privacy, /Rows\s+written only by earlier app versions are kept while your account\s+exists/);
});

test("the terms and FAQ stop promising Premium billing, and gate self-service deletion", () => {
  // Terms §7: no provider, no price, no plan is presented as purchasable.
  assert.doesNotMatch(terms, /Stripe|PayPal|BLIK|EUR 6|EUR 60|PLN 26|PLN 260/i);
  assert.match(terms, /Premium is not available for purchase yet/);
  assert.match(terms, /Before any purchase is offered/);
  // Terms §8 and the FAQ: while the release switch is off, deletion is by
  // email, exactly as the policy says. The self-service wording exists in both
  // files but only behind that switch, so the three pages can never disagree.
  for (const page of [terms, faq]) {
    assert.doesNotMatch(page, /from your account settings/);
    assert.ok(page.includes("SELF_SERVICE_DELETION_LIVE"));
    assert.match(page, /no self-service account deletion in the app yet/);
    assert.ok(page.includes("support@yovoice.app"));
    assert.match(page, /Delete my YO Voice account/);
    assert.match(page, /private account record is kept and marked as deleted/);
  }
  assert.equal(SELF_SERVICE_DELETION_LIVE, false);
});

test("deletion promises only what the deployed trigger does", () => {
  // Section 9 now renders src/content/account-deletion.ts, which is also what
  // /delete-account renders, so the claim is asserted where it is written.
  const live = SELF_SERVICE_DELETION_LIVE;
  const claims = [
    ...DELETION_REMOVES,
    accountDeletionSummary(live),
    accountDeletionTiming(live).headline,
    accountDeletionTiming(live).detail,
    ...accountDeletionRoutes(live).map((route) => route.detail),
    ...accountDeletionRetains(live).flatMap((entry) => [entry.item, entry.reason]),
  ].join(" ");

  assert.match(claims, /no self-service account deletion in the app yet/);
  assert.ok(claims.includes("support@yovoice.app"));
  assert.match(claims, /still contains your email address/);
  // A claim the pipeline does not keep is worse than no claim. Three
  // categories that an earlier draft promised are NOT in the removes list,
  // because `functions/account/stages.js` does not remove them (ADR-206):
  // comments and reactions left on other people's posts, uploads that live in
  // somebody else's Storage container, and directCalls records.
  assert.doesNotMatch(claims, /[Yy]our call records/);
  assert.doesNotMatch(claims, /Family memories/);
  assert.doesNotMatch(claims, /Company channel files/);
  // Server ownership is not succeeded, so nothing may say a Server is closed
  // or handed on. The truthful line replaces it.
  assert.doesNotMatch(claims, /Servers you own are closed/);
  assert.doesNotMatch(claims, /does not survive without an owner/);
  assert.match(claims, /keeps running under an anonymous owner/);

  // Each of the three gaps is published where a reader looks for it, rather
  // than left unmentioned.
  const limits = DELETION_LIMITS.join(" ");
  assert.match(limits, /comment or a reaction you left on somebody else's/);
  assert.match(limits, /Family memory, or a file in a Company channel/);
  assert.match(limits, /call record in a chat/);
  // The Storage disclosure is the COMPLETE one: storage.rules has four
  // prefixes the sweep cannot reach, not two. Room covers and podcast
  // episodes are the other two (functions/account/stages.js).
  assert.match(limits, /cover image you set on a live voice session/);
  assert.doesNotMatch(limits, /\bvoice room\b/);
  assert.match(limits, /podcast episode published on a Server/);

  // The store-facing page may not make a categorical claim about everything
  // we hold; it points at the retained list and at the limits instead.
  const publicPage = readFileSync(
    new URL("../src/app/(marketing)/delete-account/page.tsx", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(publicPage, /everything we hold/);
  assert.match(publicPage, /These are the categories we remove/);
  assert.doesNotMatch(privacy, /we (?:remove|erase|delete) (?:or anonymi[sz]e )?(?:all )?your personal data/i);
  assert.doesNotMatch(claims, /we (?:remove|erase|delete) (?:or anonymi[sz]e )?(?:all )?your personal data/i);
  // The policy keeps the sentence that made the old text honest, and points at
  // the public page Google Play links.
  assert.match(privacy, /not going to promise you an erasure that our systems do not/);
  assert.ok(privacy.includes("PUBLIC_DELETION_PATH"));
});

test("the in-product choices list matches the controls that exist", () => {
  assert.match(privacy, /profile visibility to public, friends only or private/);
  assert.match(privacy, /withdraws the public website showcase consent/);
  assert.match(privacy, /Invisible is published to everyone else as plain offline/);
  assert.match(privacy, /Turn GIF auto-loading off/);
  assert.match(privacy, /sign out everywhere/);
  assert.match(privacy, /two-factor authentication with an authenticator app/);
});

test("in-app bug reports are disclosed in every section they touch", () => {
  // Build 36's "Report a bug" may only go live once this page describes it
  // (nb-integrate docs/SECURITY.md, "Privacy policy text for
  // yovoice.app/privacy"). Section 3: what a report collects.
  assert.match(privacy, /Bug reports\. If you choose "Report a bug" in the app, we receive the description you write, your YO Voice account ID/);
  assert.match(privacy, /app version and build, platform and operating-system version, language, theme, screen size and text size, and the name of the screen you were on/);
  assert.match(privacy, /including other people's names, photos or messages; you see it full size and decide before it is sent/);
  assert.match(privacy, /A bug report never collects your messages or calls, except what is visible in a screenshot you choose to attach/);
  // Section 4: why.
  assert.match(privacy, /To investigate and fix problems you report to us\./);
  // Section 5: who processes it. Only Firebase holds reports today; no alert
  // channel is on, so Resend is described conditionally and never with the
  // description, screenshot or account ID.
  assert.match(privacy, /Bug reports are stored in Google Firebase and read only by the YO Voice owner/);
  assert.match(privacy, /No notification about a report is sent to any other service today/);
  assert.match(privacy, /If we switch on report notifications, Resend may send our team a short notice containing only the report's reference number, the app version, the platform and the name of the screen — never your description, your screenshot or your account ID/);
  assert.doesNotMatch(privacy, /When a report arrives, Resend/);
  // Section 8: retention.
  assert.match(privacy, /Bug reports are kept for up to 180 days and screenshots attached to them for up to 90 days, then deleted automatically/);
  // Section 9: deletion renders DELETION_REMOVES, which carries the line.
  assert.ok(
    DELETION_REMOVES.includes(
      "The bug reports you sent from the app, and any screenshots attached to them.",
    ),
  );
});

test("the GitHub alert route is off, so the policy never names it", () => {
  assert.doesNotMatch(privacy, /GitHub/i);
  assert.doesNotMatch(privacy, /project tracker/i);
  assert.doesNotMatch(privacy, /\bissue in our\b/i);
});

test("the document is dated for this revision", () => {
  const source = readFileSync(
    new URL("../src/app/(marketing)/privacy/page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(source, /updatedOn="December 20, 2026"/);
});

test("who-liked lists and Hide my likes are disclosed", () => {
  assert.match(privacy, /can open a list of people who liked/);
  assert.match(privacy, /Hide my likes/);
  assert.match(privacy, /Reactions in Server\s+channels are stored with the message/);
  assert.doesNotMatch(privacy, /full list/i);
  assert.doesNotMatch(privacy, /every list/i);
});

test("Page deletion, Page post notifications and the stored app language are disclosed (app build 42)", () => {
  // ADR-236: a Page is deleted separately from the account, with 30 days to
  // restore, reported content kept non-publicly up to 90 days and a 7-day pause.
  assert.match(privacy, /delete it from the Page's settings without deleting your account/);
  assert.match(privacy, /kept for 30 days , during which you can restore it/);
  assert.match(privacy, /may be kept for up to 90 days , not publicly visible/);
  assert.match(privacy, /you cannot create a new Page for 7 days/);
  // ADR-237: the one push that carries content words, and the stored language.
  assert.match(privacy, /shows the post's first line \(at most 120 characters\)/);
  assert.match(privacy, /removed from your notifications in the app when the post is deleted/);
  assert.match(privacy, /we store the language your app is shown in on your account/);
  assert.match(privacy, /the body of your message is never put into a push notification/);
});

test("W2: the Terms acceptance record is disclosed with its purpose and deletion", () => {
  assert.match(
    privacy,
    /When you create an account, we record which version of our Terms of Service you accepted and when\. Nothing else is stored with it — no email address, device or IP address\. We keep this record so we can show which Terms apply to your account; if you accept a newer version, it replaces the older one, and the record is deleted together with your account\./,
  );
});

test("W-A: the copy of a reported message's text is disclosed in sections 6 and 8 and on the deletion list", () => {
  const sentence =
    /Reports keep a copy of the reported message's text as it was when it was reported, so a moderator can still judge it after the message is deleted\./g;
  assert.equal(privacy.match(sentence)?.length, 2);
  const aboutYou = accountDeletionRetains().find((entry) =>
    entry.item.startsWith("Reports other people filed about you"),
  );
  assert.ok(aboutYou);
  assert.match(
    aboutYou.reason,
    /Reports keep a copy of the reported message's text as it was when it was reported, so a moderator can still judge it after the message is deleted\./,
  );
});
