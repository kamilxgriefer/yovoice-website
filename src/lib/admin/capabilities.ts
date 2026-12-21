/**
 * What the YO Voice Console shows to whom.
 *
 * The capabilities come from the `getMyStaffCapabilities` Cloud Function
 * (functions/staff/capabilities.js → utils/capabilities.js in the app
 * repo), which derives them server-side from the account's stored role and
 * the protected-owner check. This module only decides which sections the
 * console OFFERS; every action is authorized again by the function it calls,
 * so a visible section is convenience, never permission.
 */

/** Mirror of `deriveCapabilities()` minus the server-only alert flag. */
export type StaffCapabilities = {
  staffRole: string;
  isVip: boolean;
  isOwner: boolean;
  permanentDeleteSpaces: boolean;
  deleteAnyMessage: boolean;
  permanentBan: boolean;
  manageRoles: boolean;
  fullAuditAccess: boolean;
  viewAllQueues: boolean;
  quarantineSpaces: boolean;
  endAnyRoom: boolean;
  handleAssignedReports: boolean;
  removeReportedContent: boolean;
  warnUsers: boolean;
  endPublicRoomWithReason: boolean;
  suspendUsers: boolean;
  /** `null` = no limit (the owner); `0` = may not suspend. */
  suspensionLimitHours: number | null;
  liftSuspensions: boolean;
  sanctionStaff: boolean;
  readAuditLogs: boolean;
  supportLookup: boolean;
  guideMode: boolean;
  /** Growth numbers, channels, the team's queue (owner or `marketing`). */
  viewGrowth: boolean;
  /** May create a DRAFT in Postiz; never schedules or publishes. */
  draftSocialPosts: boolean;
  /** Approve / revise / reject and schedule: the owner only. */
  approveMarketing: boolean;
  /** Connect and disconnect outside programs: the owner only. */
  manageIntegrations: boolean;
};

export type ConsoleSectionId =
  | "overview"
  | "reports"
  | "users"
  | "audit"
  | "growth"
  | "integrations"
  | "tools";

/**
 * `open`: the section works for this account today.
 * `soon`: the role is meant to have it, but the server does not serve it to
 * this role yet — the console says so instead of failing on every call.
 */
export type SectionAccess = "open" | "soon";

export type ConsoleSection = {
  id: ConsoleSectionId;
  href: string;
  label: string;
  group: "panel" | "moderation" | "people" | "growth" | "security";
  access: SectionAccess;
  /** Why a `soon` section is not available yet (Polish, shown as is). */
  soonReason?: string;
};

export const ROLE_LABELS: Record<string, string> = {
  user: "Użytkownik",
  guideMaster: "Przewodnik",
  support: "Support",
  auditor: "Audytor",
  marketing: "Marketing",
  moderator: "Moderator",
  superModerator: "superModerator",
  superAdmin: "superAdmin",
};

/** Roles the owner may assign from the console (`assignUserRole`). */
export const ASSIGNABLE_ROLES = [
  "user",
  "guideMaster",
  "support",
  "auditor",
  "marketing",
  "moderator",
  "superModerator",
] as const;

export function roleLabel(role: string | null | undefined): string {
  if (!role) return ROLE_LABELS.user;
  return ROLE_LABELS[role] ?? role;
}

/** The label shown under the account name in the console menu. */
export function accountRoleLabel(capabilities: StaffCapabilities): string {
  if (capabilities.isOwner) return "Właściciel · superAdmin";
  const base = roleLabel(capabilities.staffRole);
  const limit = capabilities.suspensionLimitHours;
  if (capabilities.handleAssignedReports && typeof limit === "number" && limit > 0) {
    return `${base} · zawieszenia do ${formatHoursShort(limit)}`;
  }
  return base;
}

export function formatHoursShort(hours: number): string {
  if (hours % 24 === 0 && hours >= 48) return `${hours / 24} dni`;
  return `${hours} h`;
}

const SECTION_ORDER: ConsoleSectionId[] = [
  "overview",
  "reports",
  "users",
  "growth",
  "integrations",
  "audit",
  "tools",
];

