import { FirebaseError } from "firebase/app";
import { httpsCallable } from "firebase/functions";

import { getFirebaseFunctions } from "@/lib/firebase/functions";
import { parseCapabilities, type StaffCapabilities } from "@/lib/admin/capabilities";
import {
  MAX_MODERATOR_NOTE_LENGTH,
  type ReportAction,
  type ReportResolution,
} from "@/lib/admin/reports";

/**
 * Typed calls to the Cloud Functions the console uses. Every one of them
 * re-checks the caller's role on the server; the shapes mirror the app
 * repo (functions/staff, functions/admin, functions/moderation).
 */

export async function call<Req, Res>(name: string, data: Req): Promise<Res> {
  const fn = httpsCallable<Req, Res>(getFirebaseFunctions(), name);
  const result = await fn(data);
  return result.data;
}

/** A Polish sentence for a failed call; never shows a raw stack. */
export function adminErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    const code = error.code.replace(/^functions\//, "");
    switch (code) {
      case "permission-denied":
        return "Twoja rola nie pozwala na tę akcję. Jeśli rola się zmieniła, odśwież sesję.";
      case "unauthenticated":
        return "Sesja wygasła. Zaloguj się ponownie.";
      case "aborted":
        return "Ktoś inny właśnie się tym zajmuje. Odśwież i spróbuj ponownie.";
      case "failed-precondition":
        return error.message || "Ten stan już się zmienił. Odśwież widok.";
      case "not-found":
        return "Nie znaleziono. Mogło zostać usunięte.";
      case "invalid-argument":
        return error.message || "Sprawdź wpisane dane.";
      case "resource-exhausted":
        return "Za dużo prób naraz. Odczekaj chwilę.";
      case "unavailable":
      case "deadline-exceeded":
        return "Serwer nie odpowiada. Sprawdź połączenie i spróbuj ponownie.";
      default:
        return error.message || "Coś poszło nie tak. Spróbuj ponownie.";
    }
  }
  return "Coś poszło nie tak. Spróbuj ponownie.";
}

// ---------------------------------------------------------------- staff

export async function fetchMyCapabilities(): Promise<StaffCapabilities | null> {
  return parseCapabilities(await call<Record<string, never>, unknown>("getMyStaffCapabilities", {}));
}

export type OverviewAuditRow = {
  id: string;
  action: string;
  actorId: string | null;
  actorRole: string | null;
  targetType: string | null;
  targetId: string | null;
  details: {
    reason?: string | null;
    role?: string | null;
    previousRole?: string | null;
    durationHours?: number | null;
  };
  createdAt: string | null;
};

export type StaffOverview = {
  counts: {
    totalUsers: number;
    activeRooms: number;
    openReports: number;
    restrictedAccounts: number;
    staffMembers: number;
    vipUsers: number;
    securityAlerts: number;
  };
  latestOpenReports: {
    id: string;
    targetType: string | null;
    reason: string | null;
    status: string;
    createdAt: string | null;
  }[];
  activeRooms: {
    id: string;
    name: string;
    experience: string | null;
    hostName: string;
    participantCount: number;
    createdAt: string | null;
  }[];
  recentSanctions: OverviewAuditRow[];
  recentRoleChanges: OverviewAuditRow[];
  securityAlerts: OverviewAuditRow[];
};

/** Owner only (requireProtectedOwner). */
export function fetchStaffOverview(): Promise<StaffOverview> {
  return call<Record<string, never>, StaffOverview>("getStaffOverview", {});
}

// ---------------------------------------------------------------- reports

export function moderateReport(input: {
  reportId: string;
  action: ReportAction;
  requestId: string;
  resolution?: ReportResolution;
  note?: string;
}): Promise<{ status: string; contentRemoved?: boolean; replayed?: boolean }> {
  const note = (input.note ?? "").trim().slice(0, MAX_MODERATOR_NOTE_LENGTH);
  return call("moderateReport", {
    reportId: input.reportId,
    action: input.action,
    requestId: input.requestId,
    ...(input.resolution ? { resolution: input.resolution } : {}),
    ...(note ? { moderatorNote: note } : {}),
  });
}

export type ReportHistoryEvent = {
  id: string;
  kind: string;
  action: string;
  actorName: string | null;
  actorRole: string | null;
  previousStatus: string | null;
  newStatus: string | null;
  resolution: string | null;
  note: string | null;
  contentRemoved: boolean;
  createdAt: string | null;
};

/** Any active staff (requireActiveStaff). */
export function fetchReportHistory(
  reportId: string,
): Promise<{ events: ReportHistoryEvent[]; hasMore: boolean }> {
  return call("listReportAuditTrail", { reportId, limit: 10 });
}

// ---------------------------------------------------------------- sanctions

