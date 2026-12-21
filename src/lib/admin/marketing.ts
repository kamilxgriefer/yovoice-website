/**
 * The growth workspace of the console: the shapes the six marketing Cloud
 * Functions answer with (functions/marketing in the app repo, ADR-285) and
 * the pure helpers the views share. The calls themselves are in
 * marketing-api.ts; this file imports nothing, so it is tested as is.
 * Every answer is narrowed field by field: much of it is text the marketing
 * team or an outside program wrote, so it is treated as data to show, never
 * as markup or as a trusted shape.
 */

// ---------------------------------------------------------------- narrowing

type Raw = Record<string, unknown>;

const record = (value: unknown): Raw =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : {};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): string => (typeof value === "string" ? value : "");
const textOrNull = (value: unknown): string | null =>
  typeof value === "string" && value !== "" ? value : null;
const count = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
const numberOrNull = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

/** Only an https address becomes a link; anything else is shown as text. */
export function safeHttpsHref(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.toString() : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- failures

export type MarketingFailure = {
  message: string;
  /** The server's machine-readable reason, when it sent one. */
  reason: string | null;
};

const REASON_MESSAGES: Record<string, string> = {
  "recent-authentication-required":
    "Ta zmiana wymaga logowania z ostatnich 5 minut. Zaloguj się ponownie i powtórz ją.",
  "marketing-vault-not-configured":
    "Serwer nie ma jeszcze sekretu MARKETING_VAULT_KEY, więc nie może bezpiecznie zapisać klucza. Ustaw go przed wdrożeniem funkcji (docs/DEPLOYMENT.md).",
  "item-changed":
    "Zespół przysłał nowszą wersję tego elementu. Kolejka została odświeżona: przeczytaj ją jeszcze raz i zdecyduj ponownie.",
  "marketing-vault-unreadable":
    "Zapisanego klucza nie da się odczytać (sekret serwera się zmienił). Zapisz klucz ponownie w Integracjach.",
};

/**
 * A callable that fails without saying why answers with the bare word
 * "internal" (or "unknown"). That word is the server's, not a sentence for a
 * person, so the console says what to do instead.
 */
export const SERVER_FAULT_MESSAGE =
  "Serwer zgłosił błąd i nie podał przyczyny. Spróbuj ponownie za chwilę; jeśli to się powtarza, przyczyna jest w logach Cloud Functions.";

export function isBareServerFault(error: unknown): boolean {
  const code = String((error as { code?: unknown } | null)?.code ?? "").replace(/^functions\//, "");
  return code === "internal" || code === "unknown";
}

/** The machine-readable reason a callable attached to its error, if any. */
export function failureReason(error: unknown): string | null {
  return textOrNull(record((error as { details?: unknown } | null)?.details).reason);
}

/** The console's own sentence for a reason it knows; `null` for the rest. */
export const reasonMessage = (reason: string | null): string | null =>
  (reason && REASON_MESSAGES[reason]) || null;

export const needsFreshSignIn = (failure: MarketingFailure | null): boolean =>
  failure?.reason === "recent-authentication-required";

export const notConnected = (failure: MarketingFailure | null): boolean =>
  failure?.reason === "integration-not-connected";

// ---------------------------------------------------------------- growth

export type BoundedCount = { value: number; capped: boolean };

export type GrowthDay = { date: string; newAccounts: number; newServers: number };

export type GrowthDashboard = {
  computedAt: string | null;
  accounts: number;
  newAccounts: { day: number; week: number; month: number };
  activeServers: number;
  newServers: { week: number; month: number };
  serverHosts: BoundedCount;
  talkingNow: BoundedCount;
  showcaseConsents: number;
  serverShowcases: number;
  daily: GrowthDay[];
};

const bounded = (value: unknown): BoundedCount => {
  const raw = record(value);
  return { value: count(raw.value), capped: raw.capped === true };
};

export function parseGrowthDashboard(value: unknown): GrowthDashboard {
  const raw = record(value);
  const newAccounts = record(raw.newAccounts);
  const newServers = record(raw.newServers);
  return {
    computedAt: textOrNull(raw.computedAt),
    accounts: count(raw.accounts),
    newAccounts: {
      day: count(newAccounts.day),
      week: count(newAccounts.week),
      month: count(newAccounts.month),
    },
    activeServers: count(raw.activeServers),
    newServers: { week: count(newServers.week), month: count(newServers.month) },
    serverHosts: bounded(raw.serverHosts),
    talkingNow: bounded(raw.talkingNow),
    showcaseConsents: count(raw.showcaseConsents),
    serverShowcases: count(raw.serverShowcases),
    daily: list(raw.daily)
      .map((entry) => {
        const day = record(entry);
        return {
          date: text(day.date),
          newAccounts: count(day.newAccounts),
          newServers: count(day.newServers),
        };
      })
      .filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day.date)),
  };
}

