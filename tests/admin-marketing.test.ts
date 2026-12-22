import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

import {
  SERVER_FAULT_MESSAGE,
  awaitsDecision,
  chartScale,
  decisionProblem,
  failureReason,
  formatBounded,
  isBareServerFault,
  groupPostsByDay,
  isUnpublished,
  needsFreshSignIn,
  notConnected,
  orderQueue,
  parseChannelMetrics,
  parseEmailOverview,
  parseGrowthDashboard,
  parseIntegrations,
  parseMarkdownBlocks,
  parseSocialOverview,
  parseWorkspace,
  postState,
  reasonMessage,
  safeHttpsHref,
  shareOfDelivered,
  shortDay,
  type QueueItem,
  type SocialPost,
} from "../src/lib/admin/marketing.ts";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

describe("growth numbers", () => {
  test("a dashboard answer is narrowed; a missing or wrong field is zero, never NaN", () => {
    const parsed = parseGrowthDashboard({
      computedAt: "2026-12-21T12:00:00.000Z",
      accounts: 1240,
      newAccounts: { day: 3, week: "many", month: -5 },
      activeServers: 18,
      serverHosts: { value: 2000, capped: true },
      talkingNow: { value: 4 },
      daily: [
        { date: "2026-12-20", newAccounts: 2, newServers: 1 },
        { date: "yesterday", newAccounts: 9, newServers: 9 },
        null,
      ],
    });
    assert.equal(parsed.accounts, 1240);
    assert.deepEqual(parsed.newAccounts, { day: 3, week: 0, month: 0 });
    assert.deepEqual(parsed.newServers, { week: 0, month: 0 });
    assert.deepEqual(parsed.serverHosts, { value: 2000, capped: true });
    assert.deepEqual(parsed.talkingNow, { value: 4, capped: false });
    assert.deepEqual(parsed.daily, [{ date: "2026-12-20", newAccounts: 2, newServers: 1 }]);
    assert.equal(parseGrowthDashboard(null).accounts, 0);
  });

  test("a count the server stopped at its limit is shown with a plus, not as exact", () => {
    assert.equal(formatBounded({ value: 2000, capped: true }).replace(/\s/g, ""), "2000+");
    assert.equal(formatBounded({ value: 12, capped: false }), "12");
  });

  test("the chart scale is a round number above the highest day", () => {
    const days = (values: number[]) =>
      values.map((value, index) => ({ date: `2026-12-${10 + index}`, newAccounts: value, newServers: 0 }));
    assert.deepEqual(chartScale(days([0, 0, 0])), { top: 1, ticks: [0, 1] });
    assert.deepEqual(chartScale(days([1, 3])), { top: 3, ticks: [0, 1, 2, 3] });
    assert.deepEqual(chartScale(days([7, 2])), { top: 8, ticks: [0, 2, 4, 6, 8] });
    for (const highest of [5, 9, 13, 48, 120, 999, 2500]) {
      const { top, ticks } = chartScale(days([highest]));
      assert.ok(top >= highest, `${highest}: top ${top}`);
      assert.ok(top < highest * 2.6, `${highest}: top ${top} wastes the chart`);
      assert.ok(ticks.length >= 2 && ticks.length <= 6, `${highest}: ${ticks.length} lines`);
      assert.equal(ticks[0], 0);
      assert.equal(ticks.at(-1), top);
    }
    assert.equal(shortDay("2026-12-21"), "21.12");
  });
});

