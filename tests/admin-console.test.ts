import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";

import {
  accountRoleLabel,
  consoleSections,
  homeSection,
  parseCapabilities,
  type StaffCapabilities,
  ASSIGNABLE_ROLES,
} from "../src/lib/admin/capabilities.ts";
import {
  isUrgent,
  parseReport,
  reasonLabel,
  reportActions,
  statusLabel,
} from "../src/lib/admin/reports.ts";
import { durationOptions, reasonProblem } from "../src/lib/admin/sanctions.ts";
import { auditActionLabel } from "../src/lib/admin/audit.ts";
import { actionFailure, adminErrorMessage, needsFreshSignIn } from "../src/lib/admin/errors.ts";
import { FirebaseError } from "firebase/app";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

/** deriveCapabilities() outputs, as functions/utils/capabilities.js builds them. */
function caps(overrides: Partial<StaffCapabilities>): StaffCapabilities {
  return {
    staffRole: "user",
    isVip: false,
    isOwner: false,
    permanentDeleteSpaces: false,
    deleteAnyMessage: false,
    permanentBan: false,
    manageRoles: false,
    fullAuditAccess: false,
    viewAllQueues: false,
    quarantineSpaces: false,
    endAnyRoom: false,
    handleAssignedReports: false,
    removeReportedContent: false,
    warnUsers: false,
    endPublicRoomWithReason: false,
    suspendUsers: false,
    suspensionLimitHours: 0,
    liftSuspensions: false,
    sanctionStaff: false,
    readAuditLogs: false,
    supportLookup: false,
    guideMode: false,
    viewGrowth: false,
    draftSocialPosts: false,
    approveMarketing: false,
    manageIntegrations: false,
    ...overrides,
  };
}

const OWNER = caps({
  staffRole: "superAdmin",
  isOwner: true,
  permanentBan: true,
  manageRoles: true,
  fullAuditAccess: true,
  viewAllQueues: true,
  handleAssignedReports: true,
  removeReportedContent: true,
  warnUsers: true,
  suspendUsers: true,
  suspensionLimitHours: null,
  liftSuspensions: true,
  readAuditLogs: true,
  supportLookup: true,
  viewGrowth: true,
  draftSocialPosts: true,
  approveMarketing: true,
  manageIntegrations: true,
});
/** The owner as Cloud Functions from before the growth workspace describe them. */
const OWNER_BEFORE_GROWTH = { ...OWNER, viewGrowth: false, draftSocialPosts: false, approveMarketing: false, manageIntegrations: false };
const MARKETER = caps({ staffRole: "marketing", viewGrowth: true, draftSocialPosts: true });
const MODERATOR = caps({
  staffRole: "moderator",
  handleAssignedReports: true,
  removeReportedContent: true,
  warnUsers: true,
  suspendUsers: true,
  suspensionLimitHours: 24,
});
const AUDITOR = caps({ staffRole: "auditor", readAuditLogs: true });
const SUPPORT = caps({ staffRole: "support", supportLookup: true });

const ids = (c: StaffCapabilities) => consoleSections(c).map((s) => `${s.id}:${s.access}`);

