export type ProductUpdateStatus =
  | "live"
  | "testing"
  | "ready"
  | "verification"
  | "superseded";

export type ProductUpdate = {
  slug: string;
  updatedOn: string;
  status: ProductUpdateStatus;
  eyebrow: string;
  title: string;
  summary: string;
  highlights: readonly string[];
  release?: {
    version: string;
    stage: string;
    buildNumber: number;
  };
};

// This is a release-truth ledger, not aspirational marketing copy. Only mark
// an item `live` after the production artifact has been independently checked.
// `testing` means the update is available on the channels named in its copy,
// while final store/device acceptance is still in progress.
// `ready` means the source and its release gates are complete but rollout is
// still pending. `verification` means the implementation is intentionally not
// represented as shipped yet. `superseded` means a later tester build or
// surface replaced the entry (older builds no longer on the tester channels,
// and the standalone Rooms and Clubs surfaces that Servers replaced); it stays
// for history and is never presented as currently available.
export const productUpdates: readonly ProductUpdate[] = [
  {
    // Store builds from f9ed5208 (tag store-build-53): TestFlight has build 53
    // in the internal group (the external group was waiting for beta review, so
    // the copy says "TestFlight" only) and app.yovoice.app reads 3.9.7 (53).
    // The Android file waits for the owner's upload, so the copy says what
    // Android testers have instead of naming Google Play for this build.
    // Evidence: yovoice docs/DEPLOYMENT.md, "Build 53 (3.9.7+53)"; ADR-298,
    // 300 and 302. Account deletion is left out on purpose: the website says it
    // through account-deletion.ts, once the switch there is on.
    slug: "mobile-build-53-internal-testing",
    updatedOn: "2026-12-23",
    status: "testing",
    eyebrow: "3.9.7 · Internal testing",
    title: "YO Voice 3.9.7: new sounds, and calls that let go",
    summary:
      "YO Voice 3.9.7 (53) has new sounds and a new account menu on phones. The web app at app.yovoice.app has it since 23 December 2026, and so do our iPhone testers through TestFlight. Android testers still have 3.9.6 (52). This is not a public App Store or Google Play release. Servers stay open to every signed-in account and Podcast recording remains disabled.",
    highlights: [
      "The app's sounds are new, all played on one instrument",
      "On a phone, the account menu grows out of the round button you tap; Settings has two styles for it, Capsule and Fan",
      "If an earlier call still counts as open, the app offers to end it, so you can call again",
    ],
    release: {
      version: "3.9.7 (53)",
      stage: "Internal testing",
      buildNumber: 53,
    },
  },
  {
    // Store builds from 8f1a1878; Google Play internal testing published
    // "52 (3.9.6)" on 22 December 2026 and TestFlight has build 52 in the
    // internal group (the external group was waiting for beta review, so the
    // copy says "TestFlight" only). app.yovoice.app was deployed the same day
    // from ed1fbb33 with the same look and the number 3.9.5 (51).
    // Evidence: yovoice docs/DEPLOYMENT.md, "Build 52 (3.9.6+52)" and "New
    // logo, the first Kinetyka round ..."; ADR-287 to 291. "My story"
    // (ADR-292) is left out on purpose: nobody has tried it against the real
    // backend. Superseded on 23 December by 3.9.7 (53) on TestFlight and the
    // web; Android testers keep 52 until the owner uploads 53 to Google Play.
    slug: "mobile-build-52-internal-testing",
    updatedOn: "2026-12-23",
    status: "superseded",
    eyebrow: "3.9.6 · Internal testing",
    title: "YO Voice 3.9.6: a new logo, and your people first",
    summary:
      "YO Voice 3.9.6 (52) brought the new logo and, on phones, a new sign-in screen. It reached our testers through Google Play Internal Testing and TestFlight on 22 December 2026, and the web app at app.yovoice.app got the same logo and look that day. This was an internal tester release, not a public App Store or Google Play release. YO Voice 3.9.7 (53) has since replaced it on TestFlight and on the web; Android testers still have 3.9.6 (52).",
    highlights: [
      "On a phone, Home shows your people first and your recent chats below them",
      "Titles and the bar at the bottom use the app's own colours, from magenta through orange to cyan",
      "Before a recording begins, one tap on the bar opens Home, Chats, Servers or Profile; it used to only close Record",
    ],
    release: {
      version: "3.9.6 (52)",
      stage: "Internal testing",
      buildNumber: 52,
    },
  },
  {
    // Store builds from 89ce6a47: Google Play internal testing published
    // "51 (3.9.5)" and TestFlight had build 51 in the internal group on 20
    // December 2026 (the external group was waiting for beta review).
    // app.yovoice.app moved from 3.8.1+45 to 3.9.5+51 on 22 December and kept
    // that number until 3.9.7 (53) replaced it on 23 December.
    // Evidence: yovoice docs/DEPLOYMENT.md, "Build 51 (3.9.5+51)" and
    // "Release record, 2026-12-22"; ADR-270, 272, 283, 284. Superseded the
    // same day by 3.9.6 (52) on the two phone channels.
    slug: "mobile-build-51-internal-testing",
    updatedOn: "2026-12-22",
    status: "superseded",
    eyebrow: "3.9.5 · Internal testing",
    title: "YO Voice 3.9.5: press Record, talk, tap a person",
    summary:
      "YO Voice 3.9.5 (51) brought the new colours and a new way to send your voice. It reached our testers through Google Play Internal Testing and TestFlight on 20 December 2026, and the web app at app.yovoice.app on 22 December 2026. This was an internal tester release, not a public App Store or Google Play release. YO Voice 3.9.6 (52) has since replaced it on Google Play Internal Testing and TestFlight. On the web, 3.9.7 (53) replaced it on 23 December 2026.",
    highlights: [
      "Home opens with one headline that counts your new messages and one button that takes you to the latest conversation",
      "When it is quiet, the headline changes with the moment, and it can mention the weather for a city you type in",
      "On phones the keyboard no longer comes back after you leave a chat you found by search",
    ],
    release: {
      version: "3.9.5 (51)",
      stage: "Internal testing",
      buildNumber: 51,
    },
  },
  {
    // Web only (app ADR-287, main 80f291fd): deployed on 22 December 2026 and
    // looked at in production in Chrome. No phone shows it: a small window or
    // enlarged text keeps the whole viewport.
    slug: "web-app-one-window",
    updatedOn: "2026-12-22",
    status: "live",
    eyebrow: "Web app · On a computer",
    title: "On a computer, YO Voice is now one compact window",
    summary:
      "On a big screen the web app no longer stretches across the whole page. It is one window: a narrow bar on the left, your conversations beside it and the open chat next to them.",
    highlights: [
      "Your conversations stay in view while you read and answer",
      "Home, Chats, Record, Servers and More sit in one narrow bar",
      "A smaller browser window or enlarged text still gets the whole screen",
    ],
  },
  {
    // App ADR-274, 278 and 282 (3.9.1 to 3.9.4); in the web app and in the
    // testers' builds since 3.9.5 (51). The wheel is for phones; on a computer
    // the picker opens after Stop. Not yet checked on a real phone recording.
    slug: "record-first-and-studio",
    updatedOn: "2026-12-22",
    status: "testing",
    eyebrow: "Record",
    title: "Your people gather around the microphone",
    summary:
      "On a phone, press Record and tap the microphone: your people appear around it while you talk. Tap one of them and the voice message is sent. Stop first and you can listen to it, edit it or send it to several people at once.",
    highlights: [
      "Turn the wheel of people with your thumb to reach the next one",
      "Edit before you send: trim the ends, cut out a part, change the volume and undo",
      "Name a recording, save a copy or share it as a file",
    ],
  },
  {
    // App ADR-272, 273, 277, 279, 280 and 281 (3.9.0 to 3.9.2).
    slug: "colours-backdrops-quick-settings",
    updatedOn: "2026-12-22",
    status: "testing",
    eyebrow: "Look and settings",
    title: "New colours, a backdrop of your own and quick settings",
    summary:
      "The app is now night violet, with one gradient from magenta through orange to cyan that belongs to the voice. Each person has their own colour, the same on every device, and something quiet can move behind your chats.",
    highlights: [
      "Backdrops: Waves, Aurora, Dust, no effect or your own photo, which stays on your device",
      "Quick settings in one card: do not disturb, sounds, dark, backdrop, voice message volume and microphone",
      "People without a photo appear as glass circles in their own colour",
    ],
  },
  {
    // The 1.0 navigation (app ADR-268, 269, 270) and the age question
    // (ADR-265). Web run of 19 December 2026 read back as 3.8.1+45, and
    // TestFlight had build 45 in the internal group that day (yovoice
    // docs/STAN.md, "Build 45, stan 19.12"). No Google Play publication of 45
    // is recorded, so the entry names only the web app and TestFlight.
    slug: "mobile-build-45-internal-testing",
    updatedOn: "2026-12-19",
    status: "superseded",
    eyebrow: "3.8.1 · Internal testing",
    title: "YO Voice 3.8.1 becomes a voice messenger for small groups",
    summary:
      "YO Voice 3.8.1 (45) reached the web app at app.yovoice.app and TestFlight on 19 December 2026. It was an internal tester release, not a public App Store or Google Play release. YO Voice 3.9.5 (51) has since replaced it in the web app and TestFlight.",
    highlights: [
      "Five places in the bar at the bottom: Home, Chats, Record, Servers and Profile",
      "Home, Chats, Servers and Profile in a simpler layout, with your people in one row above your chats",
      "After you sign in, the app asks once for the month and year you were born; YO Voice is for people aged 16 and over",
    ],
    release: {
      version: "3.8.1 (45)",
      stage: "Internal testing",
      buildNumber: 45,
    },
  },
  {
    // Website only (commits 00f8148, 0090580, 107bb00); the owner confirmed
    // real Google and Apple sign-in on yovoice.app (yovoice
    // docs/Sessions/2026-09-24-sounds-auth-website.md). The mobile sign-in
    // screens are not part of this entry.
    slug: "website-google-apple-sign-in",
    updatedOn: "2026-09-24",
    status: "live",
    eyebrow: "Website · Sign in",
    title: "Sign in to yovoice.app with Google or Apple",
    summary:
      "The website's Log in and Create account pages now offer Continue with Google and Continue with Apple. If your account uses two-factor authentication, the website asks for your authenticator code, just as the app does.",
    highlights: [
      "Continue with Google and Continue with Apple on Log in and Create account",
      "A first Google or Apple sign-in creates your YO Voice account",
      "Accounts with an authenticator app still ask for its code",
    ],
  },
  {
    // Built from app commit f71a2ae2 (release commit 176ec120 plus docs).
    // Google Play internal testing published "34 (3.0.0)" at 20:52 CEST;
    // TestFlight build 34 is in beta testing in the internal group (the
    // external group's approval is not recorded yet, so the copy says
    // "TestFlight" only); app.yovoice.app has served build 34 since 18:14Z.
    // Evidence: yovoice-evidence/2026-09-19/release-3.0.0/{play,ios,web}.md
    // and web-readback.txt. The softer web sounds were deployed on
    // 2026-09-24 from main@32c9dd9 (Hosting run 36038221140) while
    // version.json stayed 3.0.0 / 34; no phone build carries them yet.
    // Superseded on 2026-12-22, when 3.9.5 (51) was on Google Play Internal
    // Testing and the web app; the external TestFlight group has no recorded
    // approval of a later build, so the sentence names only those two.
    slug: "mobile-build-34-internal-testing",
    updatedOn: "2026-09-19",
    status: "superseded",
    eyebrow: "3.0.0 · Internal testing",
    title: "YO Voice 3.0.0 is a new look for the whole app",
    summary:
      "YO Voice 3.0.0 (34) brought one calmer design to the whole app, in Dark and Pearl. It reached our existing testers on Google Play Internal Testing (published 19 September 2026), in TestFlight, and in the web app at app.yovoice.app, which served build 34. From 24 September the web app also played a new set of softer sounds. This was an internal tester release, not a public App Store or Google Play release. Servers stayed open to every signed-in account and Podcast recording remained disabled. YO Voice 3.9.5 (51) has since replaced it on Google Play Internal Testing and the web app.",
    highlights: [
      "Home: the YO Voice logo in the greeting, your friends' Moments as a story rail, a Live now row showing channels that are live right now and since when, and your servers as a compact list",
      "Servers and Chats: a compact server list with a server rail beside the channels (on phones, in the Channels sheet), and a slimmer conversation list that shows who is active, with cleaner bubbles, date separators and a lighter message bar",
      "YO Moments, Profile and sign-in: Voice and Yeels stay separate formats with their own filters, Yeels play full screen with the actions on the right, profiles get a new header with stats and clear actions, and sign-in, sign-up and password reset are calmer",
    ],
    release: {
      version: "3.0.0 (34)",
      stage: "Internal testing",
      buildNumber: 34,
    },
  },
  {
    // Source revision 46d6b330; Google Play published at 12:21 CEST.
    // Evidence: yovoice-evidence/2026-09-19/build33-2026-09-19.md and
    // build33-play/play-readback.md. Play and the web moved to 3.0.0 (34) on
    // the same day; the external TestFlight group has no recorded approval
    // of 34 yet, so the superseding sentence names only Play and the web.
    slug: "mobile-build-33-internal-testing",
    updatedOn: "2026-09-19",
    status: "superseded",
    eyebrow: "Build 33 · Internal testing",
    title: "Build 33 polishes photos, previews and large text",
    summary:
      "YO Voice 2.0.0 (33) reached our existing testers on 19 September 2026: Google Play Internal Testing, both TestFlight groups — internal and YO Voice Beta Testers — and the web app at app.yovoice.app, which served build 33. This was an internal tester release, not a public App Store or Google Play release. YO Voice 3.0.0 (34) has since replaced it on Google Play Internal Testing and the web app.",
    highlights: [
      "Profile photos and banners load everywhere, even when the phone's clock is a few seconds off, and Settings and Creator Studio show your real photo",
      "Every avatar opens a fullscreen preview, banners open fullscreen too, and your own profile photo is tappable",
      "Chat previews are localized, headings and the bottom bar read correctly at large text sizes, and a Moment's like button and spinner no longer get stuck",
    ],
    release: {
      version: "2.0.0 (33)",
      stage: "Internal testing",
      buildNumber: 33,
    },
  },
  {
    // Source revision a18fe789; Google Play published at 08:35 CEST.
    slug: "mobile-build-32-internal-testing",
    updatedOn: "2026-09-19",
    status: "superseded",
    eyebrow: "Build 32 · Internal testing",
    title: "Build 32 adds a Delete account screen and opens invites on public Servers",
    summary:
      "YO Voice 2.0.0 (32) reached our existing testers on 19 September 2026: Google Play Internal Testing, both TestFlight groups — internal and YO Voice Beta Testers — and the web app at app.yovoice.app, which served build 32. This was an internal tester release, not a public App Store or Google Play release. Build 33 has since superseded it.",
    highlights: [
      "Settings has a Delete account screen; the server-side processing switches on later, and until then the screen offers the e-mail route",
      "Members of public Servers can invite friends, while private Servers keep invites to admins and moderators",
      "Chats no longer show empty threads other people opened, profile photos load more reliably, reactions work on photo and video messages, the keyboard can always be dismissed, and participant names in voice sessions never show an e-mail address",
    ],
    release: {
      version: "2.0.0 (32)",
      stage: "Internal testing",
      buildNumber: 32,
    },
  },
  {
    // Source revision 98f9413c; Google Play published at 18:30 CEST.
    slug: "mobile-build-31-internal-testing",
    updatedOn: "2026-09-18",
    status: "superseded",
    eyebrow: "Build 31 · Internal testing",
    title: "Build 31 keeps chats moving when the network does not",
    summary:
      "YO Voice 2.0.0 (31) reached our existing testers on 18 September 2026: Google Play Internal Testing, both TestFlight groups — internal and YO Voice Beta Testers — and the web app at app.yovoice.app, which served build 31. This was an internal tester release, not a public App Store or Google Play release. Servers stay open to every signed-in account and Podcast recording remains disabled. Build 32 has since superseded it.",
    highlights: [
      "Chats: messages typed while offline are kept and sent once you are back online instead of running out of retries; Edit is offered only on text messages; the mute state shown is read from the conversation; opening a new chat retries safely instead of sending duplicate requests",
      "Yeels and Voice Moments: a failed publish no longer locks the draft, the publish button shows Preparing, Publishing and Finishing, web-recorder videos are no longer refused outright, and the Voice Moments feed tells a loading failure apart from an empty feed",
      "Server side: a long, emoji-heavy display name no longer blocks publishing or new chats, direct-message notifications are retried for a bounded time, and the mutual-friends and suggestions limits were raised",
    ],
    release: {
      version: "2.0.0 (31)",
      stage: "Internal testing",
      buildNumber: 31,
    },
  },
  {
    // Source revision 121973fc.
    slug: "mobile-build-30-internal-testing",
    updatedOn: "2026-09-17",
    status: "superseded",
    eyebrow: "Build 30 · Internal testing",
    title: "Build 30 opens Servers to everyone and repairs publishing and chats",
    summary:
      "YO Voice 2.0.0 (30) reached Google Play Internal Testing and both TestFlight groups on 17 September 2026, and the matching web release went live. Servers are open to every signed-in account by owner decision, and the former Rooms are retired. A two-day server-side outage that had blocked publishing Yeels and Voice Moments, the Voice Moments feed and starting new chats was repaired on 16 September 2026 and confirmed from a signed-in client the next day. Build 31 has since replaced Build 30 on every tester channel.",
    highlights: [
      "Servers — Friends, Community, Podcast, Family and Company — are open to every signed-in account; Podcast recording stays disabled",
      "GIFs can be sent in private chats",
      "Web push notifications are restored in the web app after being silently off since 14 September 2026",
    ],
    release: {
      version: "2.0.0 (30)",
      stage: "Internal testing",
      buildNumber: 30,
    },
  },
  {
    // Source revision d1c036b7.
    slug: "mobile-build-26-internal-testing",
    updatedOn: "2026-09-13",
    status: "superseded",
    eyebrow: "Build 26 · Internal testing",
    title: "Build 26 brings the server-first YO Voice together",
    summary:
      "YO Voice 2.0.0 (26) is available to the existing Google Play Internal Testing list and the existing TestFlight internal group. This is an internal tester release, not a public App Store or Google Play release. The Servers interface is included, while server backend activation remains gated and Podcast recording remains disabled.",
    highlights: [
      "Servers replace the old Rooms destination with five starting points — Friends, Community, Podcast, Family and Company — while preserving the established animated Hub",
      "Home, Chats and Friends make people and private conversation easier to reach; shared private photos and videos now open in a responsive full-screen viewer",
      "Yeels gives media more space, shares one visual system with Voice and lets creators position text and links before publishing; call reliability changes continue through real-device tester validation",
    ],
    release: {
      version: "2.0.0 (26)",
      stage: "Internal testing",
      buildNumber: 26,
    },
  },
  {
    slug: "mobile-build-27-internal-tester-candidate",
    updatedOn: "2026-09-13",
    status: "superseded",
    eyebrow: "Build 27 · Candidate",
    title: "Build 27 is being prepared for internal testers",
    summary:
      "YO Voice 2.0.0 (27) is an internal tester candidate for the existing Google Play Internal Testing list and TestFlight internal group. Its final source revision, signed artifacts and store read-backs are not recorded yet, so it is not described as available. It is not a public App Store or Google Play release, and Server backend activation remains gated.",
    highlights: [
      "Prepared scope includes one Voice and Yeels format selector, shared Add friend state with retry, full-row unread state and safer archive recovery in Chats",
      "Sixteen original YO Voice GIF animations are bundled in the candidate; GIF search and sending wait for a backend rollout that has not happened yet",
      "Servers V1 activation and Podcast recording remain gated in production; the owned-Server allowance of 5 on Free and 30 on Premium applies only after activation",
    ],
    release: {
      version: "2.0.0 (27)",
      stage: "Candidate",
      buildNumber: 27,
    },
  },
  {
    slug: "mobile-build-20-invited-testing",
    updatedOn: "2026-09-05",
    status: "superseded",
    eyebrow: "Build 20 · Invited testing",
    title: "Build 20 brings YO Moments together",
    summary:
      "YO Voice 1.0.0 (20) is available through Google Play Internal Testing for the existing tester list and TestFlight for the external group plus the internal tester. Installations in the external TestFlight group are confirmed, and the matching web release is live. This remains invited testing, not a public App Store or Google Play release.",
    highlights: [
      "YO Moments brings voice updates and the first photo and video Yeels into one feed, with audience choices, reporting and owned or licensed audio uploads",
      "Frame Echo Clean replaces the Moments navigation mark with a simple frame and play symbol, alongside original Velvet Prism sound cues and updated translations",
      "Chat, avatar, friendship and media recovery improvements are included; real-device media and mixed-version audio/video call acceptance continues",
    ],
    release: {
      version: "1.0.0 (20)",
      stage: "Invited testing",
      buildNumber: 20,
    },
  },
  {
    slug: "yo-moments-unified-feed",
    updatedOn: "2026-09-05",
    status: "superseded",
    eyebrow: "YO Moments",
    title: "One place for voice, photos and short videos",
    summary:
      "The Build 20 experience brings Voice Moments and Yeels into a unified YO Moments feed. Share a voice update or create with your own photo, video, text, links and audio, then choose the audience. This is a focused first version of Yeels, not a licensed streaming-music catalog.",
    highlights: [
      "Clear loading, empty, error and playback-recovery states keep creation and browsing understandable",
      "Music must be owned or licensed by the uploader; Spotify and Apple Music tracks are not extracted into uploads",
      "Server-validated publishing, reporting and short-lived media access retain the privacy boundary",
    ],
  },
  {
    slug: "frame-echo-and-velvet-prism",
    updatedOn: "2026-09-05",
    status: "superseded",
    eyebrow: "Navigation & sound",
    title: "A cleaner Moments mark, a quieter sound identity",
    summary:
      "Build 20 pairs Frame Echo Clean with YO Voice's original Velvet Prism cues. The navigation mark uses a rounded frame and play symbol, without internal bars or tilt. Short material-like sounds clarify meaningful room, microphone and notification events without turning every tap into an effect.",
    highlights: [
      "The Frame Echo Clean shape stays consistent in Dark and Pearl navigation",
      "Sound effects are optional, with bounded playback and protection against overlapping foreground cues",
      "Device volume, notification settings and Do Not Disturb remain authoritative; speech and user recordings are not sound effects",
    ],
  },
  {
    slug: "mobile-build-19-release-candidate",
    updatedOn: "2026-09-03",
    status: "superseded",
    eyebrow: "Build 19 · Invited testing",
    title: "Build 19 is available to invited testers",
    summary:
      "YO Voice 1.0.0 (19) is available on both private mobile testing channels: Google Play Internal Testing for our Android testers, and TestFlight for the external and internal tester groups. The internal TestFlight installation is confirmed. This is a tester release, not a public App Store or Google Play release.",
    highlights: [
      "Chats and identity: organised photo, video and voice-note views, camera or library capture, reliable avatar refresh and bounded media recovery",
      "Live connection: mixed-version-safe private audio and video call negotiation plus repair work for publishing and playing Voice Moments",
      "Creation and trust: a first version of Yeels for user-supplied photo, video, text, links and licensed or owned audio, with short-lived media access and fail-safe compatibility",
    ],
    release: {
      version: "1.0.0 (19)",
      stage: "Invited testing",
      buildNumber: 19,
    },
  },
  {
    slug: "mobile-build-18",
    updatedOn: "2026-09-02",
    status: "superseded",
    eyebrow: "Mobile",
    title: "Build 18 is available to invited testers",
    summary:
      "YO Voice 1.0.0 build 18 is now available through both private mobile testing channels. Android is active in Google Play Internal Testing for the permanent tester list. On Apple, the build is Testing in the internal group and the YO Voice Beta Testers external group, with automatic TestFlight notifications enabled.",
    highlights: [
      "A complete Dark and Pearl pass across primary journeys and shared controls",
      "The sculpted navigation dock, compact live-room capsule and safer room-session transitions",
      "Android and Apple tester assignments are confirmed while public store release remains a separate milestone",
    ],
  },
  {
    slug: "room-consent-and-docked-chat",
    updatedOn: "2026-09-01",
    status: "superseded",
    eyebrow: "Rooms",
    title: "Room entry now waits for an explicit choice",
    summary:
      "The Build 19 tester release opens Community and Podcast Rooms as passive previews. Audio, roster presence and credentials begin only after Join conversation, while invited tester acceptance continues across real devices.",
    highlights: [
      "The prejoin view explains the room and enters with the microphone off by default",
      "Compact room chat is visible after joining and can be folded away without losing the conversation",
      "Local mute and join paths are being checked across compact, enlarged-text and desktop layouts",
    ],
  },
  {
    slug: "friends-identity-and-chat-recovery",
    updatedOn: "2026-09-01",
    status: "testing",
    eyebrow: "Friends & Chats",
    title: "Friendship, avatars and message recovery move as one system",
    summary:
      "The Build 19 tester release makes friend requests optimistic and idempotent, invalidates stale avatar access after profile revisions, and gives private messages immediate local feedback with bounded retry or removal. End-to-end latency still depends on each device and network.",
    highlights: [
      "Search, suggestions, Home and Chats use current profile imagery instead of falling back to stale initials",
      "The full-screen profile-photo viewer preserves clear loading, retry and close states",
      "Terminal message failures explain the next action without exposing backend error details",
    ],
  },
  {
    slug: "account-readiness-and-language-choice",
    updatedOn: "2026-09-01",
    status: "testing",
    eyebrow: "Account readiness",
    title: "Verification, permissions and language choice are easier to find",
    summary:
      "The Build 19 tester release keeps an unverified-email reminder above authenticated content, offers one guided permission review and expands the core locale catalog. Specialist screens may still use English fallback while translated coverage grows.",
    highlights: [
      "The email reminder stays visible until verification and opens the correct verification flow",
      "Microphone, camera and notification status are reviewed together while each native prompt remains an operating-system decision",
      "Polish is a production language alongside a broader catalog including major European locales",
    ],
  },
  {
    slug: "private-media-access-hardening",
    updatedOn: "2026-09-01",
    status: "live",
    eyebrow: "Security",
    title: "Private media access is short-lived and account-bound",
    summary:
      "The production private-media boundary authorises each request before issuing a V4 access capability with a 90-second ceiling. Upload reservations are account-bound, legacy chat objects are migrated and token-free, and strict Storage rules are live.",
    highlights: [
      "Access is checked before a short-lived media capability is minted",
      "Upload reservations bind the owner, object path, media contract, quota and finalisation lease",
      "Legacy token revocation, migration scans and bucket IAM are verified in production",
    ],
  },
  {
    slug: "privileged-authentication-gates",
    updatedOn: "2026-09-01",
    status: "verification",
    eyebrow: "Security",
    title: "Sensitive staff actions have a stronger authentication gate",
    summary:
      "A shared backend guard now checks verified identity and recent authentication for privileged operations, with MFA enforcement ready to activate after staff enrollment. App Check enforcement also remains deliberately gated until real attestation telemetry is healthy.",
    highlights: [
      "Privileged operations fail closed when identity or authentication freshness is insufficient",
      "MFA can be required centrally without trusting a role badge or client-side state",
      "Staff enrollment, App Check telemetry and production configuration remain explicit release gates",
    ],
  },
  {
    slug: "direct-video-release-verification",
    updatedOn: "2026-09-01",
    status: "testing",
    eyebrow: "Calls",
    title: "Private video calls are available to invited testers",
    summary:
      "The Build 19 tester release carries server-validated audio or video intent, bounded token minting and mixed-version protection. Device-to-device acceptance continues, and public App Store and Google Play release remains a separate milestone.",
    highlights: [
      "Camera and microphone lifecycle cleanup blocks late permission or connection work after hang-up",
      "Recipient capability checks prevent a new video request from silently degrading on an older client",
      "Media is encrypted in transit through LiveKit; YO Voice does not claim FaceTime-style application E2EE",
    ],
  },
  {
    slug: "website-product-sync",
    updatedOn: "2026-08-31",
    status: "superseded",
    eyebrow: "Website",
    title: "The website now speaks the same visual language as the app",
    summary:
      "The marketing experience has been rebuilt around the current YO Voice product instead of older room models, invented activity and outdated release copy, and is now verified in production.",
    highlights: [
      "Exact Dark and Pearl semantic colours, Inter typography and the sculpted YO dock appear in the product preview",
      "Community Room, mobile tester access and the release ledger now match the real product state",
      "Stronger contrast, skip navigation, compact Updates history and responsive menu behaviour improve accessibility",
    ],
  },
  {
    slug: "podcast-studio-rebuild",
    updatedOn: "2026-08-31",
    status: "superseded",
    eyebrow: "Podcast Rooms",
    title: "Podcast Studio gives hosts a calmer place to run a show",
    summary:
      "Podcast Rooms now emphasise the episode identity, current speakers, request queue and host decisions without turning the live conversation into a dashboard.",
    highlights: [
      "A clearer host-and-guest lineup keeps the active conversation readable",
      "Raised-hand requests and moderator actions stay structured without fake audience metrics",
      "Compact chat, cover artwork and responsive controls preserve the show identity across screen sizes",
    ],
  },
  {
    slug: "dark-pearl-visual-system",
    updatedOn: "2026-08-31",
    status: "superseded",
    eyebrow: "Design system",
    title: "Dark and Pearl now share one premium visual language",
    summary:
      "Primary journeys adapt cleanly between YO Voice's cosmic Dark theme and warm Pearl theme, with clearer hierarchy, stronger contrast and consistent interaction states.",
    highlights: [
      "Home, Chats, Profile, Moments, Settings, Notifications and Premium follow the active theme",
      "Controls, focus rings, badges and status messages remain readable in both appearances",
      "Narrow screens and enlarged text reflow instead of clipping or overlapping",
    ],
  },
  {
    slug: "sculpted-navigation-live-room",
    updatedOn: "2026-08-31",
    status: "superseded",
    eyebrow: "Navigation",
    title: "The YO dock now flows naturally into your live room",
    summary:
      "The mobile dock uses one continuous sculpted rise around the transparent YO mark, while a minimized room becomes a compact live capsule instead of an oversized control panel.",
    highlights: [
      "Clear icon-first navigation with responsive active states, keyboard focus and reduced motion",
      "Mic, Chat, More and Return remain available without covering the current screen",
      "Late actions from a previous room cannot unmute, navigate or disconnect a newer session",
    ],
  },
  {
    slug: "guided-quick-app-tour",
    updatedOn: "2026-08-31",
    status: "testing",
    eyebrow: "Getting started",
    title: "A skippable Quick app tour welcomes new members",
    summary:
      "New members can learn YO Voice directly inside the real application shell, without adding another required account-creation step.",
    highlights: [
      "Five focused steps introduce YO creation, Moments, Chats and More",
      "Skip, Back, Next and Done keep the walkthrough fully optional",
      "Completion is stored per account and the tour can be replayed from Settings",
    ],
  },
  {
    slug: "responsive-authentication-stage",
    updatedOn: "2026-08-31",
    status: "superseded",
    eyebrow: "Account access",
    title: "Login and Registration now share one responsive stage",
    summary:
      "Authentication has been rebuilt around a consistent Voice Relay transition on compact screens and a matching two-panel curtain on wider layouts.",
    highlights: [
      "Form state, validation, keyboard and focus survive responsive layout changes",
      "Signing out clears private session state and returns directly to account access",
      "New password accounts wait for the chosen pseudonym instead of guessing identity from an email address",
    ],
  },
  {
    slug: "profile-chat-identity-refresh",
    updatedOn: "2026-08-31",
    status: "testing",
    eyebrow: "Profile",
    title: "Profile identity stays compact and current everywhere",
    summary:
      "Names, avatars, roles and product identity now use a clearer profile hierarchy and converge across Profile, Home and Chats.",
    highlights: [
      "Role, VIP, Creator, Premium and achievement labels fit into a compact two-level passport",
      "Avatar changes propagate across chat headers, conversation lists and Home with an offline fallback",
      "Vibe opens safe links from YouTube, Spotify, Apple Music and other recognised music services",
    ],
  },
  {
    slug: "room-cover-studio",
    updatedOn: "2026-08-31",
    status: "superseded",
    eyebrow: "Rooms",
    title: "Room covers can finally be framed your way",
    summary:
      "Community and Podcast hosts can choose, crop, zoom and reposition artwork before it becomes the room's final landscape cover.",
    highlights: [
      "The editor preview matches the banner shape used inside the room",
      "Replace, reset and remove controls keep the image workflow reversible",
      "Browser-safe processing restores cover selection and export on web while preserving native support",
    ],
  },
  {
    slug: "moments-circle-focus",
    updatedOn: "2026-08-31",
    status: "superseded",
    eyebrow: "Home",
    title: "Moments from your circle stays focused on voices",
    summary:
      "The Home rail now keeps the compact avatar-led format intended for your own Moment and followed accounts with an active Voice Moment.",
    highlights: [
      "No oversized empty-state panel is mixed into the Moments avatar rail",
      "Followed voices appear only when they have an available Voice Moment",
      "Discover categories keep distinctive, readable accents in both Dark and Pearl",
    ],
  },
  {
    slug: "totp-voice-constellation",
    updatedOn: "2026-08-31",
    status: "verification",
    eyebrow: "Security",
    title: "A clearer two-factor challenge is in verification",
    summary:
      "The six-digit TOTP challenge uses a branded Voice Constellation interaction while Firebase remains the sole verification authority. Rollout still depends on provider activation.",
    highlights: [
      "An incorrect code shows a red X, clears all six digits and refocuses the input",
      "Network and rate-limit errors preserve the code for one deliberate retry",
      "Autofill, keyboard, screen-reader and reduced-motion states are included",
    ],
  },
  {
    // Source commit a67036b.
    slug: "direct-chat-reliability-build-11",
    updatedOn: "2026-08-28",
    status: "superseded",
    eyebrow: "Chats",
    title: "Build 11 makes private conversations fast and dependable",
    summary:
      "YO Voice 1.0.0 build 11 is available to both permanent TestFlight groups and Google Play Internal Testing with a hardened message, media, notification and direct-call path.",
    highlights: [
      "Text appears immediately and resumes safely after a lost response or brief network outage",
      "Private photo and voice-message uploads survive restart and retry without duplicate messages",
      "Foreground alerts and one-to-one calls are deduplicated across active chat, background and cold start",
    ],
  },
  {
    // Source commit 5f61c71.
    slug: "mobile-build-8-testing",
    updatedOn: "2026-08-28",
    status: "superseded",
    eyebrow: "Mobile",
    title: "Build 8 is available to Android and iOS testers",
    summary:
      "YO Voice 1.0.0 build 8 is available on Google Play Internal Testing and TestFlight. It replaces the iOS builds that stopped at export-compliance verification.",
    highlights: [
      "Android build 8 is published to the persistent internal-testing list",
      "iOS build 8 passed export compliance and is attached to persistent tester groups",
      "Existing testers update through Google Play or TestFlight",
    ],
  },
  {
    slug: "moderator-premium-preview",
    updatedOn: "2026-08-28",
    status: "superseded",
    eyebrow: "Premium",
    title: "Moderators can test the complete Premium experience",
    summary:
      "Active moderators and super moderators now receive a revocable Premium product preview for Creator and Clubs without creating a subscription or changing billing records.",
    highlights: [
      "Premium identity, Creator and the three-Club limit are available to both moderator tiers",
      "Claim and server-role checks fail closed during promotion or demotion",
      "No plan, renewal, payment provider or paid entitlement is fabricated",
    ],
  },
  {
    slug: "premium-plan-chooser",
    updatedOn: "2026-08-28",
    status: "verification",
    eyebrow: "Premium",
    title: "Premium checkout has passed sandbox verification",
    summary:
      "Stripe's sandbox now has the YO Voice Premium product and all four intended prices. Card, PayPal and BLIK Checkout paths were verified without completing a payment; live checkout remains disabled while seller activation and production configuration are completed.",
    highlights: [
      "Recurring: €6 monthly or €60 yearly, payable by card or PayPal",
      "Prepaid BLIK: PLN 26 for 30 days or PLN 260 for 365 days, with no renewal",
      "Sandbox paths are verified without a payment; live checkout remains disabled",
    ],
  },
  {
    slug: "social-sign-in-recovery",
    updatedOn: "2026-08-28",
    status: "testing",
    eyebrow: "Account access",
    title: "Google and Apple sign-in recovery has reached testing",
    summary:
      "Login and Registration now share the same provider flows, while delayed profile setup retries without throwing away a valid sign-in.",
    highlights: [
      "Google and Apple are available from both Login and Registration",
      "A delayed profile shows clear Retry or Sign out actions",
      "Live on web and included in Android and iOS build 8 testing",
    ],
  },
  {
    // Build 8 left the tester channel with the builds after it, so the entry
    // is history; its text records what was true in August.
    slug: "android-adaptive-icon",
    updatedOn: "2026-08-28",
    status: "superseded",
    eyebrow: "Android",
    title: "The Android launcher icon has more breathing room",
    summary:
      "Build 8 is active on Google Play Internal Testing and keeps the complete YO mark inside Android's adaptive safe area.",
    highlights: [
      "Safer spacing for circle, squircle and rounded-square launcher masks",
      "Join through the existing opt-in using the correct Google Account",
      "Update and fresh-install device checks remain in tester acceptance",
    ],
  },
  {
    slug: "direct-friend-calls",
    updatedOn: "2026-08-27",
    status: "testing",
    eyebrow: "Calls",
    title: "Private friend-to-friend voice calls have reached testing",
    summary:
      "The phone action in a direct message now opens a private ringing flow with the controls expected from a one-to-one call.",
    highlights: [
      "Answer, decline, cancel and end states with private short-lived voice access",
      "Fast local mute and a useful missed-call notification after timeout",
      "Web and backend are live; Android and iOS build 8 are in tester distribution",
    ],
  },
  {
    slug: "community-room-presence",
    updatedOn: "2026-08-27",
    status: "superseded",
    eyebrow: "Community Rooms",
    title: "Community Rooms now feel like open voice channels",
    summary:
      "The web and tester builds replace the stage-and-listener split with one live presence model and let each room creator choose its lifecycle.",
    highlights: [
      "One In room count and one People here grid, without a listener lane",
      "Choose Stay open or End with host while creating the room",
      "Mute acts locally first, and room chat is more compact and readable",
    ],
  },
  {
    slug: "voice-moment-review",
    updatedOn: "2026-08-27",
    status: "live",
    eyebrow: "Voice Moments",
    title: "Review your Voice Moment and choose how long it stays",
    summary:
      "The production web flow now lets you listen before upload and choose a flexible availability window instead of relying on fixed presets.",
    highlights: [
      "Play, pause and seek locally before anything is published",
      "Choose 24 hours to 30 days, or Until deleted",
      "Expiry, engagement and cleanup follow the selected deadline",
    ],
  },
  {
    slug: "everyday-app-polish",
    updatedOn: "2026-08-27",
    status: "live",
    eyebrow: "Everyday polish",
    title: "Chats and common actions respond immediately on web",
    summary:
      "A production web polish pass removes waits, dead taps and distorted imagery across several of the app's most-used flows.",
    highlights: [
      "Outgoing messages appear immediately with Pending, Retry and Remove states",
      "Avatar crop, Profile Message and Recent Chats preserve the intended identity",
      "More fits phone screens, ignores double taps and startup crossfades cleanly",
    ],
  },
  {
    slug: "branded-email-action-handoff",
    updatedOn: "2026-08-27",
    status: "verification",
    eyebrow: "Account access",
    title: "The branded password-reset handoff is still being verified",
    summary:
      "YO Voice action pages are live, but production email links still enter through the provider's generic page before the branded flow.",
    highlights: [
      "Branded reset, verification and account-recovery pages are deployed",
      "Expired, reused and unsafe links fail on a styled protected page",
      "Moving the email callback directly to YO Voice remains the release boundary",
    ],
  },
  {
    slug: "velvet-prism-sound",
    updatedOn: "2026-08-27",
    status: "superseded",
    eyebrow: "Sound",
    title: "Velvet Prism replaces the retro-style app sounds",
    summary:
      "Eight short, non-musical material cues replace the previous synth-like pack and prevent duplicate foreground notification playback.",
    highlights: [
      "One restrained cue family across the app's everyday events",
      "Incoming calls remain distinct from ordinary notifications",
      "Web plus Android and iOS build 8 delivery are complete; listening checks continue",
    ],
  },
  {
    slug: "shared-room-experience",
    updatedOn: "2026-08-17",
    status: "superseded",
    eyebrow: "Rooms",
    title: "A clearer stage is live for every kind of conversation",
    summary:
      "Community, Podcast, Club and Family rooms now share one compact structure while preserving each room’s visual identity.",
    highlights: [
      "Purple Community, coral Podcast, gold Club and emerald Family identities",
      "Responsive stage, listener strip and controls from phone to desktop",
      "Release-test coverage for room creation reliability and permissions",
    ],
  },
  {
    slug: "private-chat-media",
    updatedOn: "2026-08-17",
    status: "live",
    eyebrow: "Messages",
    title: "Private chat media is live",
    summary:
      "The old placeholder actions have been replaced with participant-only photo and voice-message flows.",
    highlights: [
      "Private Storage paths instead of public download links",
      "Safe retry after interrupted uploads or finalization",
      "Real playback controls with narrow-screen layout and media-state coverage",
    ],
  },
  {
    slug: "family-room-reliability",
    updatedOn: "2026-08-17",
    status: "superseded",
    eyebrow: "Family Rooms",
    title: "Safer Family Room creation is live",
    summary:
      "Family Room creation now commits the complete Family graph atomically, recovers one canonical room after concurrent attempts, and keeps private artwork disabled until its media boundary is safe.",
    highlights: [
      "Family chat, announcements, Lounge and organizer membership created together",
      "No duplicate room after concurrent creation or a lost response",
      "Private Family artwork is not exposed through public Storage URLs",
    ],
  },
  {
    slug: "truthful-public-showcase",
    updatedOn: "2026-08-17",
    status: "verification",
    eyebrow: "Website",
    title: "A consent-based public showcase is being verified",
    summary:
      "A public showcase that can rotate opted-in members, Creators and public Clubs without exposing account identifiers or pretending someone is online is now being verified.",
    highlights: [
      "Explicit profile, recent-activity and Club consent controls",
      "Honest “Active recently” label with a short independent expiry",
      "Neutral invitation shown whenever verified public data is unavailable",
    ],
  },
];