export function consoleSections(
  capabilities: StaffCapabilities | null,
): ConsoleSection[] {
  if (!capabilities) return [];
  const sections: ConsoleSection[] = [];
  const owner = capabilities.isOwner;

  if (owner) {
    sections.push({
      id: "overview",
      href: "/admin",
      label: "Przegląd",
      group: "panel",
      access: "open",
    });
  }

  // Reading `reports` needs the Firestore rule's isActiveStaff(), which is
  // exactly the moderator tier the capability matrix calls modTier.
  if (capabilities.handleAssignedReports) {
    sections.push({
      id: "reports",
      href: "/admin/reports",
      label: "Zgłoszenia",
      group: "moderation",
      access: "open",
    });
  }

  if (owner) {
    sections.push({
      id: "users",
      href: "/admin/users",
      label: "Użytkownicy i role",
      group: "people",
      access: "open",
    });
  } else if (capabilities.supportLookup) {
    sections.push({
      id: "users",
      href: "/admin/users",
      label: "Wyszukiwanie kont",
      group: "people",
      access: "soon",
      soonReason:
        "Wyszukiwanie kont (searchUserDirectory) przyjmuje dziś tylko właściciela. Rola support dostanie je po zmianie w Cloud Functions.",
    });
  }

  // The server says who sees growth (the owner and the `marketing` role).
  // An owner whose server does not send the flag yet is on Cloud Functions
  // from before the growth workspace: say so instead of failing every call.
  if (capabilities.viewGrowth) {
    sections.push(
      {
        id: "growth",
        href: "/admin/growth",
        label: "Wzrost i marketing",
        group: "growth",
        access: "open",
      },
      {
        id: "integrations",
        href: "/admin/integrations",
        label: "Integracje",
        group: "growth",
        access: "open",
      },
    );
  } else if (owner) {
    sections.push({
      id: "growth",
      href: "/admin/growth",
      label: "Wzrost i marketing",
      group: "growth",
      access: "soon",
      soonReason:
        "Funkcje wzrostu i marketingu są gotowe w kodzie, ale nie są jeszcze wdrożone w Cloud Functions. Sekcja otworzy się po wdrożeniu.",
    });
  }

  if (owner) {
    sections.push({
      id: "audit",
      href: "/admin/audit",
      label: "Dziennik audytu",
      group: "security",
      access: "open",
    });
  } else if (capabilities.readAuditLogs) {
    sections.push({
      id: "audit",
      href: "/admin/audit",
      label: "Dziennik audytu",
      group: "security",
      access: "soon",
      soonReason:
        "Dziennik audytu (listAdminAuditLogs) przyjmuje dziś tylko właściciela, choć rola audytora ma w macierzy uprawnień jego odczyt. Wymaga zmiany w Cloud Functions.",
    });
  }

  if (owner) {
    sections.push({
      id: "tools",
      href: "/admin/tools",
      label: "Narzędzia właściciela",
      group: "security",
      access: "open",
    });
  }

  return sections.sort(
    (a, b) => SECTION_ORDER.indexOf(a.id) - SECTION_ORDER.indexOf(b.id),
  );
}

/** Where an account lands on /admin: its first working section. */
export function homeSection(sections: ConsoleSection[]): ConsoleSection | null {
  return sections.find((s) => s.access === "open") ?? sections[0] ?? null;
}

/** Narrows an untrusted callable payload to the capability shape. */
export function parseCapabilities(value: unknown): StaffCapabilities | null {
  if (!value || typeof value !== "object") return null;
  const raw = (value as { capabilities?: unknown }).capabilities ?? value;
  if (!raw || typeof raw !== "object") return null;
  const c = raw as Record<string, unknown>;
  const flag = (key: string) => c[key] === true;
  const limit = c.suspensionLimitHours;
  return {
    staffRole: typeof c.staffRole === "string" ? c.staffRole : "user",
    isVip: flag("isVip"),
    isOwner: flag("isOwner"),
    permanentDeleteSpaces: flag("permanentDeleteSpaces"),
    deleteAnyMessage: flag("deleteAnyMessage"),
    permanentBan: flag("permanentBan"),
    manageRoles: flag("manageRoles"),
    fullAuditAccess: flag("fullAuditAccess"),
    viewAllQueues: flag("viewAllQueues"),
    quarantineSpaces: flag("quarantineSpaces"),
    endAnyRoom: flag("endAnyRoom"),
    handleAssignedReports: flag("handleAssignedReports"),
    removeReportedContent: flag("removeReportedContent"),
    warnUsers: flag("warnUsers"),
    endPublicRoomWithReason: flag("endPublicRoomWithReason"),
    suspendUsers: flag("suspendUsers"),
    suspensionLimitHours:
      limit === null ? null : typeof limit === "number" && limit >= 0 ? limit : 0,
    liftSuspensions: flag("liftSuspensions"),
    sanctionStaff: flag("sanctionStaff"),
    readAuditLogs: flag("readAuditLogs"),
    supportLookup: flag("supportLookup"),
    guideMode: flag("guideMode"),
    viewGrowth: flag("viewGrowth"),
    draftSocialPosts: flag("draftSocialPosts"),
    approveMarketing: flag("approveMarketing"),
    manageIntegrations: flag("manageIntegrations"),
  };
}