describe("console sections follow the server's capabilities", () => {
  test("the owner gets every section, growth and integrations included", () => {
    assert.deepEqual(ids(OWNER), [
      "overview:open",
      "reports:open",
      "users:open",
      "growth:open",
      "integrations:open",
      "audit:open",
      "tools:open",
    ]);
  });

  test("until the growth functions are deployed the owner is told so, not shown a failing page", () => {
    assert.deepEqual(ids(OWNER_BEFORE_GROWTH), [
      "overview:open",
      "reports:open",
      "users:open",
      "growth:soon",
      "audit:open",
      "tools:open",
    ]);
    const growth = consoleSections(OWNER_BEFORE_GROWTH).find((section) => section.id === "growth");
    assert.match(growth?.soonReason ?? "", /nie są jeszcze wdrożone/);
  });

  test("the marketing role sees growth and the integration status, and nothing else", () => {
    assert.deepEqual(ids(MARKETER), ["growth:open", "integrations:open"]);
    assert.equal(homeSection(consoleSections(MARKETER))?.href, "/admin/growth");
    assert.equal(accountRoleLabel(MARKETER), "Marketing");
    assert.ok((ASSIGNABLE_ROLES as readonly string[]).includes("marketing"));
  });

  test("a growth flag the server did not send is never assumed", () => {
    const parsed = parseCapabilities({ capabilities: { staffRole: "marketing", viewGrowth: "true", draftSocialPosts: 1 } });
    assert.equal(parsed?.viewGrowth, false);
    assert.equal(parsed?.draftSocialPosts, false);
    assert.equal(parsed?.approveMarketing, false);
    assert.equal(parsed?.manageIntegrations, false);
    assert.equal(parseCapabilities({ capabilities: { viewGrowth: true } })?.viewGrowth, true);
  });

  test("a moderator sees the reports queue and nothing owner-only", () => {
    assert.deepEqual(ids(MODERATOR), ["reports:open"]);
    assert.equal(homeSection(consoleSections(MODERATOR))?.href, "/admin/reports");
  });

  test("auditor and support are told what is missing instead of failing", () => {
    assert.deepEqual(ids(AUDITOR), ["audit:soon"]);
    assert.deepEqual(ids(SUPPORT), ["users:soon"]);
    for (const section of [...consoleSections(AUDITOR), ...consoleSections(SUPPORT)]) {
      assert.ok(section.soonReason && section.soonReason.length > 20);
    }
  });

  test("an ordinary or banned account gets no section at all", () => {
    assert.deepEqual(ids(caps({})), []);
    assert.equal(homeSection([]), null);
    assert.deepEqual(consoleSections(null), []);
  });

  test("the account label names the suspension limit of the role", () => {
    assert.equal(accountRoleLabel(OWNER), "Właściciel · superAdmin");
    assert.equal(accountRoleLabel(MODERATOR), "Moderator · zawieszenia do 24 h");
    assert.equal(
      accountRoleLabel(caps({ staffRole: "superModerator", handleAssignedReports: true, suspensionLimitHours: 720 })),
      "superModerator · zawieszenia do 30 dni",
    );
  });

  test("a callable payload is narrowed, never trusted as is", () => {
    const parsed = parseCapabilities({
      capabilities: { staffRole: "moderator", isOwner: "yes", suspensionLimitHours: -3 },
    });
    assert.equal(parsed?.staffRole, "moderator");
    assert.equal(parsed?.isOwner, false);
    assert.equal(parsed?.suspensionLimitHours, 0);
    assert.equal(parseCapabilities({ capabilities: { suspensionLimitHours: null } })?.suspensionLimitHours, null);
    assert.equal(parseCapabilities(null), null);
  });
});

describe("reports", () => {
  test("labels and urgency mirror the app and functions", () => {
    assert.equal(reasonLabel("harassment"), "Nękanie");
    assert.equal(reasonLabel("somethingNew"), "somethingNew");
    assert.equal(statusLabel("inReview"), "W przeglądzie");
    for (const urgent of ["childSafety", "selfHarm", "violence", "illegal"]) {
      assert.equal(isUrgent(urgent), true);
    }
    assert.equal(isUrgent("spam"), false);
  });

  test("actions follow the transitions of moderateReport", () => {
    const viewer = { uid: "me", handleReports: true, removeContent: true };
    const open = reportActions({ status: "open", assignedTo: null }, viewer);
    assert.deepEqual(
      [open.claim, open.release, open.resolve, open.removeAndResolve, open.dismiss],
      [true, false, true, true, true],
    );
    const mine = reportActions({ status: "inReview", assignedTo: "me" }, viewer);
    assert.equal(mine.release, true);
    assert.equal(mine.claim, false);
    const theirs = reportActions({ status: "inReview", assignedTo: "other" }, viewer);
    assert.equal(theirs.lockedByOther, true);
    assert.equal(theirs.resolve || theirs.release || theirs.dismiss, false);
    const closed = reportActions({ status: "resolved", assignedTo: "me" }, viewer);
    assert.equal(Object.entries(closed).some(([k, v]) => k !== "lockedByOther" && v), false);
    const noRemove = reportActions({ status: "open", assignedTo: null }, { ...viewer, removeContent: false });
    assert.equal(noRemove.removeAndResolve, false);
  });

  test("a document without status is an open report", () => {
    const report = parseReport("r1", { reason: "spam", createdAt: { seconds: 1 } });
    assert.equal(report.status, "open");
    assert.equal(report.createdAt?.getTime(), 1000);
    assert.equal(report.assignedTo, null);
  });
});

