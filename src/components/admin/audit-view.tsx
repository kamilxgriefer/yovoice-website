"use client";

import { useCallback, useState, type FormEvent } from "react";

import { auditActionLabel } from "@/components/admin/overview-view";
import {
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
  PageHeader,
  TableBox,
  card,
  fieldBox,
  fieldClass,
  td,
  th,
} from "@/components/admin/ui";
import { adminErrorMessage, fetchAuditLogs, type AuditLog } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/use-async";
import { roleLabel } from "@/lib/admin/capabilities";
import { resolutionLabel } from "@/lib/admin/reports";
import { formatDateTime, shortId } from "@/lib/admin/format";

function detailText(details: Record<string, unknown>): string {
  const parts: string[] = [];
  const pick = (key: string) => {
    const v = details[key];
    return typeof v === "string" || typeof v === "number" ? String(v) : null;
  };
  const role = pick("role") ?? pick("newRole");
  const previous = pick("previousRole");
  if (role) parts.push(previous ? `${roleLabel(previous)} → ${roleLabel(role)}` : roleLabel(role));
  const hours = pick("durationHours");
  if (hours && hours !== "0") parts.push(`${hours} h`);
  const resolution = pick("resolution");
  if (resolution) parts.push(resolutionLabel(resolution));
  const reason = pick("reason");
  if (reason) parts.push(reason);
  return parts.join(" · ") || "—";
}

export function AuditView() {
  const [search, setSearch] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [attempt, setAttempt] = useState(0);
  const key = `audit:${submitted}:${attempt}`;
  const firstPage = useCallback(() => fetchAuditLogs({ search: submitted }), [submitted]);
  const first = useAsync(key, firstPage);
  // Older pages appended by "Pokaż starsze", kept only for the same query.
  const [extra, setExtra] = useState<{ key: string; logs: AuditLog[]; cursor: string | null } | null>(null);
  const [more, setMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  const appended = extra && extra.key === key ? extra : null;
  const logs = first.data ? [...first.data.logs, ...(appended?.logs ?? [])] : first.error ? [] : null;
  const cursor = appended ? appended.cursor : first.data?.nextCursorId ?? null;
  const error = first.error ?? moreError;

  async function loadMore() {
    if (!cursor) return;
    setMore(true);
    setMoreError(null);
    try {
      const page = await fetchAuditLogs({ search: submitted, cursorId: cursor });
      setExtra({ key, logs: [...(appended?.logs ?? []), ...page.logs], cursor: page.nextCursorId });
    } catch (e) {
      setMoreError(adminErrorMessage(e));
    } finally {
      setMore(false);
    }
  }

  function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(search);
  }

  return (
    <>
      <PageHeader
        title="Dziennik audytu"
        lead="Kto, co i kiedy zrobił w konsoli i w aplikacji. Wpisów nie da się zmienić ani usunąć."
      />

      <form onSubmit={onSearch} className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-[1_1_320px] flex-col gap-1 text-xs text-[var(--text-tertiary)]">
          Szukaj w wpisach (akcja, uid, powód)
          <span className={fieldBox}>
            <input value={search} onChange={(e) => setSearch(e.target.value)} className={fieldClass} />
          </span>
        </label>
        <button type="submit" className="premium-button min-h-11">
          Szukaj
        </button>
      </form>

      {error ? <ErrorBlock message={error} onRetry={() => setAttempt((n) => n + 1)} /> : null}

      <section className={card} aria-label="Wpisy dziennika">
        {logs === null ? <LoadingBlock /> : null}
        {logs !== null && logs.length === 0 && !error ? <EmptyBlock title="Brak wpisów" /> : null}
        {logs && logs.length > 0 ? (
          <ul className="flex flex-col divide-y divide-[var(--border)] sm:hidden">
            {logs.map((log) => {
              const alert = log.action.startsWith("security_alert");
              return (
                <li key={log.id} className="flex flex-col gap-1 py-3 text-sm">
                  <span className={`font-semibold ${alert ? "text-[var(--error)]" : ""}`}>{auditActionLabel(log.action)}</span>
                  <span className="text-[var(--text-secondary)]">
                    {formatDateTime(log.createdAt)} · {log.actor.role ? roleLabel(log.actor.role) : "System"}{" "}
                    {shortId(log.actor.uid)}
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    Cel: {log.target.name ?? log.target.type ?? "—"} {shortId(log.target.id)}
                  </span>
                  {detailText(log.details) !== "—" ? (
                    <span className="break-words text-[var(--text-secondary)]">{detailText(log.details)}</span>
                  ) : null}
                  <span className="break-all text-xs text-[var(--text-tertiary)]">{log.action}</span>
                </li>
              );
            })}
          </ul>
        ) : null}
        {logs && logs.length > 0 ? (
          <TableBox minWidth={760} wideOnly>
            <thead>
              <tr>
                <th scope="col" className={th} style={{ width: "14%" }}>Kiedy</th>
                <th scope="col" className={th} style={{ width: "16%" }}>Kto</th>
                <th scope="col" className={th} style={{ width: "30%" }}>Akcja</th>
                <th scope="col" className={th} style={{ width: "18%" }}>Cel</th>
                <th scope="col" className={th} style={{ width: "22%" }}>Szczegóły</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => {
                const alert = log.action.startsWith("security_alert");
                return (
                  <tr key={log.id}>
                    <td className={`${td} text-[var(--text-secondary)]`}>{formatDateTime(log.createdAt)}</td>
                    <td className={td}>
                      <span className="flex flex-col">
                        <span className="font-semibold">{log.actor.role ? roleLabel(log.actor.role) : "System"}</span>
                        <span className="text-xs text-[var(--text-tertiary)]">{shortId(log.actor.uid)}</span>
                      </span>
                    </td>
                    <td className={td}>
                      <span className="flex flex-col">
                        <span className={alert ? "font-semibold text-[var(--error)]" : ""}>{auditActionLabel(log.action)}</span>
                        <span className="text-xs text-[var(--text-tertiary)]">{log.action}</span>
                      </span>
                    </td>
                    <td className={`${td} text-[var(--text-secondary)]`}>
                      {log.target.name ?? log.target.type ?? "—"} {shortId(log.target.id)}
                    </td>
                    <td className={`${td} text-[var(--text-secondary)]`}>{detailText(log.details)}</td>
                  </tr>
                );
              })}
            </tbody>
          </TableBox>
        ) : null}
        {cursor ? (
          <button
            type="button"
            disabled={more}
            onClick={() => void loadMore()}
            className="premium-button-secondary focus-ring mt-4 min-h-11 disabled:opacity-60"
          >
            {more ? "Wczytuję…" : "Pokaż starsze"}
          </button>
        ) : null}
      </section>
    </>
  );
}