/** "1 240" for a count; "2000+" when the server stopped counting there. */
export function formatCount(value: number): string {
  return new Intl.NumberFormat("pl-PL").format(value);
}

export function formatBounded(value: BoundedCount): string {
  return value.capped ? `${formatCount(value.value)}+` : formatCount(value.value);
}

/**
 * The vertical scale of the daily chart: a round top value and the grid
 * lines under it. An all-zero fortnight still gets a scale of 1, so the
 * chart draws an empty frame instead of dividing by zero.
 */
export function chartScale(days: GrowthDay[]): { top: number; ticks: number[] } {
  const highest = Math.max(0, ...days.flatMap((day) => [day.newAccounts, day.newServers]));
  if (highest <= 4) {
    const top = Math.max(1, highest);
    return { top, ticks: Array.from({ length: top + 1 }, (_, index) => index) };
  }
  // Whole steps only (1, 2, 5, 10, 20, 50, …): these are counts of accounts.
  // The smallest such step that needs at most four intervals.
  let step = Number.POSITIVE_INFINITY;
  for (let power = 1; power <= 1e12 && step === Number.POSITIVE_INFINITY; power *= 10) {
    for (const factor of [1, 2, 5]) {
      if (highest / (factor * power) <= 4) {
        step = factor * power;
        break;
      }
    }
  }
  if (!Number.isFinite(step)) step = highest;
  const top = Math.ceil(highest / step) * step;
  const ticks: number[] = [];
  for (let tick = 0; tick <= top; tick += step) ticks.push(tick);
  return { top, ticks };
}

/** "21.12" from "2026-12-21" (the day is a UTC day, shown as written). */
export function shortDay(date: string): string {
  const [, month, day] = date.split("-");
  return day && month ? `${day}.${month}` : date;
}

// ---------------------------------------------------------------- integrations

export type IntegrationId = "postiz" | "brevo" | "telegram" | "calcom" | "claudeCode";

export const INTEGRATION_IDS: readonly IntegrationId[] = [
  "postiz",
  "brevo",
  "telegram",
  "calcom",
  "claudeCode",
];

export type Integration = {
  provider: IntegrationId;
  connected: boolean;
  config: Record<string, string>;
  /** Last characters of the stored key; the server sends it to the owner only. */
  keyHint: string | null;
  updatedAt: string | null;
  lastCheck: { ok: boolean; at: string | null; summary: string | null } | null;
};

export function parseIntegrations(value: unknown): Integration[] {
  const rows = list(record(value).integrations).map(record);
  return INTEGRATION_IDS.map((provider) => {
    const row = rows.find((candidate) => candidate.provider === provider) ?? {};
    const config: Record<string, string> = {};
    for (const [key, entry] of Object.entries(record(row.config))) {
      if (typeof entry === "string") config[key] = entry;
    }
    const lastCheck = row.lastCheck ? record(row.lastCheck) : null;
    return {
      provider,
      connected: row.connected === true,
      config,
      keyHint: textOrNull(row.keyHint),
      updatedAt: textOrNull(row.updatedAt),
      lastCheck: lastCheck
        ? { ok: lastCheck.ok === true, at: textOrNull(lastCheck.at), summary: textOrNull(lastCheck.summary) }
        : null,
    };
  });
}