describe("sanctions", () => {
  test("durations never exceed the role's limit", () => {
    assert.deepEqual(durationOptions(24, { allowPermanent: false }).map((o) => o.hours), [1, 6, 24]);
    assert.deepEqual(
      durationOptions(null, { allowPermanent: true }).map((o) => o.hours),
      [1, 6, 24, 72, 168, 720, 0],
    );
    assert.deepEqual(durationOptions(720, { allowPermanent: true }).map((o) => o.hours).includes(0), false);
    assert.deepEqual(durationOptions(0, { allowPermanent: false }), []);
  });

  test("a reason is required, as setUserBan and assignUserRole require it", () => {
    assert.ok(reasonProblem("  "));
    assert.equal(reasonProblem("spam w czacie"), null);
    assert.ok(reasonProblem("x".repeat(501)));
  });
});

describe("console wiring", () => {
  test("/admin stays out of search engines", () => {
    assert.match(read("src/app/robots.ts"), /"\/admin"/);
    assert.match(read("src/app/admin/layout.tsx"), /index:\s*false/);
  });

  test("the console asks the server what the account may do", () => {
    const shell = read("src/components/admin/admin-shell.tsx");
    assert.match(shell, /fetchMyCapabilities\(\)/);
    assert.match(shell, /consoleSections\(/);
    assert.match(read("src/lib/admin/api.ts"), /"getMyStaffCapabilities"/);
  });

  test("every report change goes through moderateReport with a request id", () => {
    const api = read("src/lib/admin/api.ts");
    assert.match(api, /"moderateReport"/);
    assert.match(api, /requestId/);
    const views = read("src/components/admin/reports-view.tsx");
    assert.doesNotMatch(views, /updateDoc|setDoc|deleteDoc/);
  });

  test("no console file writes Firestore directly or injects raw HTML", () => {
    const dirs = ["src/components/admin", "src/lib/admin", "src/app/admin"];
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(new URL(`../${dir}`, import.meta.url), { withFileTypes: true })) {
        if (entry.isDirectory()) walk(`${dir}/${entry.name}`);
        else if (/\.tsx?$/.test(entry.name)) files.push(`${dir}/${entry.name}`);
      }
    };
    dirs.forEach(walk);
    assert.ok(files.length >= 15, `expected the console files, found ${files.length}`);
    for (const file of files) {
      assert.doesNotMatch(
        read(file),
        /\b(updateDoc|setDoc|deleteDoc|addDoc|writeBatch|runTransaction)\b|dangerouslySetInnerHTML/,
        file,
      );
    }
  });

  test("role changes are guarded against a stale read and never grant superAdmin", () => {
    assert.match(read("src/components/admin/users-view.tsx"), /expectedRole:\s*record\.role/);
    assert.ok(!(ASSIGNABLE_ROLES as readonly string[]).includes("superAdmin"));
  });

  test("the site's skip link lands in the console's main area", () => {
    assert.match(read("src/app/layout.tsx"), /href="#main-content"/);
    const shell = read("src/components/admin/admin-shell.tsx");
    assert.equal((shell.match(/id="main-content"/g) ?? []).length, 4);
    assert.doesNotMatch(shell, /className="skip-link"/);
  });

  test("narrow screens get card lists instead of sideways-scrolling tables", () => {
    for (const view of ["reports-view", "users-view", "audit-view", "overview-view", "growth-view", "growth-team"]) {
      const source = read(`src/components/admin/${view}.tsx`);
      assert.match(source, /sm:hidden/, view);
      assert.match(source, /wideOnly/, view);
    }
    assert.match(read("src/components/admin/admin-shell.tsx"), /function CompactBar/);
  });

  test("the owner tools of the old /admin page are kept", () => {
    const tools = read("src/components/admin/owner-tools.tsx");
    assert.match(tools, /adminSetPremiumEntitlements/);
    assert.match(tools, /getUserRole/);
    assert.match(tools, /bootstrapSuperAdmin/);
  });
});

