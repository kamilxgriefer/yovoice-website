"use client";

import { useEffect, useRef, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  limit as limitTo,
  onSnapshot,
  orderBy,
  query,
  where,
  type QueryConstraint,
} from "firebase/firestore";

import { useAdmin } from "@/components/admin/admin-shell";
import {
  Chip,
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
  Notice,
  PageHeader,
  TableBox,
  card,
  fieldBox,
  mobileRow,
  revealDetail,
  fieldClass,
  td,
  th,
  type Tone,
} from "@/components/admin/ui";
import {
  adminErrorMessage,
  applySanction,
  fetchReportHistory,
  moderateReport,
  setUserBan,
  type ReportHistoryEvent,
} from "@/lib/admin/api";
import { roleLabel } from "@/lib/admin/capabilities";
import { formatDateTime, shortId, timeAgo } from "@/lib/admin/format";
import {
  DISMISS_OPTIONS,
  MAX_MODERATOR_NOTE_LENGTH,
  REPORT_STATUSES,
  RESOLVE_OPTIONS,
  isUrgent,
  newRequestId,
  parseReport,
  reasonLabel,
  reportActions,
  resolutionLabel,
  statusLabel,
  targetLabel,
  type Report,
  type ReportAction,
  type ReportResolution,
  type ReportStatus,
} from "@/lib/admin/reports";
import { durationOptions, reasonProblem } from "@/lib/admin/sanctions";
import { getFirebaseFirestore } from "@/lib/firebase/config";

const PAGE_SIZE = 25;

const REASON_FILTERS = [
  "harassment",
  "hate",
  "spam",
  "sexual",
  "violence",
  "selfHarm",
  "impersonation",
  "other",
];

const STATUS_TONE: Record<ReportStatus, Tone> = {
  open: "warning",
  inReview: "info",
  resolved: "success",
  dismissed: "neutral",
};