describe("integrations", () => {
  test("every program gets a row, connected or not, in a fixed order", () => {
    const parsed = parseIntegrations({
      integrations: [
        {
          provider: "telegram",
          connected: true,
          config: { chatId: "12345", injected: { nested: true } },
          keyHint: "…abcd",
          lastCheck: { ok: true, at: "2026-12-21T10:00:00.000Z", summary: "bot @yovoice_bot" },
        },
        { provider: "somethingElse", connected: true },
      ],
    });
    assert.deepEqual(
      parsed.map((row) => row.provider),
      ["postiz", "brevo", "telegram", "calcom", "claudeCode"],
    );
    const telegram = parsed[2];
    assert.equal(telegram.connected, true);
    assert.deepEqual(telegram.config, { chatId: "12345" });
    assert.equal(telegram.lastCheck?.summary, "bot @yovoice_bot");
    assert.equal(parsed[0].connected, false);
    assert.equal(parsed[0].keyHint, null);
    assert.equal(parseIntegrations(undefined).length, 5);
  });

  test("the console knows the server's reasons and asks for a fresh sign-in by name", () => {
    const error = { details: { reason: "recent-authentication-required" } };
    assert.equal(failureReason(error), "recent-authentication-required");
    assert.match(reasonMessage("recent-authentication-required") ?? "", /Zaloguj się ponownie/);
    assert.equal(reasonMessage("something-new"), null);
    assert.match(reasonMessage("item-changed") ?? "", /nowszą wersję/);
    assert.equal(failureReason(new Error("plain")), null);
    assert.equal(failureReason(null), null);
    assert.equal(needsFreshSignIn({ message: "", reason: "recent-authentication-required" }), true);
    assert.equal(needsFreshSignIn({ message: "", reason: null }), false);
    assert.equal(notConnected({ message: "", reason: "integration-not-connected" }), true);
  });

  test("only an https address becomes a link", () => {
    assert.equal(safeHttpsHref("https://cal.com/kamil/15min"), "https://cal.com/kamil/15min");
    for (const bad of [
      "javascript:alert(1)",
      "http://example.com",
      "data:text/html,<script>",
      "https://user:pass@example.com/",
      "//example.com",
      "",
      null,
      42,
    ]) {
      assert.equal(safeHttpsHref(bad), null, String(bad));
    }
  });
});

describe("social posts", () => {
  const post = (overrides: Partial<SocialPost>): SocialPost => ({
    id: "p1",
    content: "",
    publishDate: null,
    state: "QUEUE",
    releaseUrl: null,
    error: null,
    channel: { id: null, identifier: null, name: null },
    ...overrides,
  });

  test("an overview answer is narrowed and an unsafe release link is dropped", () => {
    const parsed = parseSocialOverview({
      channels: [{ id: "c1", name: "YO Voice", identifier: "tiktok" }, { name: "no id" }],
      posts: [
        { id: "p1", content: "Hej", state: "published", releaseUrl: "javascript:alert(1)", channel: { id: "c1" } },
        { content: "no id" },
      ],
    });
    assert.equal(parsed.channels.length, 1);
    assert.equal(parsed.posts.length, 1);
    assert.equal(parsed.posts[0].state, "PUBLISHED");
    assert.equal(parsed.posts[0].releaseUrl, null);
    assert.deepEqual(parseSocialOverview(null), { channels: [], posts: [], startDate: null, endDate: null });
  });

  test("a published post can no longer be scheduled, pulled back or deleted from the console", () => {
    assert.equal(isUnpublished(post({ state: "PUBLISHED" })), false);
    for (const state of ["QUEUE", "DRAFT", "ERROR"]) assert.equal(isUnpublished(post({ state })), true, state);
    assert.equal(postState("DRAFT").label, "Szkic");
    assert.equal(postState("ERROR").tone, "danger");
    assert.equal(postState("SOMETHING").label, "Zaplanowany");
  });

  test("the calendar groups posts by day, oldest first, undated last", () => {
    const days = groupPostsByDay([
      post({ id: "late", publishDate: "2026-12-23T15:00:00" }),
      post({ id: "undated" }),
      post({ id: "second", publishDate: "2026-12-22T18:00:00" }),
      post({ id: "first", publishDate: "2026-12-22T09:00:00" }),
    ]);
    assert.deepEqual(days.map((day) => day.day), ["2026-12-22", "2026-12-23", ""]);
    assert.deepEqual(days[0].posts.map((entry) => entry.id), ["first", "second"]);
  });

  test("channel metrics keep only labelled rows", () => {
    assert.deepEqual(
      parseChannelMetrics({ metrics: [{ label: "Views", total: 120, percentageChange: 5 }, { total: 3 }] }),
      [{ label: "Views", total: 120, percentageChange: 5, average: false }],
    );
  });
});