describe("a refused action says what to do next", () => {
  const refusal = (code: string, message: string, details?: unknown) =>
    Object.assign(new FirebaseError(`functions/${code}`, message), details === undefined ? {} : { details });

  test("a sign-in older than five minutes is named in Polish and offers a new sign-in", () => {
    const stale = refusal("failed-precondition", "Sign in again before performing this sensitive action.", {
      reason: "recent-authentication-required",
    });
    assert.equal(needsFreshSignIn(stale), true);
    assert.match(adminErrorMessage(stale), /logowania z ostatnich 5 minut/);
    assert.doesNotMatch(adminErrorMessage(stale), /Sign in again/);
    assert.deepEqual(actionFailure(stale), { tone: "danger", text: adminErrorMessage(stale), freshSignIn: true });
  });

  test("a missing second factor is named in Polish and is not mistaken for a stale sign-in", () => {
    const noSecondFactor = refusal("failed-precondition", "Sign in with your second factor before performing this sensitive action.", {
      reason: "multi-factor-authentication-required",
      mfaRequired: true,
    });
    assert.equal(needsFreshSignIn(noSecondFactor), false);
    assert.match(adminErrorMessage(noSecondFactor), /drugim składnikiem/);
  });

  test("any other refusal keeps its sentence and offers no sign-in", () => {
    const taken = refusal("aborted", "claimed");
    assert.equal(needsFreshSignIn(taken), false);
    assert.equal(actionFailure(taken).freshSignIn, false);
    assert.match(adminErrorMessage(taken), /Ktoś inny/);
    for (const odd of [null, undefined, "x", { details: null }, { details: { reason: 5 } }, { details: "recent-authentication-required" }]) {
      assert.equal(needsFreshSignIn(odd), false);
    }
  });

  test("every console view that changes something offers the sign-in, and none shows the raw sentence", () => {
    for (const view of ["reports-view", "users-view", "owner-tools"]) {
      const source = read(`src/components/admin/${view}.tsx`);
      assert.match(source, /actionFailure\(/, `${view} must build its failure with actionFailure`);
      assert.match(source, /<ActionNotice/, `${view} must draw it with ActionNotice`);
    }
  });
});

describe("the audit log names what the marketing workspace did", () => {
  test("every action the marketing functions write has a Polish name", () => {
    for (const action of [
      "marketing_integration_saved",
      "marketing_integration_removed",
      "marketing_item_decision",
      "marketing_social_connect_link",
      "marketing_social_draft_created",
      "marketing_social_post_scheduled",
      "marketing_social_post_unscheduled",
      "marketing_social_post_deleted",
      "marketing_sync_token_created",
    ]) {
      assert.doesNotMatch(auditActionLabel(action), /marketing/i, action);
    }
    assert.equal(auditActionLabel("assign_user_role"), "Zmiana roli");
    assert.equal(auditActionLabel("something_new"), "something new");
  });
});
