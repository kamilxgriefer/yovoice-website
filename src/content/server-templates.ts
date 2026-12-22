/**
 * What the site says about Servers. Servers have been open to every signed-in
 * account since 2026-09-16 (app ADR-197: appConfig/serversV1 callableAccess
 * "all"); Podcast recording is still switched off.
 *
 * `channels` is the complete seeded set of the app's own template, in the
 * app's order and with its English names (yovoice:
 * functions/servers/templates.js). `tools` is what a member can do there
 * today, never a plan; `limit` is the one thing people would expect and
 * cannot do yet. `serverLaunchPolicy` is data: pages show what they need.
 */
export const serverLaunchPolicy = {
  stage: "Internal testing · open to every signed-in account",
  backendStage: "Open to every signed-in account",
  freeOwnedServers: 5,
  premiumOwnedServers: 30,
  unlimitedServerJoins: true,
  familyOwnerLimit: 1,
  preservesExistingEntitlements: true,
} as const;

/** How the app draws a channel; the icon beside its name follows this. */
export type ServerChannelKind = "text" | "voice" | "stage" | "plan" | "notice" | "album" | "list" | "board" | "files" | "restricted";

export const serverTemplates = [
  {
    id: "friends",
    name: "Friends",
    short: "Your inner circle",
    headline: "Good company. No agenda.",
    description: "The group chat, with a voice. Drop into the Lounge, make a plan, or just keep each other company.",
    space: "Crew",
    channel: "Lounge",
    privacy: "Invite-only, never public",
    channels: ["general", "memes", "Lounge", "Gaming", "Events", "Rules"],
    tools: ["Talk in the Lounge or in Gaming", "Write in general and memes", "Plan an evening and see how many are coming"],
    limit: null,
    scene: "A Friends Server with two voice channels, two text channels, events and rules.",
    note: "Same people. A place to come back to.",
  },
  {
    id: "community",
    name: "Community",
    short: "A shared passion",
    headline: "One topic. Many voices.",
    description: "For a book club, a game or a whole neighbourhood. Go live on the Stage and keep the talk going in between.",
    space: "Book club",
    channel: "LIVE Stage",
    privacy: "Public or invite-only: you choose",
    channels: ["Announcements", "Rules", "general", "Questions", "Lounge", "LIVE Stage", "Events"],
    tools: ["Go live on the Stage while members watch and write along", "Post announcements and give questions their own channel", "Let anyone join, or invite people yourself"],
    limit: null,
    scene: "A Community Server with a LIVE Stage, a Lounge, announcements, questions and events.",
    note: "A shared interest. A stronger connection.",
  },
  {
    id: "podcast",
    name: "Podcast",
    short: "A show with listeners",
    headline: "A little studio. A bigger story.",
    description: "Host a live audio show with guests on air and listeners who ask back.",
    space: "Late radio",
    channel: "LIVE Studio",
    privacy: "Public or invite-only: you choose",
    channels: ["LIVE Studio", "Episodes", "Program", "discussion", "Questions", "Announcements", "Rules"],
    tools: ["Go live in the Studio with your guests", "Take questions and see which ones get the most votes", "Put the next show on the Program, with reminders"],
    limit: "Shows are live only: episodes cannot be recorded yet.",
    scene: "A Podcast Server with a LIVE Studio, a program and listener questions. Episodes cannot be recorded yet.",
    note: "From the first question to the final thought.",
  },
  {
    id: "family",
    name: "Family",
    short: "A little closer",
    headline: "Together, even from a distance.",
    description: "A quiet corner only your family can enter. Catch up in the Lounge and keep plans where everyone finds them.",
    space: "Family",
    channel: "Lounge",
    privacy: "Invite-only, never public",
    channels: ["family", "Lounge", "Calendar", "Memories", "Shopping list"],
    tools: ["Share one calendar and one shopping list", "Keep Memories: a photo with a short voice note", "Say you are home, on your way or all good, in one tap"],
    limit: null,
    scene: "A private Family Server with a Lounge, a shared calendar, a shopping list and memories.",
    note: "Less catching up. More being there.",
  },
  {
    id: "company",
    name: "Company",
    short: "Work, with a human side",
    headline: "A team space. Not another tab.",
    description: "For a team that would rather talk than write another long message. Meet, sketch and keep the files beside the conversation.",
    space: "North studio",
    channel: "Meetings",
    privacy: "Invite-only, never public",
    channels: ["general", "Announcements", "team", "projects", "HR", "Management", "Meetings", "Whiteboard", "Files"],
    tools: ["Hold a meeting with the chat beside it", "Draw together on one whiteboard", "Keep HR and Management for the people you pick"],
    limit: null,
    scene: "A Company Server with team channels, meetings, a shared whiteboard, files and two restricted channels.",
    note: "Make room for the people behind the project.",
  },
] as const;

export type ServerTemplate = (typeof serverTemplates)[number];
export type ServerTemplateId = ServerTemplate["id"];

/** The kind of every seeded channel, by its English name. */
export const serverChannelKinds: Record<ServerTemplate["channels"][number], ServerChannelKind> = {
  general: "text",
  memes: "text",
  discussion: "text",
  family: "text",
  team: "text",
  projects: "text",
  Questions: "text",
  Lounge: "voice",
  Gaming: "voice",
  Meetings: "voice",
  "LIVE Stage": "stage",
  "LIVE Studio": "stage",
  Events: "plan",
  Program: "plan",
  Calendar: "plan",
  Announcements: "notice",
  Rules: "list",
  "Shopping list": "list",
  Episodes: "album",
  Memories: "album",
  Whiteboard: "board",
  Files: "files",
  HR: "restricted",
  Management: "restricted",
};

/** Roving focus for the preview tabs. No network or product action is taken. */
export function nextTemplateIndex(current: number, key: string): number {
  switch (key) {
    case "ArrowRight": return (current + 1) % serverTemplates.length;
    case "ArrowLeft": return (current - 1 + serverTemplates.length) % serverTemplates.length;
    case "Home": return 0;
    case "End": return serverTemplates.length - 1;
    default: return current;
  }
}
