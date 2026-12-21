"use client";

import Link from "next/link";
import { useState } from "react";

import { useAdmin } from "@/components/admin/admin-shell";
import {
  Chip,
  ErrorBlock,
  LoadingBlock,
  PageHeader,
  StatTile,
  TableBox,
  card,
  td,
  th,
} from "@/components/admin/ui";
import { fetchStaffOverview, type OverviewAuditRow, type StaffOverview } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/use-async";
import { roleLabel } from "@/lib/admin/capabilities";
import { formatDateTime, shortId, timeAgo } from "@/lib/admin/format";
import { reasonLabel, targetLabel, isUrgent } from "@/lib/admin/reports";

/** Audit action names written by the Cloud Functions (writeAuditLog). */
const ACTION_LABELS: Record<string, string> = {
  assign_user_role: "Zmiana roli",
  bootstrap_super_admin: "Aktywacja właściciela",
  security_alert_non_owner_super_admin: "Alert: superAdmin poza właścicielem",
  ban_user: "Blokada konta",
  unban_user: "Zdjęcie blokady",
  warn_user: "Ostrzeżenie",
  communication_mute: "Wyciszenie",
  lift_communication_mute: "Zdjęcie wyciszenia",
  denied_sanction_attempt: "Odmowa kary (za wysoka dla roli)",
  report_claim: "Przejęcie zgłoszenia",
  report_release: "Zwolnienie zgłoszenia",
  report_resolve: "Rozwiązanie zgłoszenia",
  report_removeAndResolve: "Usunięcie treści i rozwiązanie",
  report_dismiss: "Odrzucenie zgłoszenia",
  delete_global_message: "Usunięcie wiadomości",
  delete_club: "Usunięcie serwera",
  remove_club_member: "Usunięcie członka serwera",
  remove_room_participant: "Usunięcie uczestnika rozmowy",
};

export function auditActionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action.replace(/_/g, " ");
}

function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 5 || hour >= 18) return "Dobry wieczór";
  return "Dzień dobry";
}