// ---------------------------------------------------------------- social (Postiz)

/** Platforms the server lets the owner connect from the console, in the order shown. */
export const CONNECT_PLATFORMS: readonly { identifier: string; label: string }[] = [
  { identifier: "tiktok", label: "TikTok" },
  { identifier: "instagram-standalone", label: "Instagram" },
  { identifier: "youtube", label: "YouTube" },
  { identifier: "x", label: "X" },
  { identifier: "reddit", label: "Reddit" },
  { identifier: "threads", label: "Threads" },
  { identifier: "bluesky", label: "Bluesky" },
  { identifier: "facebook", label: "Facebook" },
  { identifier: "linkedin", label: "LinkedIn" },
];

const PLATFORM_LABELS: Record<string, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  "instagram-standalone": "Instagram",
  youtube: "YouTube",
  x: "X",
  reddit: "Reddit",
  threads: "Threads",
  bluesky: "Bluesky",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  "linkedin-page": "LinkedIn (strona)",
  email: "E-mail",
  other: "Inne",
};

export function platformLabel(identifier: string | null | undefined): string {
  if (!identifier) return "Kanał";
  return PLATFORM_LABELS[identifier] ?? identifier;
}

export type SocialChannel = {
  id: string;
  name: string;
  identifier: string;
  profile: string | null;
  disabled: boolean;
};

export type SocialPost = {
  id: string;
  content: string;
  publishDate: string | null;
  /** Postiz's own word: QUEUE, DRAFT, PUBLISHED or ERROR. */
  state: string;
  releaseUrl: string | null;
  error: string | null;
  channel: { id: string | null; identifier: string | null; name: string | null };
};

export type SocialOverview = {
  channels: SocialChannel[];
  posts: SocialPost[];
  startDate: string | null;
  endDate: string | null;
};

export function parseSocialOverview(value: unknown): SocialOverview {
  const raw = record(value);
  return {
    channels: list(raw.channels)
      .map(record)
      .map((row) => ({
        id: text(row.id),
        name: text(row.name),
        identifier: text(row.identifier),
        profile: textOrNull(row.profile),
        disabled: row.disabled === true,
      }))
      .filter((row) => row.id),
    posts: list(raw.posts)
      .map(record)
      .map((row) => {
        const channel = record(row.channel);
        return {
          id: text(row.id),
          content: text(row.content),
          publishDate: textOrNull(row.publishDate),
          state: text(row.state).toUpperCase() || "QUEUE",
          releaseUrl: safeHttpsHref(row.releaseUrl),
          error: textOrNull(row.error),
          channel: {
            id: textOrNull(channel.id),
            identifier: textOrNull(channel.identifier),
            name: textOrNull(channel.name),
          },
        };
      })
      .filter((row) => row.id),
    startDate: textOrNull(raw.startDate),
    endDate: textOrNull(raw.endDate),
  };
}

export type PostState = { label: string; tone: "neutral" | "info" | "success" | "danger" };

export function postState(state: string): PostState {
  switch (state) {
    case "PUBLISHED":
      return { label: "Opublikowany", tone: "success" };
    case "DRAFT":
      return { label: "Szkic", tone: "neutral" };
    case "ERROR":
      return { label: "Błąd publikacji", tone: "danger" };
    default:
      return { label: "Zaplanowany", tone: "info" };
  }
}

/** Scheduling, pulling back and deleting are offered only before publication. */
export const isUnpublished = (post: SocialPost): boolean => post.state !== "PUBLISHED";

export type PostDay = { day: string; posts: SocialPost[] };

/** Posts grouped by local calendar day, oldest day first; undated posts last. */
export function groupPostsByDay(posts: SocialPost[]): PostDay[] {
  const days = new Map<string, SocialPost[]>();
  for (const post of posts) {
    const date = post.publishDate ? new Date(post.publishDate) : null;
    const key =
      date && !Number.isNaN(date.getTime())
        ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
        : "";
    days.set(key, [...(days.get(key) ?? []), post]);
  }
  return [...days.entries()]
    .sort(([a], [b]) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b)))
    .map(([day, dayPosts]) => ({
      day,
      posts: dayPosts.sort((a, b) => (a.publishDate ?? "").localeCompare(b.publishDate ?? "")),
    }));
}

