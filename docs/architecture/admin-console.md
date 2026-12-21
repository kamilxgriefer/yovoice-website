# YO Voice Console (`/admin`)

The staff console for the whole app: the owner, moderators and, later,
marketing, support and auditors work here. It replaces the old single
`/admin` owner page; that page's tools (find an account, grant Premium,
owner bootstrap) live on as `/admin/tools`.

## Security model

- **The server decides.** The console asks `getMyStaffCapabilities` what
  the signed-in account may do and only draws the sections and buttons
  that answer allows (`consoleSections()` in `src/lib/admin/capabilities.ts`).
  Hiding a button is a convenience; every action is a Cloud Function that
  checks the role again, so a forged client gains nothing.
- **No direct writes.** No console file writes Firestore
  (`tests/admin-console.test.ts` fails on `updateDoc`, `setDoc`,
  `deleteDoc`, `addDoc`, `writeBatch`, `runTransaction` or
  `dangerouslySetInnerHTML` anywhere under `src/{components,lib,app}/admin`).
  The only reads are the `reports` queue (rules: `isActiveStaff()`) and
  the reported account's `publicProfiles` name.
- **Report decisions** go through `moderateReport` with a fresh
  `requestId`; claim / release / resolve / remove-and-resolve / dismiss
  follow the server's transitions (`reportActions()` mirrors them).
- **Role changes** send `expectedRole` (the role just read with
  `getUserRole`), so a change made meanwhile by someone else is refused.
  `superAdmin` is never offered; the protected owner and the signed-in
  account itself get no role or ban controls.
- **Sanctions** offer only durations within `suspensionLimitHours`
  (moderator 24 h, superModerator 30 days, owner unlimited; "permanent"
  only for the owner).
- **Emails** appear only on the owner's account card (from the
  owner-only `getUserRole`), never in lists or the audit table.
- `/admin` is `noindex` and disallowed in `robots.ts`.

## Sections

| Route | Who | Server calls |
|---|---|---|
| `/admin` (Przegląd) | owner | `getStaffOverview` |
| `/admin/reports` | moderator, superModerator, owner | live `reports` query, `moderateReport`, `listReportAuditTrail`, `applySanction`, `setUserBan` |
| `/admin/users` | owner | `searchUserDirectory`, `getUserRole`, `assignUserRole`, `setUserBan`, `applySanction` |
| `/admin/audit` | owner | `listAdminAuditLogs` |
| `/admin/tools` | owner | `getUserRole`, `adminSetPremiumEntitlements` |
| `/admin/growth` (Wzrost i marketing) | owner, marketing | `getGrowthDashboardV1`, `marketingSocialV1`, `marketingWorkspaceV1`, `marketingEmailV1` |
| `/admin/integrations` (Integracje) | owner manages, marketing sees status | `marketingIntegrationsV1`, `marketingSocialV1` (`connectLink`) |

An account whose role has a section the server does not serve yet sees
it marked **wkrótce** with the reason, never a failing screen:

- **Audit for auditors, user lookup for support:** `listAdminAuditLogs`
  and `searchUserDirectory` are owner-only today, although the capability
  matrix gives auditors `readAuditLogs` and support `supportLookup`.
  Opening them needs a Cloud Functions change.
- **Growth and marketing before the deploy:** the two sections open when
  the server sends `viewGrowth`. Cloud Functions from before the growth
  workspace do not send it, so the owner sees **wkrótce** with the reason
  until the six functions of ADR-285 (app repo) are deployed.

## Growth and marketing (ADR-285 in the app repo)

`src/lib/admin/marketing.ts` holds the answer shapes and the pure helpers
(it imports nothing, so `tests/admin-marketing.test.ts` runs it as is);
`marketing-api.ts` holds the calls; `use-marketing.ts` loads one answer and
keeps the server's `details.reason` with a failure.

- **Wzrost i marketing** has four tabs, each loading only its own data:
  *Liczby* (counts and the 14-day chart, with the same numbers as a table),
  *Kanały i kalendarz* (Postiz channels, their analytics, the calendar, the
  new-draft form), *Zespół marketingu* (the queue with approve / revise /
  reject, the team's questions, creators, the claims register, the team's
  own metrics and runs) and *E-mail* (Brevo, read-only).
- **Who sees which control.** Buttons follow the flags the server sent:
  `draftSocialPosts` shows the draft form; `approveMarketing` shows the
  queue decisions and schedule / back to draft / delete on unpublished
  posts; `manageIntegrations` shows the forms on Integracje. The functions
  check again.
- **Nothing is published from a draft.** `createDraft` is the only thing
  the console creates in Postiz. Scheduling is the owner's separate click.
- **Keys.** A key is typed into a password field, sent once to
  `marketingIntegrationsV1` and cleared from the form; the console never
  stores it (`localStorage`, cookies and the like are ruled out by a test)
  and the server never sends it back, only a short hint to the owner. The
  team token is shown once, in memory, until the card is left.
- **Fresh sign-in.** Saving or removing an integration and creating the
  team token need a sign-in from the last five minutes. On
  `details.reason === "recent-authentication-required"` the card offers
  "Zaloguj ponownie" (sign out, then `/login?redirect=/admin/integrations`).
- **Text from outside is text.** Queue previews, post content, creator
  notes and Postiz errors are printed as text. The claims register is
  Markdown: `parseMarkdownBlocks` turns it into headings, paragraphs, lists
  and tables and drops everything else (no HTML, links or images). An
  address becomes a link only when it is `https` (`safeHttpsHref`).
- **Not connected is a state.** `integration-not-connected` shows what the
  program is for and a link to Integracje instead of an error.
- **No invented numbers.** Every figure is one the server counted or a
  provider returned; a count the server stopped at its limit is shown with
  a plus. Canva, CapCut and ffmpeg are listed as the team's own tools with
  no status the console could not know.

## Layout

One codebase for every width. From `lg` the menu is a sticky sidebar;
below it a compact bar (brand, account, session buttons, sideways tabs).
From `sm` lists are tables; below it they are card lists. Choosing a
report or an account where the detail sits under the list scrolls the
detail into view and focuses it. Fields set their own text size
(`fieldBox`), since inputs inherit the label's font.