export function OverviewView() {
  const { user } = useAdmin();
  const [version, setVersion] = useState(0);
  const request = useAsync(`overview:${version}`, fetchStaffOverview);
  // Keep the last answer on screen while a refresh is on its way.
  const [last, setLast] = useState<StaffOverview | null>(null);
  if (request.data && request.data !== last) setLast(request.data);
  const data = request.data ?? last;
  const error = request.error;
  const loading = request.loading;
  const load = () => setVersion((n) => n + 1);

  const name = (user.displayName ?? "").split(" ")[0] || "";
  const now = new Date();
  const today = new Intl.DateTimeFormat("pl-PL", { weekday: "long", day: "numeric", month: "long" }).format(now);

  return (
    <>
      <PageHeader
        title={name ? `${greeting(now)}, ${name}` : greeting(now)}
        lead={`${today.charAt(0).toUpperCase()}${today.slice(1)} · dane na żywo z aplikacji (getStaffOverview)`}
        actions={
          <button type="button" onClick={load} disabled={loading} className="premium-button-secondary focus-ring min-h-11 disabled:opacity-60">
            {loading ? "Odświeżam…" : "Odśwież"}
          </button>
        }
      />

      {error ? <ErrorBlock message={error} onRetry={load} /> : null}
      {!data && loading ? <LoadingBlock /> : null}

      {data ? (
        <>
          <section aria-label="Najważniejsze liczby" className="flex flex-wrap gap-3">
            <StatTile label="Konta" value={data.counts.totalUsers} />
            <StatTile
              label="Otwarte zgłoszenia"
              value={data.counts.openReports}
              note={<Link href="/admin/reports" className="font-semibold underline">Otwórz kolejkę</Link>}
            />
            <StatTile label="Aktywne ograniczenia" value={data.counts.restrictedAccounts} />
            <StatTile label="Serwery na żywo" value={data.counts.activeRooms} />
            <StatTile label="Personel" value={data.counts.staffMembers} />
            <StatTile
              label="Alerty bezpieczeństwa"
              value={data.counts.securityAlerts}
              tone={data.counts.securityAlerts > 0 ? "danger" : "neutral"}
              note={
                data.counts.securityAlerts > 0 ? (
                  <Link href="/admin/audit" className="font-semibold underline">Sprawdź w dzienniku</Link>
                ) : "brak"
              }
            />
          </section>

          {data.securityAlerts.length > 0 ? (
            <section className="rounded-[24px] border border-[var(--error)]/40 bg-[var(--danger-surface)] p-5">
              <h2 className="text-base font-bold text-[var(--error)]">Alerty bezpieczeństwa</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {data.securityAlerts.map((alert) => (
                  <li key={alert.id} className="flex flex-wrap gap-x-3 gap-y-1">
                    <span className="font-semibold">{auditActionLabel(alert.action)}</span>
                    <span className="text-[var(--text-secondary)]">
                      {formatDateTime(alert.createdAt)} · konto {shortId(alert.targetId)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <div className="flex flex-wrap gap-5">
            <section className={`${card} min-w-0 flex-[2_1_480px]`}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold">Najnowsze otwarte zgłoszenia</h2>
                <Link href="/admin/reports" className="text-sm font-semibold text-[var(--accent)] underline">
                  Kolejka
                </Link>
              </div>
              {data.latestOpenReports.length === 0 ? (
                <p className="mt-4 text-sm text-[var(--text-secondary)]">Brak otwartych zgłoszeń.</p>
              ) : (
                <div className="mt-3">
                  <ul className="flex flex-col divide-y divide-[var(--border)] sm:hidden">
                    {data.latestOpenReports.map((r) => (
                      <li key={r.id} className="flex flex-col gap-1 py-3 text-sm">
                        <span className="flex flex-wrap items-center gap-2 font-semibold">
                          {reasonLabel(r.reason)}
                          {isUrgent(r.reason) ? <Chip tone="danger">Pilne</Chip> : null}
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          {targetLabel(r.targetType)} · {timeAgo(r.createdAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <TableBox minWidth={480} wideOnly>
                    <thead>
                      <tr>
                        <th scope="col" className={th} style={{ width: "34%" }}>Powód</th>
                        <th scope="col" className={th} style={{ width: "40%" }}>Czego dotyczy</th>
                        <th scope="col" className={th} style={{ width: "26%" }}>Zgłoszono</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.latestOpenReports.map((r) => (
                        <tr key={r.id}>
                          <td className={td}>
                            <span className="flex flex-wrap items-center gap-2">
                              {reasonLabel(r.reason)}
                              {isUrgent(r.reason) ? <Chip tone="danger">Pilne</Chip> : null}
                            </span>
                          </td>
                          <td className={`${td} text-[var(--text-secondary)]`}>{targetLabel(r.targetType)}</td>
                          <td className={`${td} text-[var(--text-secondary)]`}>{timeAgo(r.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </TableBox>
                </div>
              )}
            </section>

            <section className={`${card} min-w-0 flex-[1_1_300px]`}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold">Na żywo teraz</h2>
                <Chip tone="live">
                  <span aria-hidden="true" className="size-2 rounded-full bg-[var(--live)]" />
                  LIVE
                </Chip>
              </div>
              {data.activeRooms.length === 0 ? (
                <p className="mt-4 text-sm text-[var(--text-secondary)]">Nikt teraz nie rozmawia na żywo.</p>
              ) : (
                <ul className="mt-4 space-y-2">
                  {data.activeRooms.map((room) => (
                    <li key={room.id} className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--surface-muted)] px-3 py-2.5 text-sm">
                      <span className="min-w-0 truncate">{room.name || "Serwer bez nazwy"}</span>
                      <span className="shrink-0 text-[var(--text-secondary)]">od {formatDateTime(room.createdAt).split(", ").pop()}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="flex flex-wrap gap-5">
            <AuditList title="Ostatnie kary" rows={data.recentSanctions} empty="Brak kar w ostatnim czasie." />
            <AuditList title="Ostatnie zmiany ról" rows={data.recentRoleChanges} empty="Brak zmian ról." />
          </div>
        </>
      ) : null}
    </>
  );
}

function AuditList({ title, rows, empty }: { title: string; rows: OverviewAuditRow[]; empty: string }) {
  return (
    <section className={`${card} min-w-0 flex-[1_1_380px]`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold">{title}</h2>
        <Link href="/admin/audit" className="text-sm font-semibold text-[var(--accent)] underline">
          Dziennik
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-[var(--text-secondary)]">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-[var(--border)]/70">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-col gap-0.5 py-2.5 text-sm">
              <span className="font-semibold">
                {auditActionLabel(row.action)}
                {row.details.role ? ` → ${roleLabel(row.details.role)}` : ""}
                {row.details.durationHours ? ` · ${row.details.durationHours} h` : ""}
              </span>
              <span className="text-[var(--text-secondary)]">
                {formatDateTime(row.createdAt)} · {roleLabel(row.actorRole)} · konto {shortId(row.targetId)}
                {row.details.reason ? ` · ${row.details.reason}` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