export type ChannelMetric = {
  label: string;
  total: number | null;
  percentageChange: number | null;
  average: boolean;
};

export function parseChannelMetrics(value: unknown): ChannelMetric[] {
  return list(record(value).metrics)
    .map(record)
    .map((metric) => ({
      label: text(metric.label),
      total: numberOrNull(metric.total),
      percentageChange: numberOrNull(metric.percentageChange),
      average: metric.average === true,
    }))
    .filter((metric) => metric.label);
}

export const MAX_DRAFT_LENGTH = 5000;

// ---------------------------------------------------------------- e-mail (Brevo)

export type EmailOverview = {
  plan: { type: string | null; credits: number | null; creditsType: string | null }[];
  contacts: number | null;
  lists: { id: number | null; name: string; subscribers: number | null }[];
  campaigns: {
    id: number | null;
    name: string;
    subject: string | null;
    sentAt: string | null;
    delivered: number | null;
    uniqueViews: number | null;
    uniqueClicks: number | null;
    unsubscriptions: number | null;
  }[];
};

export function parseEmailOverview(value: unknown): EmailOverview {
  const raw = record(value);
  return {
    plan: list(raw.plan)
      .map(record)
      .map((plan) => ({
        type: textOrNull(plan.type),
        credits: numberOrNull(plan.credits),
        creditsType: textOrNull(plan.creditsType),
      })),
    contacts: numberOrNull(raw.contacts),
    lists: list(raw.lists)
      .map(record)
      .map((row) => ({
        id: numberOrNull(row.id),
        name: text(row.name),
        subscribers: numberOrNull(row.subscribers),
      })),
    campaigns: list(raw.campaigns)
      .map(record)
      .map((row) => ({
        id: numberOrNull(row.id),
        name: text(row.name),
        subject: textOrNull(row.subject),
        sentAt: textOrNull(row.sentAt),
        delivered: numberOrNull(row.delivered),
        uniqueViews: numberOrNull(row.uniqueViews),
        uniqueClicks: numberOrNull(row.uniqueClicks),
        unsubscriptions: numberOrNull(row.unsubscriptions),
      })),
  };
}

/** "42%" of delivered, or a dash when either number is missing. */
export function shareOfDelivered(part: number | null, delivered: number | null): string {
  if (part === null || delivered === null || delivered <= 0) return "—";
  return `${Math.round((part / delivered) * 100)}%`;
}

// ---------------------------------------------------------------- the team's workspace

export type Decision = "approve" | "revise" | "reject";

export type QueueItem = {
  itemId: number;
  type: string;
  status: string;
  channel: string;
  title: string;
  pillar: string | null;
  agent: string | null;
  scheduledFor: string | null;
  publishedUrl: string | null;
  preview: string | null;
  teamUpdatedAt: string | null;
  /**
   * The team's mark for this exact version of the item (text, title, channel,
   * date, files). It goes back with the decision, so an approval can never land
   * on a version the owner did not have on screen. `null` from an older team.
   */
  version: string | null;
  panelDecision: { decision: string; note: string | null; at: string | null } | null;
};

export type Creator = {
  name: string;
  platform: string;
  url: string | null;
  stage: string;
  fitScore: number | null;
  nextStep: string | null;
  nextDate: string | null;
};

export type Workspace = {
  /** `null`: the team has never synchronised with the console. */
  syncedAt: string | null;
  items: QueueItem[];
  claims: { markdown: string; updatedAt: string | null } | null;
  creators: { byStage: Record<string, number>; list: Creator[] };
  interrupts: { id: number | null; kind: string; summary: string; channel: string | null; blocking: boolean; createdAt: string | null }[];
  runs: { at: string | null; agent: string; summary: string }[];
  metrics: { day: string; channel: string; name: string; value: number; source: string }[];
};

