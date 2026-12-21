"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";

import { useAdmin } from "@/components/admin/admin-shell";
import { FailureBlock, NotConnectedNotice, Section } from "@/components/admin/growth-parts";
import { SocialPanel } from "@/components/admin/growth-social";
import { TeamPanel } from "@/components/admin/growth-team";
import {
  EmptyBlock,
  LoadingBlock,
  PageHeader,
  StatTile,
  TableBox,
  td,
  th,
} from "@/components/admin/ui";
import { formatDateTime } from "@/lib/admin/format";
import {
  awaitsDecision,
  chartScale,
  formatBounded,
  formatCount,
  notConnected,
  shareOfDelivered,
  shortDay,
  type EmailOverview,
  type GrowthDashboard,
  type MarketingFailure,
} from "@/lib/admin/marketing";
import { fetchEmailOverview, fetchGrowthDashboard, fetchWorkspace } from "@/lib/admin/marketing-api";
import { useMarketingData } from "@/lib/admin/use-marketing";

type TabId = "numbers" | "social" | "team" | "email";

const TABS: { id: TabId; label: string }[] = [
  { id: "numbers", label: "Liczby" },
  { id: "social", label: "Kanały i kalendarz" },
  { id: "team", label: "Zespół marketingu" },
  { id: "email", label: "E-mail" },
];

