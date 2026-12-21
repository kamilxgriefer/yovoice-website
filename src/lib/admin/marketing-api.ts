import { adminErrorMessage, call } from "@/lib/admin/api";
import {
  MAX_DECISION_NOTE_LENGTH,
  SERVER_FAULT_MESSAGE,
  failureReason,
  isBareServerFault,
  parseChannelMetrics,
  parseEmailOverview,
  parseGrowthDashboard,
  parseIntegrations,
  parseSocialOverview,
  parseWorkspace,
  reasonMessage,
  safeHttpsHref,
  type ChannelMetric,
  type Decision,
  type EmailOverview,
  type GrowthDashboard,
  type Integration,
  type IntegrationId,
  type MarketingFailure,
  type SocialOverview,
  type Workspace,
} from "@/lib/admin/marketing";

/**
 * Calls to the six marketing Cloud Functions (ADR-285 in the app repo).
 * Each one checks the caller's role again on the server: a hidden button
 * here is convenience, never permission.
 */

/** Turns a failed call into a Polish sentence plus the server's reason. */
export function marketingFailure(error: unknown): MarketingFailure {
  const reason = failureReason(error);
  const message = reasonMessage(reason) ?? (isBareServerFault(error) ? SERVER_FAULT_MESSAGE : adminErrorMessage(error));
  return { message, reason };
}

// ---------------------------------------------------------------- growth

/** Owner or marketing. Counts only; no account or Server is named. */
export async function fetchGrowthDashboard(): Promise<GrowthDashboard> {
  return parseGrowthDashboard(await call<Record<string, never>, unknown>("getGrowthDashboardV1", {}));
}

// ---------------------------------------------------------------- integrations

/** Owner or marketing; key hints come back for the owner only. */
export async function fetchIntegrations(): Promise<Integration[]> {
  return parseIntegrations(await call("marketingIntegrationsV1", { action: "list" }));
}

/** Owner, sign-in within 5 minutes. The key is checked with the provider before it is stored. */
export function saveIntegration(
  provider: Exclude<IntegrationId, "claudeCode">,
  values: Record<string, string>,
): Promise<{ ok: boolean; summary?: string }> {
  return call("marketingIntegrationsV1", { action: "save", provider, values });
}

/** Owner only. */
export function checkIntegration(provider: IntegrationId): Promise<{ ok: boolean; summary?: string }> {
  return call("marketingIntegrationsV1", { action: "check", provider });
}

/** Owner, sign-in within 5 minutes. */
export function removeIntegration(provider: IntegrationId): Promise<{ ok: boolean }> {
  return call("marketingIntegrationsV1", { action: "remove", provider });
}

/** Owner, sign-in within 5 minutes. The token is returned once and never again. */
export async function createSyncToken(): Promise<string> {
  const answer = await call<{ action: string }, { token?: unknown }>("marketingIntegrationsV1", {
    action: "createSyncToken",
  });
  if (typeof answer?.token !== "string" || !answer.token) throw new Error("no token");
  return answer.token;
}

/** Owner only. */
export function sendTelegramTest(): Promise<{ ok: boolean }> {
  return call("marketingIntegrationsV1", { action: "telegramTest" });
}

// ---------------------------------------------------------------- social (Postiz)

/** Owner or marketing. Channels and the posts of the last week and next 30 days. */
export async function fetchSocialOverview(): Promise<SocialOverview> {
  return parseSocialOverview(await call("marketingSocialV1", { action: "overview" }));
}

export async function fetchChannelAnalytics(channelId: string, days: 7 | 30 | 90): Promise<ChannelMetric[]> {
  return parseChannelMetrics(await call("marketingSocialV1", { action: "analytics", channelId, days }));
}

/** Owner only. Postiz's own page for connecting one platform. */
export async function fetchConnectLink(identifier: string): Promise<string> {
  const answer = await call<Record<string, string>, { url?: unknown }>("marketingSocialV1", {
    action: "connectLink",
    identifier,
  });
  const url = safeHttpsHref(answer?.url);
  if (!url) throw new Error("no link");
  return url;
}

/** Owner or marketing. The server always creates a DRAFT; nothing is scheduled. */
export function createSocialDraft(input: {
  content: string;
  channelIds: string[];
  date: Date;
}): Promise<{ postIds?: string[] }> {
  return call("marketingSocialV1", {
    action: "createDraft",
    content: input.content.trim(),
    channelIds: input.channelIds,
    date: input.date.toISOString(),
  });
}

/** Owner only. `schedule` puts a draft in Postiz's queue; `draft` pulls it back. */
export function setSocialPostStatus(postId: string, status: "schedule" | "draft"): Promise<{ ok: boolean }> {
  return call("marketingSocialV1", { action: "setStatus", postId, status });
}

/** Owner only. */
export function deleteSocialPost(postId: string): Promise<{ ok: boolean }> {
  return call("marketingSocialV1", { action: "delete", postId });
}

// ---------------------------------------------------------------- e-mail (Brevo)

/** Owner or marketing. Read-only: the console sends no e-mail. */
export async function fetchEmailOverview(): Promise<EmailOverview> {
  return parseEmailOverview(await call("marketingEmailV1", { action: "overview" }));
}

// ---------------------------------------------------------------- the team's workspace

/** Owner or marketing. What the Claude Code marketing team last pushed. */
export async function fetchWorkspace(): Promise<Workspace> {
  return parseWorkspace(await call("marketingWorkspaceV1", { action: "get" }));
}

/** Owner only. The team picks the decision up at its next synchronisation. */
export function decideQueueItem(input: {
  itemId: number;
  decision: Decision;
  note: string;
  /** The version the owner had on screen; the server refuses if a newer one arrived. */
  version: string | null;
}): Promise<{ ok: boolean; decisionId?: string }> {
  const note = input.note.trim().slice(0, MAX_DECISION_NOTE_LENGTH);
  return call("marketingWorkspaceV1", {
    action: "decide",
    itemId: input.itemId,
    decision: input.decision,
    ...(note ? { note } : {}),
    ...(input.version ? { version: input.version } : {}),
  });
}