export function parseWorkspace(value: unknown): Workspace {
  const raw = record(value);
  const creators = record(raw.creators);
  const byStage: Record<string, number> = {};
  for (const [stage, amount] of Object.entries(record(creators.byStage))) {
    if (typeof amount === "number" && Number.isFinite(amount)) byStage[stage] = amount;
  }
  const claims = raw.claims ? record(raw.claims) : null;
  return {
    syncedAt: textOrNull(raw.syncedAt),
    items: list(raw.items)
      .map(record)
      .map((row) => {
        const decision = row.panelDecision ? record(row.panelDecision) : null;
        return {
          itemId: typeof row.itemId === "number" ? row.itemId : 0,
          type: text(row.type) || "other",
          status: text(row.status) || "drafted",
          channel: text(row.channel) || "other",
          title: text(row.title),
          pillar: textOrNull(row.pillar),
          agent: textOrNull(row.agent),
          scheduledFor: textOrNull(row.scheduledFor),
          publishedUrl: safeHttpsHref(row.publishedUrl),
          preview: textOrNull(row.preview),
          teamUpdatedAt: textOrNull(row.teamUpdatedAt),
          version: textOrNull(row.version),
          panelDecision: decision
            ? { decision: text(decision.decision), note: textOrNull(decision.note), at: textOrNull(decision.at) }
            : null,
        };
      })
      .filter((row) => Number.isSafeInteger(row.itemId) && row.itemId > 0),
    claims: claims ? { markdown: text(claims.markdown), updatedAt: textOrNull(claims.updatedAt) } : null,
    creators: {
      byStage,
      list: list(creators.list)
        .map(record)
        .map((row) => ({
          name: text(row.name),
          platform: text(row.platform),
          url: safeHttpsHref(row.url),
          stage: text(row.stage),
          fitScore: numberOrNull(row.fitScore),
          nextStep: textOrNull(row.nextStep),
          nextDate: textOrNull(row.nextDate),
        })),
    },
    interrupts: list(raw.interrupts)
      .map(record)
      .map((row) => ({
        id: numberOrNull(row.id),
        kind: text(row.kind) || "other",
        summary: text(row.summary),
        channel: textOrNull(row.channel),
        blocking: row.blocking === true,
        createdAt: textOrNull(row.createdAt),
      })),
    runs: list(raw.runs)
      .map(record)
      .map((row) => ({ at: textOrNull(row.at), agent: text(row.agent), summary: text(row.summary) })),
    metrics: list(raw.metrics)
      .map(record)
      .map((row) => ({
        day: text(row.day),
        channel: text(row.channel),
        name: text(row.name),
        value: numberOrNull(row.value) ?? 0,
        source: text(row.source),
      }))
      .filter((row) => row.day),
  };
}

export const MAX_DECISION_NOTE_LENGTH = 500;

/** Why a decision cannot be sent yet, or `null` when it can. */
export function decisionProblem(decision: Decision, note: string): string | null {
  if (decision !== "approve" && !note.trim()) {
    return decision === "revise" ? "Napisz, co zespół ma poprawić." : "Napisz, dlaczego odrzucasz.";
  }
  return null;
}

const ITEM_STATUS: Record<string, { label: string; tone: "neutral" | "info" | "success" | "warning" | "danger" }> = {
  drafted: { label: "Szkic zespołu", tone: "neutral" },
  pending: { label: "Czeka na decyzję właściciela", tone: "warning" },
  approved: { label: "Zatwierdzone", tone: "success" },
  scheduled: { label: "Zaplanowane", tone: "info" },
  published: { label: "Opublikowane", tone: "success" },
  rejected: { label: "Odrzucone", tone: "danger" },
  archived: { label: "W archiwum", tone: "neutral" },
};

export function itemStatus(status: string) {
  return ITEM_STATUS[status] ?? { label: status, tone: "neutral" as const };
}