export function ReportsView() {
  const { user, capabilities } = useAdmin();
  const [status, setStatus] = useState<ReportStatus>("open");
  const [reason, setReason] = useState<string>("");
  const [onlyMine, setOnlyMine] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const queryKey = `${status}|${reason}|${attempt}`;
  const detailRef = useRef<HTMLElement>(null);
  // Snapshot answers are tagged with the query they belong to, so a new
  // filter shows "loading" by derivation, not by a reset inside the effect.
  const [feed, setFeed] = useState<{ key: string; reports?: Report[]; error?: string } | null>(null);

  // Live queue: the same query shape as the app's moderation center
  // (status [+ reason], newest first), read under isActiveStaff().
  useEffect(() => {
    const constraints: QueryConstraint[] = [where("status", "==", status)];
    if (reason) constraints.push(where("reason", "==", reason));
    constraints.push(orderBy("createdAt", "desc"), limitTo(PAGE_SIZE));
    const unsubscribe = onSnapshot(
      query(collection(getFirebaseFirestore(), "reports"), ...constraints),
      (snapshot) => setFeed({ key: queryKey, reports: snapshot.docs.map((d) => parseReport(d.id, d.data())) }),
      (e) => setFeed({ key: queryKey, error: adminErrorMessage(e) }),
    );
    return unsubscribe;
  }, [status, reason, queryKey]);

  const current = feed && feed.key === queryKey ? feed : null;
  const reports = current ? (current.reports ?? []) : null;
  const error = current?.error ?? null;

  const visible = (reports ?? []).filter((r) => !onlyMine || r.assignedTo === user.uid);
  const selected = visible.find((r) => r.id === selectedId) ?? null;

  return (
    <>
      <PageHeader
        title="Zgłoszenia"
        lead="Kolejka na żywo. Każda decyzja przechodzi przez serwer i trafia do dziennika audytu."
      />

      <div className="flex flex-wrap items-end gap-2" role="group" aria-label="Filtr statusu">
        {REPORT_STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={status === s}
            onClick={() => {
              setStatus(s);
              setSelectedId(null);
            }}
            className={`focus-ring min-h-11 rounded-full px-4 text-sm font-semibold ${
              status === s
                ? "bg-[var(--foreground)] text-[var(--background)]"
                : "border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface-raised)]"
            }`}
          >
            {statusLabel(s)}
          </button>
        ))}
        <label className="ml-auto flex min-h-11 items-center gap-2 text-sm text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={onlyMine}
            onChange={(e) => setOnlyMine(e.target.checked)}
            className="size-4 accent-[var(--primary)]"
          />
          Tylko moje
        </label>
        <label className="flex flex-col gap-1 text-xs text-[var(--text-tertiary)]">
          Powód
          <span className={`${fieldBox} min-w-44`}>
            <select
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setSelectedId(null);
              }}
              className={`${fieldClass} appearance-none [color-scheme:dark]`}
            >
              <option value="">Wszystkie</option>
              {REASON_FILTERS.map((r) => (
                <option key={r} value={r}>
                  {reasonLabel(r)}
                </option>
              ))}
            </select>
          </span>
        </label>
      </div>

      {error ? <ErrorBlock message={error} onRetry={() => setAttempt((n) => n + 1)} /> : null}

      <div className="flex flex-wrap items-start gap-5">
        <section className={`${card} min-w-0 flex-[3_1_520px]`} aria-label="Lista zgłoszeń">
          {reports === null && !error ? <LoadingBlock /> : null}
          {reports !== null && visible.length === 0 ? (
            <EmptyBlock title="Pusto">
              {onlyMine ? "Nie masz przypisanych zgłoszeń w tym statusie." : "Brak zgłoszeń w tym widoku."}
            </EmptyBlock>
          ) : null}
          {visible.length > 0 ? (
            <ul className="flex flex-col gap-2 sm:hidden" aria-label="Zgłoszenia">
              {visible.map((r) => {
                const active = r.id === selectedId;
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(r.id);
                        revealDetail(detailRef.current);
                      }}
                      aria-pressed={active}
                      className={`${mobileRow} ${active ? "border-[var(--primary)] bg-[var(--primary)]/15" : ""}`}
                    >
                      <span className="flex w-full flex-wrap items-center gap-2 font-semibold">
                        {reasonLabel(r.reason)}
                        {isUrgent(r.reason) ? <Chip tone="danger">Pilne</Chip> : null}
                      </span>
                      <span className="text-[var(--text-secondary)]">
                        {targetLabel(r.targetType)} · {timeAgo(r.createdAt)}
                      </span>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <Chip tone={STATUS_TONE[r.status]}>{statusLabel(r.status)}</Chip>
                        {r.assignedTo === user.uid ? <Chip tone="info">moje</Chip> : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {visible.length > 0 ? (
            <TableBox minWidth={600} wideOnly>
              <thead>
                <tr>
                  <th scope="col" className={th} style={{ width: "24%" }}>Powód</th>
                  <th scope="col" className={th} style={{ width: "30%" }}>Czego dotyczy</th>
                  <th scope="col" className={th} style={{ width: "18%" }}>Zgłoszono</th>
                  <th scope="col" className={th} style={{ width: "28%" }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => {
                  const active = r.id === selectedId;
                  const rowBg = active ? "bg-[var(--primary)]/15" : "";
                  return (
                    <tr key={r.id}>
                      <td className={`${td} ${rowBg}`}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(r.id);
                            revealDetail(detailRef.current);
                          }}
                          aria-pressed={active}
                          className="focus-ring flex min-h-11 w-full flex-wrap items-center gap-2 text-left font-semibold"
                        >
                          {reasonLabel(r.reason)}
                          {isUrgent(r.reason) ? <Chip tone="danger">Pilne</Chip> : null}
                        </button>
                      </td>
                      <td className={`${td} ${rowBg} text-[var(--text-secondary)]`}>{targetLabel(r.targetType)}</td>
                      <td className={`${td} ${rowBg} text-[var(--text-secondary)]`}>{timeAgo(r.createdAt)}</td>
                      <td className={`${td} ${rowBg}`}>
                        <span className="flex flex-wrap items-center gap-1.5">
                          <Chip tone={STATUS_TONE[r.status]}>{statusLabel(r.status)}</Chip>
                          {r.assignedTo === user.uid ? <Chip tone="info">moje</Chip> : null}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </TableBox>
          ) : null}
          {reports !== null && reports.length === PAGE_SIZE ? (
            <p className="mt-3 text-xs text-[var(--text-tertiary)]">
              Pokazuję {PAGE_SIZE} najnowszych. Zawęź powodem, żeby zobaczyć starsze.
            </p>
          ) : null}
        </section>

        <section
          ref={detailRef}
          tabIndex={-1}
          aria-label="Szczegóły zgłoszenia"
          className={`${card} min-w-0 flex-[2_1_360px] scroll-mt-4 outline-none`}
        >
          {selected ? (
            <ReportDetail key={selected.id} report={selected} />
          ) : (
            <EmptyBlock title="Wybierz zgłoszenie">
              Kliknij powód na liście, żeby zobaczyć treść, historię i dostępne akcje.
            </EmptyBlock>
          )}
        </section>
      </div>

      <p className="text-xs leading-5 text-[var(--text-tertiary)]">
        Przyciski pokazują to, na co pozwala Twoja rola ({roleLabel(capabilities.staffRole)}). Serwer
        sprawdza uprawnienia przy każdej akcji.
      </p>
    </>
  );
}

function ReportDetail({ report }: { report: Report }) {
  const { user, capabilities } = useAdmin();
  const [note, setNote] = useState("");
  const [resolution, setResolution] = useState<ReportResolution>("warningIssued");
  const [dismissal, setDismissal] = useState<ReportResolution>("notAViolation");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [history, setHistory] = useState<ReportHistoryEvent[] | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [reportedName, setReportedName] = useState<string | null>(null);

  const actions = reportActions(report, {
    uid: user.uid,
    handleReports: capabilities.handleAssignedReports,
    removeContent: capabilities.removeReportedContent,
  });

  useEffect(() => {
    let cancelled = false;
    fetchReportHistory(report.id)
      .then((r) => !cancelled && setHistory(r.events ?? []))
      .catch((e) => !cancelled && setHistoryError(adminErrorMessage(e)));
    if (report.reportedUserId) {
      getDoc(doc(getFirebaseFirestore(), "publicProfiles", report.reportedUserId))
        .then((snap) => {
          const name = snap.data()?.displayName;
          if (!cancelled && typeof name === "string" && name.trim()) setReportedName(name.trim());
        })
        .catch(() => undefined);
    }
    return () => {
      cancelled = true;
    };
  }, [report.id, report.reportedUserId, report.status]);

  async function run(action: ReportAction, chosen?: ReportResolution) {
    setBusy(action);
    setMessage(null);
    try {
      const result = await moderateReport({
        reportId: report.id,
        action,
        requestId: newRequestId(),
        resolution: chosen,
        note,
      });
      setMessage({
        tone: "success",
        text: `Zapisane: ${statusLabel(result.status)}${result.contentRemoved ? ", treść usunięta" : ""}.`,
      });
      setNote("");
    } catch (e) {
      setMessage({ tone: "danger", text: adminErrorMessage(e) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="min-w-0 flex-1 text-lg font-bold">Zgłoszenie {shortId(report.id)}</h2>
        <Chip tone={STATUS_TONE[report.status]}>{statusLabel(report.status)}</Chip>
        {isUrgent(report.reason) ? <Chip tone="danger">Pilne</Chip> : null}
      </div>

      <dl className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-x-6 gap-y-3 text-sm">
        <div>
          <dt className="text-xs text-[var(--text-tertiary)]">Powód</dt>
          <dd>{reasonLabel(report.reason)}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--text-tertiary)]">Czego dotyczy</dt>
          <dd>{targetLabel(report.targetType)}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--text-tertiary)]">Zgłoszone konto</dt>
          <dd>{reportedName ?? shortId(report.reportedUserId)}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--text-tertiary)]">Zgłoszono</dt>
          <dd>{formatDateTime(report.createdAt)}</dd>
        </div>
      </dl>

      <div className="flex flex-col gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-sunken)] p-4">
        <span className="text-xs text-[var(--text-tertiary)]">Zgłoszona treść (widoczna tylko dla moderacji)</span>
        {report.targetTextSnapshot ? (
          <p className="whitespace-pre-wrap break-words text-sm leading-6">{report.targetTextSnapshot}</p>
        ) : (
          <p className="text-sm text-[var(--text-secondary)]">
            Brak zapisanej treści tekstowej
            {report.targetMessageType ? ` (typ: ${report.targetMessageType})` : ""}. Głosówki i media otwórz w
            Centrum moderacji w aplikacji.
          </p>
        )}
        {report.targetWasDeleted ? <Chip tone="neutral">autor usunął treść</Chip> : null}
        {report.note ? (
          <p className="text-sm text-[var(--text-secondary)]">Notatka zgłaszającego: {report.note}</p>
        ) : null}
      </div>

      {report.status === "resolved" || report.status === "dismissed" ? (
        <Notice tone="success" title={`Zamknięte: ${resolutionLabel(report.resolution)}`}>
          {report.resolutionNote ?? null}
        </Notice>
      ) : null}

      {actions.lockedByOther ? (
        <Notice tone="warning" title="Przegląda je ktoś inny">
          Zgłoszenie ma innego moderatora. Akcje wrócą, gdy je zwolni.
        </Notice>
      ) : null}

      {message ? (
        <Notice tone={message.tone === "success" ? "success" : "danger"}>{message.text}</Notice>
      ) : null}

      {actions.claim || actions.release || actions.resolve || actions.dismiss ? (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-xs text-[var(--text-tertiary)]">
            Notatka moderatora (opcjonalnie, trafia do dziennika)
            <span className={fieldBox}>
              <textarea
                value={note}
                maxLength={MAX_MODERATOR_NOTE_LENGTH}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                className={`${fieldClass} resize-y py-2`}
              />
            </span>
          </label>

          <div className="flex flex-wrap gap-2">
            {actions.claim ? (
              <button type="button" disabled={!!busy} onClick={() => run("claim")} className="premium-button min-h-11 flex-1 basis-40 disabled:opacity-60">
                {busy === "claim" ? "Przejmuję…" : "Przejmij"}
              </button>
            ) : null}
            {actions.removeAndResolve ? (
              <button
                type="button"
                disabled={!!busy}
                onClick={() => run("removeAndResolve", "contentRemoved")}
                className="premium-button min-h-11 flex-1 basis-48 disabled:opacity-60"
              >
                {busy === "removeAndResolve" ? "Usuwam…" : "Usuń treść i rozwiąż"}
              </button>
            ) : null}
            {actions.release ? (
              <button type="button" disabled={!!busy} onClick={() => run("release")} className="premium-button-secondary focus-ring min-h-11 flex-1 basis-32 disabled:opacity-60">
                {busy === "release" ? "Zwalniam…" : "Zwolnij"}
              </button>
            ) : null}
          </div>

          {actions.resolve ? (
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex flex-1 basis-48 flex-col gap-1 text-xs text-[var(--text-tertiary)]">
                Rozwiąż z wynikiem
                <span className={fieldBox}>
                  <select
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value as ReportResolution)}
                    className={`${fieldClass} appearance-none [color-scheme:dark]`}
                  >
                    {RESOLVE_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {resolutionLabel(o)}
                      </option>
                    ))}
                  </select>
                </span>
              </label>
              <button type="button" disabled={!!busy} onClick={() => run("resolve", resolution)} className="premium-button-secondary focus-ring min-h-11 disabled:opacity-60">
                {busy === "resolve" ? "Zapisuję…" : "Rozwiąż"}
              </button>
            </div>
          ) : null}

          {actions.dismiss ? (
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex flex-1 basis-48 flex-col gap-1 text-xs text-[var(--text-tertiary)]">
                Odrzuć, bo
                <span className={fieldBox}>
                  <select
                    value={dismissal}
                    onChange={(e) => setDismissal(e.target.value as ReportResolution)}
                    className={`${fieldClass} appearance-none [color-scheme:dark]`}
                  >
                    {DISMISS_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {resolutionLabel(o)}
                      </option>
                    ))}
                  </select>
                </span>
              </label>
              <button type="button" disabled={!!busy} onClick={() => run("dismiss", dismissal)} className="premium-button-secondary focus-ring min-h-11 disabled:opacity-60">
                {busy === "dismiss" ? "Zapisuję…" : "Odrzuć"}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {report.reportedUserId && report.reportedUserId !== user.uid ? (
        <AccountSanctions uid={report.reportedUserId} name={reportedName} />
      ) : null}

      <div className="flex flex-col gap-2 border-t border-[var(--border)] pt-4">
        <h3 className="text-sm font-semibold">Historia</h3>
        {historyError ? <p className="text-sm text-[var(--error)]">{historyError}</p> : null}
        {history === null && !historyError ? <p className="text-sm text-[var(--text-tertiary)]">Wczytuję…</p> : null}
        {history && history.length === 0 ? <p className="text-sm text-[var(--text-secondary)]">Brak wpisów.</p> : null}
        {history && history.length > 0 ? (
          <ol className="space-y-1.5 text-sm text-[var(--text-secondary)]">
            {history.map((event) => (
              <li key={event.id}>
                {formatDateTime(event.createdAt)} · {event.actorName ?? roleLabel(event.actorRole)} ·{" "}
                {event.newStatus ? statusLabel(event.newStatus) : event.action}
                {event.resolution ? ` (${resolutionLabel(event.resolution)})` : ""}
                {event.note ? ` · „${event.note}”` : ""}
              </li>
            ))}
          </ol>
        ) : null}
      </div>
    </div>
  );
}

