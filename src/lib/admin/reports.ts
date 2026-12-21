/**
 * Abuse reports as the console reads and acts on them.
 *
 * Source of truth: the `reports` collection (read by active staff under the
 * Firestore rule isActiveStaff()) and the `moderateReport` Cloud Function,
 * the only path that changes a report (functions/moderation/reports.js in
 * the app repo). The transitions and resolution set below mirror that file.
 */

export type ReportStatus = "open" | "inReview" | "resolved" | "dismissed";

export const REPORT_STATUSES: ReportStatus[] = [
  "open",
  "inReview",
  "resolved",
  "dismissed",
];

export type ReportResolution =
  | "contentRemoved"
  | "warningIssued"
  | "noActionNeeded"
  | "notAViolation"
  | "duplicate"
  | "insufficientEvidence";

export type ReportAction =
  | "claim"
  | "release"
  | "resolve"
  | "removeAndResolve"
  | "dismiss";

export type Report = {
  id: string;
  status: ReportStatus;
  reason: string | null;
  targetType: string | null;
  targetId: string | null;
  reportedUserId: string | null;
  reporterId: string | null;
  assignedTo: string | null;
  note: string | null;
  targetTextSnapshot: string | null;
  targetMessageType: string | null;
  targetWasDeleted: boolean;
  contentRemoved: boolean;
  resolution: string | null;
  resolutionNote: string | null;
  createdAt: Date | null;
  resolvedAt: Date | null;
};

const STATUS_LABELS: Record<ReportStatus, string> = {
  open: "Otwarte",
  inReview: "W przeglądzie",
  resolved: "Rozwiązane",
  dismissed: "Odrzucone",
};

const REASON_LABELS: Record<string, string> = {
  spam: "Spam",
  harassment: "Nękanie",
  hate: "Mowa nienawiści",
  sexual: "Treści seksualne",
  violence: "Przemoc",
  selfHarm: "Samookaleczenie",
  impersonation: "Podszywanie się",
  childSafety: "Bezpieczeństwo dzieci",
  illegal: "Treści nielegalne",
  other: "Inne",
};

/** Target types from ReportTargetType (app) and functions/moderation. */
const TARGET_LABELS: Record<string, string> = {
  globalMessage: "Wiadomość na czacie ogólnym",
  serverMessage: "Wiadomość na serwerze",
  roomMessage: "Wiadomość na serwerze",
  clubMessage: "Wiadomość na serwerze",
  directMessage: "Wiadomość prywatna",
  dm: "Wiadomość prywatna",
  user: "Profil",
  account: "Konto",
  room: "Serwer",
  club: "Serwer",
  voiceMoment: "YO Moment",
  voiceMomentComment: "Komentarz do YO Momentu",
  reel: "Reel",
  reelComment: "Komentarz do Reela",
  page: "Strona",
  pagePost: "Post na stronie",
  pagePostComment: "Komentarz na stronie",
  gifAsset: "GIF",
};

const RESOLUTION_LABELS: Record<ReportResolution, string> = {
  contentRemoved: "Treść usunięta",
  warningIssued: "Ostrzeżenie wydane",
  noActionNeeded: "Bez dalszych działań",
  notAViolation: "To nie naruszenie",
  duplicate: "Duplikat",
  insufficientEvidence: "Za mało dowodów",
};

/** Resolutions offered for each closing action. The server accepts any of
 * the six for any closing action; these are the ones that make sense. */
export const RESOLVE_OPTIONS: ReportResolution[] = ["warningIssued", "noActionNeeded"];
export const DISMISS_OPTIONS: ReportResolution[] = [
  "notAViolation",
  "duplicate",
  "insufficientEvidence",
];

/** Mirrors URGENT_REPORT_REASONS in functions/moderation/urgent_report_alert.js. */
export const URGENT_REASONS = new Set(["childSafety", "selfHarm", "violence", "illegal"]);

export const MAX_MODERATOR_NOTE_LENGTH = 500;

export function statusLabel(status: string | null | undefined): string {
  return STATUS_LABELS[status as ReportStatus] ?? status ?? "—";
}

export function reasonLabel(reason: string | null | undefined): string {
  if (!reason) return "Bez powodu";
  return REASON_LABELS[reason] ?? reason;
}

export function targetLabel(targetType: string | null | undefined): string {
  if (!targetType) return "Nieznany cel";
  return TARGET_LABELS[targetType] ?? targetType;
}

export function resolutionLabel(resolution: string | null | undefined): string {
  if (!resolution) return "—";
  return RESOLUTION_LABELS[resolution as ReportResolution] ?? resolution;
}

export function isUrgent(reason: string | null | undefined): boolean {
  return typeof reason === "string" && URGENT_REASONS.has(reason);
}

/** Legal transitions, as in TRANSITIONS of functions/moderation/reports.js. */
const TRANSITIONS: Record<ReportAction, ReportStatus[]> = {
  claim: ["open"],
  release: ["inReview"],
  resolve: ["open", "inReview"],
  removeAndResolve: ["open", "inReview"],
  dismiss: ["open", "inReview"],
};

export type ReportActionState = {
  /** In review by someone else: the server answers "aborted". */
  lockedByOther: boolean;
  claim: boolean;
  release: boolean;
  resolve: boolean;
  removeAndResolve: boolean;
  dismiss: boolean;
};

export function reportActions(
  report: Pick<Report, "status" | "assignedTo">,
  viewer: { uid: string; handleReports: boolean; removeContent: boolean },
): ReportActionState {
  const lockedByOther =
    report.status === "inReview" &&
    report.assignedTo !== null &&
    report.assignedTo !== viewer.uid;
  const allowed = (action: ReportAction) =>
    viewer.handleReports &&
    !lockedByOther &&
    TRANSITIONS[action].includes(report.status);
  return {
    lockedByOther,
    claim: allowed("claim"),
    release: allowed("release"),
    resolve: allowed("resolve"),
    removeAndResolve: allowed("removeAndResolve") && viewer.removeContent,
    dismiss: allowed("dismiss"),
  };
}

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === "object") {
    const v = value as { toDate?: () => Date; seconds?: number; _seconds?: number };
    if (typeof v.toDate === "function") return v.toDate();
    const seconds = v.seconds ?? v._seconds;
    if (typeof seconds === "number") return new Date(seconds * 1000);
  }
  if (typeof value === "string" || typeof value === "number") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

const str = (v: unknown): string | null =>
  typeof v === "string" && v.trim().length > 0 ? v : null;

/** Builds a Report from a Firestore document's data. */
export function parseReport(id: string, data: Record<string, unknown>): Report {
  const status = REPORT_STATUSES.includes(data.status as ReportStatus)
    ? (data.status as ReportStatus)
    : "open"; // a report with no status is open, as on the server
  return {
    id,
    status,
    reason: str(data.reason),
    targetType: str(data.targetType),
    targetId: str(data.targetId),
    reportedUserId: str(data.reportedUserId),
    reporterId: str(data.reporterId),
    assignedTo: str(data.assignedTo),
    note: str(data.note),
    targetTextSnapshot: str(data.targetTextSnapshot),
    targetMessageType: str(data.targetMessageType),
    targetWasDeleted: data.targetWasDeleted === true,
    contentRemoved: data.contentRemoved === true,
    resolution: str(data.resolution),
    resolutionNote: str(data.resolutionNote),
    createdAt: toDate(data.createdAt),
    resolvedAt: toDate(data.resolvedAt),
  };
}

/** A fresh idempotency key for one moderation click (as the app does). */
export function newRequestId(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