export function GrowthView() {
  const { capabilities } = useAdmin();
  const [tab, setTab] = useState<TabId>("numbers");
  const baseId = useId();
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});
  // Read here, not in the tab, so the tab can say how many items wait.
  const workspace = useMarketingData("workspace", fetchWorkspace);
  const waiting = workspace.data ? workspace.data.items.filter(awaitsDecision).length : 0;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = TABS.findIndex((entry) => entry.id === tab);
    const next =
      event.key === "ArrowRight"
        ? TABS[(index + 1) % TABS.length]
        : event.key === "ArrowLeft"
          ? TABS[(index - 1 + TABS.length) % TABS.length]
          : event.key === "Home"
            ? TABS[0]
            : event.key === "End"
              ? TABS[TABS.length - 1]
              : null;
    if (!next) return;
    event.preventDefault();
    setTab(next.id);
    tabRefs.current[next.id]?.focus();
  };

  return (
    <>
      <PageHeader
        title="Wzrost i marketing"
        lead={
          capabilities.approveMarketing
            ? "Liczby z aplikacji, kanały i to, co zespół marketingu przygotował. Nic nie wychodzi na zewnątrz bez Twojej decyzji."
            : "Liczby z aplikacji, kanały i praca zespołu marketingu. Możesz przygotować szkic; planuje i zatwierdza właściciel."
        }
      />

      <div
        role="tablist"
        aria-label="Części sekcji Wzrost i marketing"
        onKeyDown={onKeyDown}
        className="relative -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
      >
        {TABS.map((entry) => {
          const selected = entry.id === tab;
          return (
            <button
              key={entry.id}
              ref={(element) => {
                tabRefs.current[entry.id] = element;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${entry.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${entry.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(entry.id)}
              className={`focus-ring inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold ${
                selected
                  ? "border-[var(--accent)] bg-[var(--surface-raised)] text-[var(--foreground)]"
                  : "border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--foreground)]"
              }`}
            >
              {entry.label}
              {entry.id === "team" && waiting > 0 ? (
                <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-[var(--warning-surface)] px-1.5 text-xs font-bold tabular-nums text-[var(--warning)]">
                  {waiting}
                  <span className="sr-only"> do decyzji</span>
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`${baseId}-panel-${tab}`}
        aria-labelledby={`${baseId}-tab-${tab}`}
        tabIndex={0}
        className="focus-ring space-y-6 rounded-[24px]"
      >
        {tab === "numbers" ? <NumbersPanel /> : null}
        {tab === "social" ? <SocialPanel /> : null}
        {tab === "team" ? <TeamPanel workspace={workspace} /> : null}
        {tab === "email" ? <EmailPanel /> : null}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- numbers

function NumbersPanel() {
  const { data, failure, loading, reload } = useMarketingData("growth", fetchGrowthDashboard);

  if (!data) {
    return failure ? <FailureBlock failure={failure} onRetry={reload} /> : <LoadingBlock label="Liczę…" />;
  }

  return (
    <>
      {failure ? <FailureBlock failure={failure} onRetry={reload} /> : null}

      <section aria-label="Konta" className="flex flex-wrap gap-3">
        <StatTile label="Konta" value={formatCount(data.accounts)} note="wszystkie aktywne profile" />
        <StatTile label="Nowe konta, 24 h" value={formatCount(data.newAccounts.day)} />
        <StatTile label="Nowe konta, 7 dni" value={formatCount(data.newAccounts.week)} />
        <StatTile label="Nowe konta, 30 dni" value={formatCount(data.newAccounts.month)} />
      </section>

      <section aria-label="Serwery i rozmowy" className="flex flex-wrap gap-3">
        <StatTile
          label="Aktywne serwery"
          value={formatCount(data.activeServers)}
          note={`nowe: ${formatCount(data.newServers.week)} w 7 dni, ${formatCount(data.newServers.month)} w 30 dni`}
        />
        <StatTile
          label="Osoby prowadzące serwer"
          value={formatBounded(data.serverHosts)}
          note={data.serverHosts.capped ? "policzono do limitu, jest ich więcej" : "różne osoby"}
        />
        <StatTile
          label="Rozmawiają teraz"
          value={formatBounded(data.talkingNow)}
          note={data.talkingNow.capped ? "policzono do limitu, jest ich więcej" : "osoby w otwartej rozmowie głosowej"}
        />
        <StatTile
          label="Zgody na pokazanie na stronie"
          value={formatCount(data.showcaseConsents)}
          note={`profile; serwery: ${formatCount(data.serverShowcases)}`}
        />
      </section>

      <Section
        title="Ostatnie 14 dni"
        note="Nowe konta i nowe serwery dzień po dniu. Dni liczone według czasu UTC."
        actions={
          <button type="button" onClick={reload} disabled={loading} className="premium-button-secondary focus-ring min-h-11 disabled:opacity-60">
            {loading ? "Odświeżam…" : "Odśwież"}
          </button>
        }
      >
        <DailyChart data={data} />
      </Section>

      <p className="text-xs leading-5 text-[var(--text-tertiary)]">
        Policzono {formatDateTime(data.computedAt)}. Każda liczba to liczba dokumentów w bazie aplikacji w tej
        chwili; konsola niczego nie szacuje i nie pokazuje żadnego konta z nazwy.
      </p>
    </>
  );
}

function DailyChart({ data }: { data: GrowthDashboard }) {
  const { top, ticks } = chartScale(data.daily);
  if (data.daily.length === 0) {
    return <EmptyBlock title="Brak danych dziennych">Serwer nie odesłał serii dni.</EmptyBlock>;
  }
  const total = data.daily.reduce((sum, day) => sum + day.newAccounts + day.newServers, 0);
  const height = (value: number) => `${(value / top) * 100}%`;

  return (
    <figure className="m-0">
      <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="size-3 rounded-[3px] bg-[var(--accent)]" />
          Nowe konta
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-3 rounded-[3px] border-2 border-[var(--brand-cyan)] bg-[var(--surface-sunken)]"
          />
          Nowe serwery
        </span>
        {total === 0 ? <span className="text-[var(--text-tertiary)]">W tych 14 dniach nie przybyło nic.</span> : null}
      </figcaption>

      {/* The drawing is for the eye; the same numbers follow as a table. */}
      <div aria-hidden="true" className="mt-4 flex gap-2">
        <div className="relative w-8 shrink-0 text-right text-[11px] tabular-nums text-[var(--text-tertiary)]" style={{ height: 180 }}>
          {ticks.map((tick) => (
            <span key={tick} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: height(tick) }}>
              {formatCount(tick)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative" style={{ height: 180 }}>
            {ticks.map((tick) => (
              <span
                key={tick}
                className={`absolute inset-x-0 border-t ${tick === 0 ? "border-[var(--border-strong)]" : "border-[var(--border)]/60"}`}
                style={{ bottom: height(tick) }}
              />
            ))}
            <div className="absolute inset-0 flex items-end gap-[3px] sm:gap-1.5">
              {data.daily.map((day) => (
                <div key={day.date} className="flex h-full min-w-0 flex-1 items-end justify-center gap-px sm:gap-0.5">
                  <span
                    className="w-1/2 max-w-4 rounded-t-[3px] bg-[var(--accent)]"
                    style={{ height: height(day.newAccounts), minHeight: day.newAccounts > 0 ? 3 : 0 }}
                  />
                  <span
                    className="w-1/2 max-w-4 rounded-t-[3px] border-2 border-b-0 border-[var(--brand-cyan)] bg-[var(--surface-sunken)]"
                    style={{
                      height: height(day.newServers),
                      minHeight: day.newServers > 0 ? 4 : 0,
                      borderWidth: day.newServers > 0 ? undefined : 0,
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="mt-1.5 flex gap-[3px] text-[11px] tabular-nums text-[var(--text-tertiary)] sm:gap-1.5">
            {data.daily.map((day, index) => (
              <span
                key={day.date}
                className={`min-w-0 flex-1 text-center ${
                  // Every label fits from `sm`; below it every second one, always ending on today.
                  (data.daily.length - 1 - index) % 2 === 0 ? "" : "invisible sm:visible"
                }`}
              >
                {shortDay(day.date)}
              </span>
            ))}
          </div>
        </div>
      </div>

      <details className="mt-4 text-sm">
        <summary className="focus-ring inline-flex min-h-11 cursor-pointer items-center rounded-lg font-semibold text-[var(--text-secondary)]">
          Liczby dzień po dniu
        </summary>
        <TableBox minWidth={320}>
          <thead>
            <tr>
              <th scope="col" className={th}>Dzień</th>
              <th scope="col" className={`${th} text-right`}>Nowe konta</th>
              <th scope="col" className={`${th} text-right`}>Nowe serwery</th>
            </tr>
          </thead>
          <tbody>
            {[...data.daily].reverse().map((day) => (
              <tr key={day.date}>
                <th scope="row" className={`${td} text-left font-normal tabular-nums`}>{shortDay(day.date)}</th>
                <td className={`${td} text-right tabular-nums`}>{formatCount(day.newAccounts)}</td>
                <td className={`${td} text-right tabular-nums`}>{formatCount(day.newServers)}</td>
              </tr>
            ))}
          </tbody>
        </TableBox>
      </details>
    </figure>
  );
}

// ---------------------------------------------------------------- e-mail

function EmailPanel() {
  const { data, failure, loading, reload } = useMarketingData("email", fetchEmailOverview);

  if (notConnected(failure)) {
    return (
      <NotConnectedNotice
        program="Brevo"
        what="Po połączeniu zobaczysz tu liczbę kontaktów, listy i wyniki wysłanych kampanii. Konsola tylko czyta: nie wysyła żadnego e-maila."
      />
    );
  }
  if (!data) {
    return failure ? <FailureBlock failure={failure} onRetry={reload} /> : <LoadingBlock label="Pytam Brevo…" />;
  }
  return <EmailOverviewBlocks data={data} failure={failure} loading={loading} reload={reload} />;
}

function EmailOverviewBlocks({
  data,
  failure,
  loading,
  reload,
}: {
  data: EmailOverview;
  failure: MarketingFailure | null;
  loading: boolean;
  reload: () => void;
}) {
  const plan = data.plan[0] ?? null;
  return (
    <>
      {failure ? <FailureBlock failure={failure} onRetry={reload} /> : null}

      <section aria-label="Brevo w liczbach" className="flex flex-wrap gap-3">
        <StatTile label="Kontakty" value={data.contacts === null ? "—" : formatCount(data.contacts)} />
        <StatTile label="Listy" value={formatCount(data.lists.length)} />
        <StatTile
          label="Plan Brevo"
          value={plan?.type ?? "—"}
          note={plan?.credits === null || plan?.credits === undefined ? undefined : `pozostało wysyłek: ${formatCount(plan.credits)}`}
        />
      </section>

      <Section
        title="Wysłane kampanie"
        note="Pięć ostatnich. Otwarcia i kliknięcia jako część dostarczonych wiadomości."
        actions={
          <button type="button" onClick={reload} disabled={loading} className="premium-button-secondary focus-ring min-h-11 disabled:opacity-60">
            {loading ? "Odświeżam…" : "Odśwież"}
          </button>
        }
      >
        {data.campaigns.length === 0 ? (
          <EmptyBlock title="Żadna kampania nie została jeszcze wysłana">
            Gdy zespół przygotuje e-mail, a Ty go zatwierdzisz i wyślesz z Brevo, wynik pojawi się tutaj.
          </EmptyBlock>
        ) : (
          <>
            <TableBox wideOnly minWidth={620}>
              <thead>
                <tr>
                  <th scope="col" className={th}>Kampania</th>
                  <th scope="col" className={th}>Wysłano</th>
                  <th scope="col" className={`${th} text-right`}>Dostarczone</th>
                  <th scope="col" className={`${th} text-right`}>Otwarcia</th>
                  <th scope="col" className={`${th} text-right`}>Kliknięcia</th>
                  <th scope="col" className={`${th} text-right`}>Wypisania</th>
                </tr>
              </thead>
              <tbody>
                {data.campaigns.map((campaign, index) => (
                  <tr key={campaign.id ?? index}>
                    <td className={td}>
                      <span className="block font-semibold">{campaign.name || "Bez nazwy"}</span>
                      {campaign.subject ? (
                        <span className="block text-xs text-[var(--text-secondary)]">{campaign.subject}</span>
                      ) : null}
                    </td>
                    <td className={`${td} whitespace-nowrap`}>{formatDateTime(campaign.sentAt)}</td>
                    <td className={`${td} text-right tabular-nums`}>
                      {campaign.delivered === null ? "—" : formatCount(campaign.delivered)}
                    </td>
                    <td className={`${td} text-right tabular-nums`}>
                      {shareOfDelivered(campaign.uniqueViews, campaign.delivered)}
                    </td>
                    <td className={`${td} text-right tabular-nums`}>
                      {shareOfDelivered(campaign.uniqueClicks, campaign.delivered)}
                    </td>
                    <td className={`${td} text-right tabular-nums`}>
                      {campaign.unsubscriptions === null ? "—" : formatCount(campaign.unsubscriptions)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableBox>
            <ul className="space-y-2 sm:hidden">
              {data.campaigns.map((campaign, index) => (
                <li key={campaign.id ?? index} className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-sm">
                  <p className="font-semibold">{campaign.name || "Bez nazwy"}</p>
                  {campaign.subject ? <p className="text-xs text-[var(--text-secondary)]">{campaign.subject}</p> : null}
                  <p className="mt-2 text-xs text-[var(--text-secondary)]">
                    {formatDateTime(campaign.sentAt)} · dostarczone{" "}
                    {campaign.delivered === null ? "—" : formatCount(campaign.delivered)} · otwarcia{" "}
                    {shareOfDelivered(campaign.uniqueViews, campaign.delivered)} · kliknięcia{" "}
                    {shareOfDelivered(campaign.uniqueClicks, campaign.delivered)}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>

      <Section title="Listy kontaktów">
        {data.lists.length === 0 ? (
          <EmptyBlock title="Brak list w Brevo" />
        ) : (
          <ul className="divide-y divide-[var(--border)]/70 text-sm">
            {data.lists.map((entry, index) => (
              <li key={entry.id ?? index} className="flex items-baseline justify-between gap-4 py-2.5">
                <span className="min-w-0 break-words">{entry.name || "Bez nazwy"}</span>
                <span className="shrink-0 tabular-nums text-[var(--text-secondary)]">
                  {entry.subscribers === null ? "—" : formatCount(entry.subscribers)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