/** warn and communicationMute, capped server-side by the caller's tier. */
export function applySanction(input: {
  action: "warn" | "communicationMute" | "liftMute";
  uid: string;
  reason: string;
  durationHours?: number;
}): Promise<{ outcome?: string }> {
  return call("applySanction", {
    action: input.action,
    uid: input.uid,
    reason: input.reason.trim(),
    ...(input.durationHours !== undefined ? { durationHours: input.durationHours } : {}),
  });
}

/** Suspension (durationHours > 0), permanent ban (0, owner only) or lift. */
export function setUserBan(input: {
  uid: string;
  banned: boolean;
  reason: string;
  durationHours?: number;
}): Promise<Record<string, unknown>> {
  return call("setUserBan", {
    uid: input.uid,
    banned: input.banned,
    reason: input.reason.trim(),
    ...(input.banned ? { durationHours: input.durationHours ?? 0 } : {}),
  });
}

// ---------------------------------------------------------------- users (owner)

export type DirectoryUser = {
  uid: string;
  displayName: string;
  username: string;
  staffRole: string;
  isVip: boolean;
  banned: boolean;
  restricted: boolean;
  createdAt: string | null;
};

export type DirectoryFilter = "all" | "staff" | "restricted" | "banned";

/** Owner only. An empty query browses the newest accounts. */
export async function searchUsers(input: {
  query: string;
  filter: DirectoryFilter;
  cursor?: string | null;
}): Promise<{ users: DirectoryUser[]; nextCursor: string | null }> {
  const data = await call<
    { query: string; filter: string; limit: number; cursor?: string },
    { users?: Record<string, unknown>[]; nextCursor?: string | null }
  >("searchUserDirectory", {
    query: input.query.trim(),
    filter: input.filter,
    limit: 25,
    ...(input.cursor ? { cursor: input.cursor } : {}),
  });
  const users = (data.users ?? []).map((row) => ({
    uid: String(row.uid ?? ""),
    displayName: String(row.displayName ?? ""),
    username: String(row.username ?? ""),
    staffRole: typeof row.staffRole === "string" ? row.staffRole : "user",
    isVip: row.isVip === true,
    banned: row.banned === true,
    restricted: row.restricted === true,
    createdAt: typeof row.createdAt === "string" ? row.createdAt : null,
  }));
  return { users: users.filter((u) => u.uid), nextCursor: data.nextCursor ?? null };
}

export type UserRoleRecord = {
  uid: string;
  email: string | null;
  displayName: string | null;
  username: string | null;
  role: string;
  banned: boolean;
};

/** Owner only: the authoritative role, read again before any change. */
export function fetchUserRole(uid: string): Promise<UserRoleRecord> {
  return call("getUserRole", { uid });
}

/** Owner only. expectedRole makes the server refuse a stale change. */
export function assignUserRole(input: {
  uid: string;
  role: string;
  reason: string;
  expectedRole: string;
}): Promise<Record<string, unknown>> {
  return call("assignUserRole", { ...input, reason: input.reason.trim() });
}

// ---------------------------------------------------------------- audit (owner)

export type AuditLog = {
  id: string;
  category: string;
  action: string;
  actor: { uid: string | null; role: string | null };
  target: { type: string | null; id: string | null; name: string | null };
  details: Record<string, unknown>;
  createdAt: string | null;
};

export async function fetchAuditLogs(input: {
  search?: string;
  action?: string;
  cursorId?: string | null;
}): Promise<{ logs: AuditLog[]; nextCursorId: string | null }> {
  const data = await call<
    Record<string, unknown>,
    { logs?: Record<string, unknown>[]; nextCursorId?: string | null }
  >("listAdminAuditLogs", {
    limit: 30,
    ...(input.search?.trim() ? { search: input.search.trim() } : {}),
    ...(input.action ? { action: input.action } : {}),
    ...(input.cursorId ? { cursorId: input.cursorId } : {}),
  });
  const logs = (data.logs ?? []).map((row) => {
    const actor = (row.actor ?? {}) as Record<string, unknown>;
    const target = (row.target ?? {}) as Record<string, unknown>;
    return {
      id: String(row.id ?? ""),
      category: String(row.category ?? "general"),
      action: String(row.action ?? "unknown"),
      // The function also returns e-mail addresses; the console never shows
      // them in a list, so they are dropped here.
      actor: {
        uid: typeof actor.uid === "string" ? actor.uid : null,
        role: typeof actor.role === "string" ? actor.role : null,
      },
      target: {
        type: typeof target.type === "string" ? target.type : null,
        id: typeof target.id === "string" ? target.id : null,
        name: typeof target.name === "string" ? target.name : null,
      },
      details:
        row.details && typeof row.details === "object"
          ? (row.details as Record<string, unknown>)
          : {},
      createdAt: typeof row.createdAt === "string" ? row.createdAt : null,
    };
  });
  return { logs, nextCursorId: data.nextCursorId ?? null };
}
