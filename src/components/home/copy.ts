/**
 * The words of the homepage that come in lists. Nothing here is a new
 * promise: every sentence repeats what /faq, /safety, /privacy, /terms and
 * the app already say.
 */

/** Your people, your rules: what is said large, and the small line under it. */
export const RULES = {
  people: { title: "Your people, not an audience.", body: "Talk with the friends, family or team you invite." },
  report: { title: "Report and block.", body: "Built into the app, for when someone crosses the line." },
  age: { title: "16 and over.", body: "YO Voice is for people aged 16 and over.", href: "/terms", action: "Terms" },
  leave: {
    title: "Leave whenever you like.",
    body: "Ask us to delete your account at any time. One page says what goes and what stays.",
    href: "/delete-account",
    action: "How to delete an account",
  },
  data: { title: "We do not sell your data.", body: "What we collect, and why, is written down.", href: "/privacy", action: "Privacy Policy" },
  ads: { title: "No ads.", body: "Nothing between you and your people." },
} as const;

/** Word for word the same as on /faq (tests/homepage.test.ts compares them). */
export const QUESTIONS = [
  {
    question: "Is YO Voice free?",
    answer:
      "Yes. Creating an account, using the web app, adding friends, starting private Chats and using Servers are free. A Free account can own up to 5 Servers, and everyone can join without a limit.",
  },
  {
    question: "Do I need to verify my email?",
    answer: "Yes. Verifying your email unlocks protected actions such as messaging. It is a short link sent after registration.",
  },
  {
    question: "What are the five Server types?",
    answer:
      "Friends begins with close-group voice and text; Community is shaped for shared interests and events; Podcast brings hosts, guests and audience questions together; Family focuses on private plans and memories; Company points toward team channels, meetings and collaboration tools.",
  },
  {
    question: "Can I use GIFs yet?",
    answer:
      "Yes. The composer offers 16 original YO Voice GIF animations that you can send in private Chats. They are a first-party catalogue; no third-party GIF provider is connected.",
  },
  {
    question: "How do I report abuse?",
    answer: "Use the report or block controls available in the relevant profile or content view, and email safety@yovoice.app if you need further help.",
  },
  {
    question: "Do you sell my data?",
    answer: "No. See our Privacy Policy for exactly what we collect and why.",
  },
] as const;

/**
 * The five kinds of Server, each a colour field of its own. The words come
 * from src/content/server-templates.ts; the colours are the ones /servers
 * uses, the violet lifted until ink reads on it (4.5:1).
 */
export const SERVER_FIELDS = {
  friends: "#5ce1e6",
  community: "#c77dff",
  podcast: "#ff7a86",
  family: "#34e38a",
  company: "#62c1ff",
} as const;