const ITEM_TYPES: Record<string, string> = {
  post: "Post",
  video: "Wideo",
  carousel: "Karuzela",
  thread: "Wątek",
  email: "E-mail",
  reply: "Odpowiedź",
  outreach: "Wiadomość do twórcy",
  article: "Artykuł",
  page: "Strona",
  other: "Inne",
};

export const itemTypeLabel = (type: string): string => ITEM_TYPES[type] ?? type;

const DECISION_LABELS: Record<string, string> = {
  approve: "Zatwierdzone",
  revise: "Do poprawy",
  reject: "Odrzucone",
};

export const decisionLabel = (decision: string): string => DECISION_LABELS[decision] ?? decision;

/**
 * An item waits for the owner when the team marked it `pending` and no
 * decision made in the console is still on its way to the team.
 */
export const awaitsDecision = (item: QueueItem): boolean =>
  item.status === "pending" && item.panelDecision === null;

/** Waiting items first (oldest first, so nothing is starved), then the rest as the server ordered them. */
export function orderQueue(items: QueueItem[]): QueueItem[] {
  const waiting = items
    .filter(awaitsDecision)
    .sort((a, b) => (a.teamUpdatedAt ?? "").localeCompare(b.teamUpdatedAt ?? ""));
  return [...waiting, ...items.filter((item) => !awaitsDecision(item))];
}

/** The creator pipeline in the order a creator moves through it. */
export const CREATOR_STAGES: readonly { id: string; label: string }[] = [
  { id: "found", label: "Znalezieni" },
  { id: "scored", label: "Ocenieni" },
  { id: "drafted", label: "Wiadomość gotowa" },
  { id: "contacted", label: "Po kontakcie" },
  { id: "replied", label: "Odpowiedzieli" },
  { id: "call", label: "Rozmowa" },
  { id: "onboarded", label: "Współpracują" },
  { id: "declined", label: "Odmówili" },
  { id: "do-not-contact", label: "Nie kontaktować" },
];

export const creatorStageLabel = (stage: string): string =>
  CREATOR_STAGES.find((entry) => entry.id === stage)?.label ?? stage;

// ---------------------------------------------------------------- the claims register

export type MarkdownBlock =
  | { kind: "heading"; level: 1 | 2 | 3; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "table"; header: string[]; rows: string[][] };

const tableCells = (line: string): string[] =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());

/** Emphasis and code marks are dropped; the words stay. Nothing becomes markup. */
const plain = (value: string): string =>
  value
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|\*|_|`)/g, "")
    .trim();

/**
 * The team's claims register is a Markdown file. The console shows its
 * headings, paragraphs, lists and tables as ordinary elements and nothing
 * else: no HTML, no links, no images, so text written outside the console
 * cannot inject anything into it.
 */
export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length > 0) blocks.push({ kind: "paragraph", text: plain(paragraph.join(" ")) });
    paragraph = [];
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();
    if (!trimmed) {
      flush();
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed);
    if (heading) {
      flush();
      blocks.push({ kind: "heading", level: Math.min(3, heading[1].length) as 1 | 2 | 3, text: plain(heading[2]) });
      continue;
    }
    const isSeparator = (value: string | undefined) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(value ?? "");
    if (trimmed.includes("|") && isSeparator(lines[index + 1])) {
      flush();
      const header = tableCells(trimmed).map(plain);
      const rows: string[][] = [];
      index += 2;
      while (index < lines.length && lines[index].trim().includes("|")) {
        const cells = tableCells(lines[index]).map(plain);
        rows.push(header.map((_, column) => cells[column] ?? ""));
        index += 1;
      }
      index -= 1;
      blocks.push({ kind: "table", header, rows });
      continue;
    }
    const item = /^(?:[-*+]|\d+[.)])\s+(.*)$/.exec(trimmed);
    if (item) {
      flush();
      const last = blocks[blocks.length - 1];
      if (last?.kind === "list") last.items.push(plain(item[1]));
      else blocks.push({ kind: "list", items: [plain(item[1])] });
      continue;
    }
    paragraph.push(trimmed);
  }
  flush();
  return blocks;
}