/** Warn, mute or suspend an account, within the role's limits. */
export function AccountSanctions({ uid, name }: { uid: string; name: string | null }) {
  const { capabilities } = useAdmin();
  const [kind, setKind] = useState<"warn" | "mute" | "suspend">("warn");
  const options = durationOptions(capabilities.suspensionLimitHours, {
    allowPermanent: capabilities.permanentBan,
  });
  const [hours, setHours] = useState<number>(options[0]?.hours ?? 1);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  if (!capabilities.warnUsers && !capabilities.suspendUsers) return null;

  async function submit() {
    const problem = reasonProblem(reason);
    if (problem) {
      setMessage({ tone: "danger", text: problem });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      if (kind === "warn") {
        await applySanction({ action: "warn", uid, reason });
        setMessage({ tone: "success", text: "Ostrzeżenie wysłane." });
      } else if (kind === "mute") {
        await applySanction({ action: "communicationMute", uid, reason, durationHours: hours });
        setMessage({ tone: "success", text: "Konto wyciszone." });
      } else {
        await setUserBan({ uid, banned: true, reason, durationHours: hours });
        setMessage({ tone: "success", text: hours === 0 ? "Konto zablokowane na stałe." : "Konto zawieszone." });
      }
      setReason("");
    } catch (e) {
      setMessage({ tone: "danger", text: adminErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  const kinds: { id: "warn" | "mute" | "suspend"; label: string; allowed: boolean }[] = [
    { id: "warn", label: "Ostrzeż", allowed: capabilities.warnUsers },
    { id: "mute", label: "Wycisz", allowed: capabilities.suspendUsers && options.length > 0 },
    { id: "suspend", label: "Zawieś", allowed: capabilities.suspendUsers && options.length > 0 },
  ];

  return (
    <div className="flex flex-col gap-3 border-t border-[var(--border)] pt-4">
      <h3 className="text-sm font-semibold">Konto {name ?? shortId(uid)}</h3>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Rodzaj kary">
        {kinds
          .filter((k) => k.allowed)
          .map((k) => (
            <button
              key={k.id}
              type="button"
              aria-pressed={kind === k.id}
              onClick={() => setKind(k.id)}
              className={`focus-ring min-h-11 rounded-full px-4 text-sm font-semibold ${
                kind === k.id
                  ? "bg-[var(--foreground)] text-[var(--background)]"
                  : "border border-[var(--border)] hover:bg-[var(--surface-raised)]"
              }`}
            >
              {k.label}
            </button>
          ))}
      </div>
      {kind !== "warn" ? (
        <label className="flex flex-col gap-1 text-xs text-[var(--text-tertiary)]">
          Na ile
          <span className={fieldBox}>
            <select
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
              className={`${fieldClass} appearance-none [color-scheme:dark]`}
            >
              {options
                .filter((o) => kind === "suspend" || o.hours > 0)
                .map((o) => (
                  <option key={o.hours} value={o.hours}>
                    {o.label}
                  </option>
                ))}
            </select>
          </span>
        </label>
      ) : null}
      <label className="flex flex-col gap-1 text-xs text-[var(--text-tertiary)]">
        Powód (widzi go zespół w dzienniku)
        <span className={fieldBox}>
          <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} className={fieldClass} />
        </span>
      </label>
      {message ? <Notice tone={message.tone === "success" ? "success" : "danger"}>{message.text}</Notice> : null}
      <button
        type="button"
        disabled={busy}
        onClick={submit}
        className="min-h-11 rounded-full border border-[var(--error)]/60 bg-[var(--danger-surface)] px-4 text-sm font-semibold text-[var(--error)] disabled:opacity-60"
      >
        {busy ? "Zapisuję…" : kinds.find((k) => k.id === kind)?.label ?? "Zapisz"}
      </button>
      {capabilities.suspensionLimitHours !== null && capabilities.suspensionLimitHours > 0 ? (
        <p className="text-xs leading-5 text-[var(--text-tertiary)]">
          Twój limit: {capabilities.suspensionLimitHours} h. Dłużej może superModerator, na stałe tylko właściciel.
        </p>
      ) : null}
    </div>
  );
}