describe("e-mail", () => {
  test("an overview answer is narrowed and rates never divide by zero", () => {
    const parsed = parseEmailOverview({
      plan: [{ type: "free", credits: 300 }],
      contacts: 42,
      campaigns: [{ name: "Start", delivered: 40, uniqueViews: 20 }],
    });
    assert.equal(parsed.contacts, 42);
    assert.equal(parsed.campaigns[0].uniqueClicks, null);
    assert.equal(shareOfDelivered(20, 40), "50%");
    assert.equal(shareOfDelivered(5, 0), "—");
    assert.equal(shareOfDelivered(null, 40), "—");
  });
});

describe("the team's queue", () => {
  const item = (overrides: Partial<QueueItem>): QueueItem => ({
    itemId: 1,
    type: "post",
    status: "pending",
    channel: "x",
    title: "",
    pillar: null,
    agent: null,
    scheduledFor: null,
    publishedUrl: null,
    preview: null,
    teamUpdatedAt: null,
    version: null,
    panelDecision: null,
    ...overrides,
  });

  test("a workspace answer is narrowed; a team that never synchronised is an empty workspace", () => {
    const empty = parseWorkspace(null);
    assert.equal(empty.syncedAt, null);
    assert.deepEqual(empty.items, []);
    assert.equal(empty.claims, null);

    const parsed = parseWorkspace({
      syncedAt: "2026-12-21T17:00:00.000Z",
      items: [
        { itemId: 12, type: "video", status: "pending", title: "Demo", publishedUrl: "http://insecure.example", version: "abc123" },
        { itemId: 14, type: "post", status: "pending", title: "Od starszego zespołu" },
        { itemId: "13", title: "id is not a number" },
      ],
      creators: { byStage: { found: 2, bad: "x" }, list: [{ name: "A", stage: "found", url: "javascript:1" }] },
      interrupts: [{ id: 3, summary: "Brak klucza", blocking: true }],
    });
    assert.equal(parsed.items.length, 2);
    assert.equal(parsed.items[0].publishedUrl, null);
    assert.deepEqual(parsed.items.map((entry) => entry.version), ["abc123", null]);
    assert.deepEqual(parsed.creators.byStage, { found: 2 });
    assert.equal(parsed.creators.list[0].url, null);
    assert.equal(parsed.interrupts[0].blocking, true);
  });

  test("an item waits for the owner only while it is pending and undecided", () => {
    assert.equal(awaitsDecision(item({})), true);
    assert.equal(awaitsDecision(item({ status: "approved" })), false);
    assert.equal(
      awaitsDecision(item({ panelDecision: { decision: "approve", note: null, at: null } })),
      false,
    );
  });

  test("waiting items come first, the longest-waiting at the top", () => {
    const ordered = orderQueue([
      item({ itemId: 1, status: "published", teamUpdatedAt: "2026-12-21 10:00:00" }),
      item({ itemId: 2, teamUpdatedAt: "2026-12-21 09:00:00" }),
      item({ itemId: 3, teamUpdatedAt: "2026-12-20 09:00:00" }),
    ]);
    assert.deepEqual(ordered.map((entry) => entry.itemId), [3, 2, 1]);
  });

  test("revise and reject need a note, as the server requires; approve does not", () => {
    assert.equal(decisionProblem("approve", ""), null);
    assert.match(decisionProblem("revise", "  ") ?? "", /poprawić/);
    assert.match(decisionProblem("reject", "") ?? "", /odrzucasz/);
    assert.equal(decisionProblem("reject", "Nieprawdziwa obietnica"), null);
  });
});

describe("the claims register is shown as text", () => {
  test("headings, lists, paragraphs and tables become blocks", () => {
    const blocks = parseMarkdownBlocks(
      [
        "# Rejestr twierdzeń",
        "",
        "Tylko to, co aplikacja **naprawdę** robi.",
        "druga linia akapitu",
        "",
        "- pierwsze",
        "- drugie",
        "",
        "| Twierdzenie | Status |",
        "|---|---|",
        "| Rozmowy głosowe | potwierdzone |",
        "| Za krótki wiersz |",
      ].join("\n"),
    );
    assert.deepEqual(blocks, [
      { kind: "heading", level: 1, text: "Rejestr twierdzeń" },
      { kind: "paragraph", text: "Tylko to, co aplikacja naprawdę robi. druga linia akapitu" },
      { kind: "list", items: ["pierwsze", "drugie"] },
      {
        kind: "table",
        header: ["Twierdzenie", "Status"],
        rows: [
          ["Rozmowy głosowe", "potwierdzone"],
          ["Za krótki wiersz", ""],
        ],
      },
    ]);
    assert.deepEqual(parseMarkdownBlocks(""), []);
  });

  test("markup in the register stays text: no element, link or image is produced", () => {
    const blocks = parseMarkdownBlocks(
      '<script>alert(1)</script>\n\n[kliknij](javascript:alert(1)) ![x](https://evil.example/p.png)\n\n<img src=x onerror=alert(1)>',
    );
    assert.ok(blocks.every((block) => block.kind === "paragraph"));
    const words = JSON.stringify(blocks);
    assert.doesNotMatch(words, /javascript:|evil\.example/);
    // The angle brackets are kept as characters: React escapes them when it
    // prints the paragraph, and the views never use dangerouslySetInnerHTML.
    assert.match(words, /<script>/);
  });
});

