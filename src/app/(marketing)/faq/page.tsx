import Link from "next/link";

import { FaqAccordion, type FaqGroup } from "@/components/marketing/faq-accordion";
import { PageHero } from "@/components/marketing/page-hero";
import { currentRelease } from "@/content/current-release";
import { SELF_SERVICE_DELETION_LIVE } from "@/content/account-deletion";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "FAQ",
  description: "Answers about getting started with YO Voice, Servers, Chats, calls, safety and your account.",
  path: "/faq",
});

// The homepage quotes six of these word for word (tests/homepage-spatial.test.ts),
// and the Help Center links to answers by id (tests/help-and-contact.test.ts).
const groups: FaqGroup[] = [
  {
    id: "getting-started",
    title: "Getting started",
    items: [
      {
        id: "free",
        question: "Is YO Voice free?",
        answer:
          "Yes. Creating an account, using the web app, adding friends, starting private Chats and using Servers are free. A Free account can own up to 5 Servers, and everyone can join without a limit.",
      },
      {
        id: "phone-apps",
        question: "Can I get YO Voice on my phone?",
        answer:
          `Not from a store yet. The iPhone and Android apps are in testing, and people who already test them have version ${currentRelease.version}. Everyone can use YO Voice in a browser today. To record a voice message there, use Chrome, Edge or Safari. There are no Windows or macOS installers.`,
        links: [{ href: "/download", label: "Where YO Voice runs" }],
      },
      {
        id: "verify-email",
        question: "Do I need to verify my email?",
        answer:
          "Yes. Verifying your email unlocks protected actions such as messaging. It is a short link sent after registration.",
      },
      {
        id: "password",
        question: "What if I forget my password?",
        answer:
          "Enter your email on the password page and we send you a link to choose a new one. If you sign in with Google or Apple, there is no YO Voice password to reset.",
        links: [{ href: "/forgot-password", label: "Reset your password" }],
      },
      {
        id: "age",
        question: "How old do I have to be?",
        answer:
          "You must be at least 16 years old to use YO Voice, or older where your country requires a higher age to consent to online services.",
        links: [{ href: "/terms#eligibility", label: "Read the Terms" }],
      },
    ],
  },
  {
    id: "servers",
    title: "Servers",
    items: [
      {
        id: "server-types",
        question: "What are the five Server types?",
        answer:
          "Friends begins with close-group voice and text; Community is shaped for shared interests and events; Podcast brings hosts, guests and audience questions together; Family focuses on private plans and memories; Company points toward team channels, meetings and collaboration tools.",
        links: [{ href: "/servers", label: "See the Servers" }],
      },
      {
        id: "create-server",
        question: "Can I create a Server today?",
        answer:
          "Yes. Servers have been open to every signed-in account since 16 September 2026. You can create one, join one, send invites and use the voice and text channels inside.",
      },
      {
        id: "server-limit",
        question: "How many Servers can I own?",
        answer:
          "A Free account can own up to 5 Servers. Joining other Servers is unlimited. One Family Server per owner counts toward the same ownership limit, and the server enforces these allowances.",
      },
      {
        id: "podcast-recording",
        question: "Can a Podcast Server record an episode?",
        answer:
          "No. Podcast recording is switched off in the web app and in the phone apps we are testing. A Podcast Server has a place for hosts, guests and audience questions, but nothing is recorded or published as an episode.",
      },
      {
        id: "rooms-and-clubs",
        question: "What happened to Rooms and Clubs from older versions?",
        answer:
          "Rooms and Clubs were replaced by Servers on 13 September 2026. Any signed-in account can create a Server or join one, with voice and text channels inside. The old /clubs address now opens /servers.",
      },
    ],
  },
  {
    id: "chats-and-friends",
    title: "Chats and Friends",
    items: [
      {
        id: "add-someone",
        question: "How do I add someone from Chats?",
        answer:
          "Choose Add Friend at the top of Chats. It opens Friends, where adding a new person is kept separate from searching the friends you already have.",
      },
      {
        id: "full-screen-media",
        question: "Can I open a private photo or video full screen?",
        answer:
          "Yes. A photo or video someone sends you opens full screen, shows when it is still loading and lets you try again if it fails. How quickly it arrives depends on its size, your device and your network.",
      },
      {
        id: "gifs",
        question: "Can I use GIFs yet?",
        answer:
          "Yes. The composer offers 16 original YO Voice GIF animations that you can send in private Chats. They are a first-party catalogue; no third-party GIF provider is connected.",
      },
      {
        id: "calls",
        question: "Are private voice and video calls guaranteed to be smooth?",
        answer:
          "No. Calls are still being checked on real devices, and their quality depends on the devices, permissions and network on both sides, so we do not promise flawless or zero-latency calling.",
      },
    ],
  },
  {
    id: "staying-safe",
    title: "Staying safe",
    items: [
      {
        id: "who-can-message",
        question: "Who can send me messages?",
        answer:
          "You choose in Settings, under Who can message you: everyone, people you follow, friends only or nobody. A new account starts with everyone.",
        links: [{ href: "/safety", label: "See what each choice does" }],
      },
      {
        id: "block-someone",
        question: "How do I block someone?",
        answer:
          "Open their profile and choose Block user. They are removed as a friend and can't message you, follow you or send you requests. You can unblock them any time from Blocked users.",
      },
      {
        id: "report-abuse",
        question: "How do I report abuse?",
        answer:
          "Use the report or block controls available in the relevant profile or content view, and email safety@yovoice.app if you need further help.",
        links: [{ href: "/safety#report", label: "What to put in a report" }],
      },
    ],
  },
  {
    id: "account-and-privacy",
    title: "Account and privacy",
    items: [
      {
        id: "delete-account",
        question: "Can I delete my account?",
        answer: SELF_SERVICE_DELETION_LIVE
          ? "Yes, yourself. In the app open Settings, then Account, then Delete account; on this website sign in and open yovoice.app/account/delete. Both confirm your password first, and deletion is permanent. An account created with Google or Apple sign-in is deleted from the app or by writing to privacy@yovoice.app. yovoice.app/delete-account lists what is removed, the short list we keep and the reason for each entry."
          : "Yes, by email — there is no self-service account deletion in the app yet. Email privacy@yovoice.app with the subject \"Delete my YO Voice account\"; the Delete account screen in the app's Settings offers that email for you. support@yovoice.app also reaches a person. We may need to verify your identity. Deletion automatically removes your public profile, presence, public badges, member-directory entry and website-showcase consent; your private account record is kept and marked as deleted, and your messages, uploaded media and other content are removed by hand on your request. yovoice.app/delete-account and the Privacy Policy set out exactly what is deleted and what is retained.",
        links: [{ href: "/delete-account", label: "What is deleted, and what we keep" }],
      },
      {
        id: "sell-data",
        question: "Do you sell my data?",
        answer:
          "No. See our Privacy Policy for exactly what we collect and why.",
        links: [{ href: "/privacy", label: "Read the Privacy Policy" }],
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <>
      <PageHero
        bend="phrase"
        title="Questions and answers"
        description={
          <>
            Short answers about how YO Voice works, what is ready today and what is not. Can&apos;t find yours?{" "}
            <Link href="/contact" className="link-accent focus-ring rounded underline! underline-offset-4">Write to us</Link>.
          </>
        }
      />
      <FaqAccordion groups={groups} />
    </>
  );
}