describe("growth workspace wiring", () => {
  const api = read("src/lib/admin/marketing-api.ts");

  test("the console calls the six functions of ADR-285 and nothing else for marketing", () => {
    for (const name of [
      "getGrowthDashboardV1",
      "marketingIntegrationsV1",
      "marketingSocialV1",
      "marketingEmailV1",
      "marketingWorkspaceV1",
    ]) {
      assert.match(api, new RegExp(`"${name}"`), name);
    }
    // The team's sync endpoint is for the team's script, never for a browser.
    assert.doesNotMatch(api, /marketingSyncV1/);
  });

  test("a draft is the only thing the console creates in Postiz", () => {
    assert.match(api, /action: "createDraft"/);
    assert.doesNotMatch(api, /type: "schedule"|type: "now"/);
  });

  test("no key or token is kept by the browser", () => {
    for (const file of [
      "src/components/admin/integrations-view.tsx",
      "src/components/admin/growth-view.tsx",
      "src/lib/admin/marketing-api.ts",
      "src/lib/admin/marketing.ts",
    ]) {
      assert.doesNotMatch(read(file), /localStorage|sessionStorage|document\.cookie|indexedDB/, file);
    }
  });

  test("a change that needs a fresh sign-in offers one instead of a dead end", () => {
    const view = read("src/components/admin/integrations-view.tsx");
    assert.match(view, /needsFreshSignIn/);
    assert.match(view, /<FreshSignInNotice>/);
    // The offer itself is shared by every console view (fresh-sign-in.tsx).
    const offer = read("src/components/admin/fresh-sign-in.tsx");
    assert.match(offer, /Zaloguj ponownie/);
    assert.match(offer, /\/login\?redirect=/);
  });

  test("owner-only controls are drawn only for the capability the server sent", () => {
    const growth = read("src/components/admin/growth-view.tsx") + read("src/components/admin/growth-team.tsx") +
      read("src/components/admin/growth-social.tsx");
    assert.match(growth, /capabilities\.approveMarketing/);
    assert.match(growth, /capabilities\.draftSocialPosts/);
    assert.match(read("src/components/admin/integrations-view.tsx"), /capabilities\.manageIntegrations/);
  });

  test("a failure the server did not explain is a sentence, never the bare word internal", () => {
    assert.equal(isBareServerFault({ code: "functions/internal", message: "internal" }), true);
    assert.equal(isBareServerFault({ code: "functions/unknown" }), true);
    assert.equal(isBareServerFault({ code: "functions/permission-denied" }), false);
    assert.equal(isBareServerFault(null), false);
    assert.doesNotMatch(SERVER_FAULT_MESSAGE, /internal/);
    assert.match(read("src/lib/admin/marketing-api.ts"), /isBareServerFault\(error\) \? SERVER_FAULT_MESSAGE/);
  });

  test("the tab strip contains its screen-reader-only label, so a phone page is never wider than the screen", () => {
    // Found at 390 px: an absolutely positioned `sr-only` span inside a
    // horizontally scrolling strip escapes it unless the strip is positioned,
    // and then widens the whole document.
    const view = read("src/components/admin/growth-view.tsx");
    const strip = /role="tablist"[\s\S]{0,200}?className="([^"]+)"/.exec(view);
    assert.ok(strip, "the tab strip is in the view");
    assert.match(strip[1], /overflow-x-auto/);
    assert.match(strip[1], /(^| )relative( |$)/);
  });
});
