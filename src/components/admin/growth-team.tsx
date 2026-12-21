"use client";

import Link from "next/link";
import { useState } from "react";

import { useAdmin } from "@/components/admin/admin-shell";
import { FailureBlock, Section } from "@/components/admin/growth-parts";
import {
  Chip,
  EmptyBlock,
  LoadingBlock,
  Notice,
  TableBox,
  fieldBox,
  fieldClass,
  td,
  th,
} from "@/components/admin/ui";
import { formatDateTime, timeAgo } from "@/lib/admin/format";
import {
  CREATOR_STAGES,
  MAX_DECISION_NOTE_LENGTH,
  awaitsDecision,
  creatorStageLabel,
  decisionLabel,
  decisionProblem,
  formatCount,
  itemStatus,
  itemTypeLabel,
  orderQueue,
  parseMarkdownBlocks,
  platformLabel,
  type Decision,
  type MarketingFailure,
  type QueueItem,
  type Workspace,
} from "@/lib/admin/marketing";
import { decideQueueItem, marketingFailure } from "@/lib/admin/marketing-api";

type WorkspaceRequest = {
  data: Workspace | undefined;
  failure: MarketingFailure | null;
  loading: boolean;
  reload: () => void;
};

export function TeamPanel({ workspace }: { workspace: WorkspaceRequest }) {
  const { capabilities } = useAdmin();
  const { data, failure, loading, reload } = workspace;

  if (!data) {
    return failure ? <FailureBlock failure={failure} onRetry={reload} /> : <LoadingBlock />;
  }

  if (data.syncedAt === null) {
    return (
      <Section title="Zespół jeszcze nic tu nie przysłał">
        <p className="max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">
          Zespół marketingu pracuje w Claude Code na komputerze właściciela i sam wysyła tu swoją kolejkę. Żeby zaczął:{" "}
          {capabilities.manageIntegrations ? (
            <>
              utwórz token w{" "}
              <Link href="/admin/integrations" className="font-semibold underline">
                Integracjach
              </Link>
              , wpisz go do pliku .env zespołu i uruchom synchronizację.
            </>
          ) : (
            "właściciel tworzy token w Integracjach i uruchamia synchronizację."
          )}
        </p>
      </Section>
    );
  }

  const blocking = data.interrupts.filter((interrupt) => interrupt.blocking);
  const other = data.interrupts.filter((interrupt) => !interrupt.blocking);

  return (
    <>
      {failure ? <FailureBlock failure={failure} onRetry={reload} /> : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--text-secondary)]">
          Ostatnia synchronizacja z zespołem: {timeAgo(data.syncedAt)} ({formatDateTime(data.syncedAt)}).
        </p>
        <button type="button" onClick={reload} disabled={loading} className="premium-button-secondary focus-ring min-h-11 disabled:opacity-60">
          {loading ? "Odświeżam…" : "Odśwież"}
        </button>
      </div>

      {blocking.map((interrupt, index) => (
        <Notice key={interrupt.id ?? `b${index}`} tone="warning" title={capabilities.approveMarketing ? "Zespół czeka na Ciebie" : "Zespół czeka na właściciela"}>
          {interrupt.summary}
          {interrupt.channel ? ` Kanał: ${platformLabel(interrupt.channel)}.` : ""}
        </Notice>
      ))}

      <Queue items={data.items} canDecide={capabilities.approveMarketing} onDecided={reload} />

      {other.length > 0 ? (
        <Section title="Pytania i uwagi zespołu" note="Nie blokują pracy, ale zespół chce, żebyś o nich wiedział.">
          <ul className="space-y-2 text-sm">
            {other.map((interrupt, index) => (
              <li key={interrupt.id ?? index} className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                <p className="break-words">{interrupt.summary}</p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {interrupt.channel ? `${platformLabel(interrupt.channel)} · ` : ""}
                  {formatDateTime(interrupt.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <Creators workspace={data} />
      <Claims workspace={data} />
      <TeamMetrics workspace={data} />

      <Section title="Co zespół ostatnio zrobił">
        {data.runs.length === 0 ? (
          <EmptyBlock title="Brak zapisanych przebiegów" />
        ) : (
          <ol className="divide-y divide-[var(--border)]/70 text-sm">
            {data.runs.map((run, index) => (
              <li key={index} className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:gap-4">
                <span className="shrink-0 tabular-nums text-[var(--text-secondary)] sm:w-28">{formatDateTime(run.at)}</span>
                <span className="min-w-0 break-words">
                  {run.agent ? <span className="font-semibold">{run.agent}: </span> : null}
                  {run.summary}
                </span>
              </li>
            ))}
          </ol>
        )}
      </Section>
    </>
  );
}

// ---------------------------------------------------------------- queue

function Queue({ items, canDecide, onDecided }: { items: QueueItem[]; canDecide: boolean; onDecided: () => void }) {
  const waiting = items.filter(awaitsDecision).length;
  const [onlyWaiting, setOnlyWaiting] = useState(true);
  const ordered = orderQueue(items);
  const shown = onlyWaiting && waiting > 0 ? ordered.filter(awaitsDecision) : ordered;

  return (
    <Section
      title={waiting > 0 ? `${canDecide ? "Do Twojej decyzji" : "Do decyzji właściciela"}: ${waiting}` : "Kolejka zespołu"}
      note={
        canDecide
          ? "Zatwierdzenie pozwala zespołowi zaplanować publikację. Decyzja dociera do zespołu przy jego następnej synchronizacji."
          : "Decyzje podejmuje właściciel. Tu widzisz, co czeka i co już postanowiono."
      }
      actions={
        waiting > 0 && waiting < items.length ? (
          <button
            type="button"
            aria-pressed={!onlyWaiting}
            onClick={() => setOnlyWaiting((value) => !value)}
            className="premium-button-secondary focus-ring min-h-11"
          >
            {onlyWaiting ? `Pokaż całą kolejkę (${items.length})` : "Pokaż tylko czekające"}
          </button>
        ) : undefined
      }
    >
      {items.length === 0 ? (
        <EmptyBlock title="Kolejka jest pusta">Zespół nie ma teraz nic w przygotowaniu.</EmptyBlock>
      ) : (
        <ul className="space-y-3">
          {shown.map((item) => (
            <QueueRow key={item.itemId} item={item} canDecide={canDecide} onDecided={onDecided} />
          ))}
        </ul>
      )}
    </Section>
  );
}

function QueueRow({ item, canDecide, onDecided }: { item: QueueItem; canDecide: boolean; onDecided: () => void }) {
  const [choice, setChoice] = useState<Exclude<Decision, "approve"> | null>(null);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState<Decision | null>(null);
  const [error, setError] = useState<string | null>(null);
  const status = itemStatus(item.status);
  const waiting = awaitsDecision(item);

  const send = async (decision: Decision) => {
    const problem = decisionProblem(decision, note);
    if (problem) {
      setError(problem);
      return;
    }
    setSending(decision);
    setError(null);
    try {
      await decideQueueItem({
        itemId: item.itemId,
        decision,
        note: decision === "approve" ? "" : note,
        version: item.version,
      });
      setChoice(null);
      setNote("");
      onDecided();
    } catch (failure) {
      const refusal = marketingFailure(failure);
      setError(refusal.message);
      // A newer version is waiting on the server: show it before the owner decides again.
      if (refusal.reason === "item-changed") onDecided();
    } finally {
      setSending(null);
    }
  };

  return (
    <li className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-56">
          <p className="break-words font-semibold text-[var(--foreground)]">{item.title || `Pozycja ${item.itemId}`}</p>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            {[...new Set([itemTypeLabel(item.type), platformLabel(item.channel)])].join(" · ")}
            {item.pillar ? ` · ${item.pillar}` : ""}
            {item.agent ? ` · przygotował: ${item.agent}` : ""}
          </p>
        </div>
        <Chip tone={status.tone}>{status.label}</Chip>
      </div>

      {item.preview ? (
        <details className="mt-2" open={waiting}>
          <summary className="focus-ring inline-flex min-h-11 cursor-pointer items-center rounded-lg text-sm font-semibold text-[var(--text-secondary)]">
            Treść
          </summary>
          <p className="max-h-80 overflow-y-auto whitespace-pre-wrap break-words rounded-xl bg-[var(--surface-sunken)] p-3 text-sm leading-6 text-[var(--foreground)]">
            {item.preview}
          </p>
        </details>
      ) : null}

      <p className="mt-2 text-xs text-[var(--text-tertiary)]">
        {item.scheduledFor ? `Planowana publikacja: ${formatDateTime(item.scheduledFor)} · ` : ""}
        zmienione przez zespół: {formatDateTime(item.teamUpdatedAt)}
      </p>
      {item.publishedUrl ? (
        <a
          href={item.publishedUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="focus-ring mt-1 inline-flex min-h-11 items-center rounded-lg text-sm font-semibold underline"
        >
          Zobacz opublikowane
        </a>
      ) : null}

      {item.panelDecision ? (
        <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/85 p-3 text-sm">
          <p>
            <span className="font-semibold">Decyzja właściciela: {decisionLabel(item.panelDecision.decision)}</span>
            <span className="text-[var(--text-secondary)]"> · {formatDateTime(item.panelDecision.at)}</span>
          </p>
          {item.panelDecision.note ? <p className="mt-1 break-words text-[var(--text-secondary)]">{item.panelDecision.note}</p> : null}
          {item.status === "pending" ? (
            <p className="mt-1 text-xs text-[var(--text-tertiary)]">Zespół odbierze ją przy następnej synchronizacji.</p>
          ) : null}
        </div>
      ) : null}

      {canDecide && waiting ? (
        <div className="mt-3 flex flex-col gap-3">
          {choice ? (
            <label className="flex flex-col gap-1 text-xs text-[var(--text-tertiary)]">
              {choice === "revise" ? "Co zespół ma poprawić?" : "Dlaczego odrzucasz?"}
              <span className={fieldBox}>
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  maxLength={MAX_DECISION_NOTE_LENGTH}
                  rows={3}
                  autoFocus
                  className={`${fieldClass} min-h-24 resize-y py-3 leading-6`}
                />
              </span>
            </label>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {choice ? (
              <>
                <button type="button" disabled={sending !== null} onClick={() => void send(choice)} className="premium-button min-h-11 disabled:opacity-60">
                  {sending ? "Wysyłam…" : choice === "revise" ? "Odeślij do poprawy" : "Odrzuć"}
                </button>
                <button
                  type="button"
                  disabled={sending !== null}
                  onClick={() => {
                    setChoice(null);
                    setError(null);
                  }}
                  className="premium-button-secondary focus-ring min-h-11"
                >
                  Wróć
                </button>
              </>
            ) : (
              <>
                <button type="button" disabled={sending !== null} onClick={() => void send("approve")} className="premium-button min-h-11 disabled:opacity-60">
                  {sending === "approve" ? "Zatwierdzam…" : "Zatwierdź"}
                </button>
                <button type="button" disabled={sending !== null} onClick={() => setChoice("revise")} className="premium-button-secondary focus-ring min-h-11">
                  Do poprawy
                </button>
                <button type="button" disabled={sending !== null} onClick={() => setChoice("reject")} className="premium-button-secondary focus-ring min-h-11">
                  Odrzuć
                </button>
              </>
            )}
          </div>
          {error ? (
            <p role="alert" className="text-sm text-[var(--error)]">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

// ---------------------------------------------------------------- creators

function Creators({ workspace }: { workspace: Workspace }) {
  const { byStage, list } = workspace.creators;
  const total = Object.values(byStage).reduce((sum, amount) => sum + amount, 0);
  return (
    <Section
      title="Twórcy"
      note="Kogo zespół znalazł i na jakim etapie jest rozmowa. Do nikogo nie pisze bez zgody właściciela."
    >
      {total === 0 && list.length === 0 ? (
        <EmptyBlock title="Zespół nie ma jeszcze nikogo na liście" />
      ) : (
        <>
          {/* A real sequence: a creator moves through these stages in order. */}
          <ol className="grid grid-cols-3 gap-2 md:grid-cols-5 2xl:grid-cols-9">
            {CREATOR_STAGES.map((stage) => {
              const amount = byStage[stage.id] ?? 0;
              return (
                <li
                  key={stage.id}
                  className={`flex min-w-0 flex-col rounded-xl border p-2.5 ${
                    amount > 0 ? "border-[var(--border-strong)] bg-[var(--surface-raised)]" : "border-[var(--border)]"
                  }`}
                >
                  <span className="text-xl font-bold tabular-nums text-[var(--foreground)]">{formatCount(amount)}</span>
                  <span className="text-xs text-[var(--text-secondary)]">{stage.label}</span>
                </li>
              );
            })}
          </ol>

          {list.length > 0 ? (
            <div className="mt-4">
              <TableBox wideOnly minWidth={620}>
                <thead>
                  <tr>
                    <th scope="col" className={th}>Twórca</th>
                    <th scope="col" className={th}>Etap</th>
                    <th scope="col" className={`${th} text-right`}>Dopasowanie</th>
                    <th scope="col" className={th}>Następny krok</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((creator, index) => (
                    <tr key={`${creator.name}-${index}`}>
                      <td className={td}>
                        <CreatorName name={creator.name} url={creator.url} />
                        <span className="block text-xs text-[var(--text-secondary)]">{platformLabel(creator.platform)}</span>
                      </td>
                      <td className={td}>{creatorStageLabel(creator.stage)}</td>
                      <td className={`${td} text-right tabular-nums`}>{creator.fitScore === null ? "—" : creator.fitScore}</td>
                      <td className={td}>
                        {creator.nextStep ?? "—"}
                        {creator.nextDate ? <span className="block text-xs text-[var(--text-secondary)]">{creator.nextDate}</span> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </TableBox>
              <ul className="space-y-2 sm:hidden">
                {list.map((creator, index) => (
                  <li key={`${creator.name}-${index}`} className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-sm">
                    <CreatorName name={creator.name} url={creator.url} />
                    <p className="text-xs text-[var(--text-secondary)]">
                      {platformLabel(creator.platform)} · {creatorStageLabel(creator.stage)}
                      {creator.fitScore === null ? "" : ` · dopasowanie ${creator.fitScore}`}
                    </p>
                    {creator.nextStep ? <p className="mt-1.5 break-words">{creator.nextStep}</p> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      )}
    </Section>
  );
}

function CreatorName({ name, url }: { name: string; url: string | null }) {
  const label = name || "Bez nazwy";
  return url ? (
    <a href={url} target="_blank" rel="noopener noreferrer" className="focus-ring rounded font-semibold underline">
      {label}
    </a>
  ) : (
    <span className="font-semibold">{label}</span>
  );
}

// ---------------------------------------------------------------- claims register

function Claims({ workspace }: { workspace: Workspace }) {
  const blocks = workspace.claims ? parseMarkdownBlocks(workspace.claims.markdown) : [];
  return (
    <Section
      title="Rejestr twierdzeń"
      note="Co wolno mówić o YO Voice na zewnątrz i skąd to wiadomo. Zespół pisze tylko to, co jest w tym rejestrze."
    >
      {blocks.length === 0 ? (
        <EmptyBlock title="Zespół nie przysłał jeszcze rejestru" />
      ) : (
        <details>
          <summary className="focus-ring inline-flex min-h-11 cursor-pointer items-center rounded-lg text-sm font-semibold text-[var(--text-secondary)]">
            Pokaż rejestr (zmieniony {formatDateTime(workspace.claims?.updatedAt)})
          </summary>
          <div className="mt-2 space-y-3 text-sm leading-6">
            {blocks.map((block, index) => {
              if (block.kind === "heading") {
                return block.level === 1 ? (
                  <h3 key={index} className="pt-2 text-base font-bold">{block.text}</h3>
                ) : (
                  <h4 key={index} className="pt-1 text-sm font-bold">{block.text}</h4>
                );
              }
              if (block.kind === "list") {
                return (
                  <ul key={index} className="list-disc space-y-1 pl-5">
                    {block.items.map((entry, row) => (
                      <li key={row} className="break-words">{entry}</li>
                    ))}
                  </ul>
                );
              }
              if (block.kind === "table") {
                return (
                  <TableBox key={index} minWidth={Math.max(360, block.header.length * 150)}>
                    <thead>
                      <tr>
                        {block.header.map((cell, column) => (
                          <th key={column} scope="col" className={th}>{cell}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {block.rows.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                          {row.map((cell, column) => (
                            <td key={column} className={`${td} align-top`}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </TableBox>
                );
              }
              return <p key={index} className="max-w-3xl break-words">{block.text}</p>;
            })}
          </div>
        </details>
      )}
    </Section>
  );
}

// ---------------------------------------------------------------- the team's own metrics

function TeamMetrics({ workspace }: { workspace: Workspace }) {
  if (workspace.metrics.length === 0) return null;
  // The newest value of every (channel, metric) pair the team recorded.
  const latest = new Map<string, Workspace["metrics"][number]>();
  for (const row of workspace.metrics) {
    const key = `${row.channel}|${row.name}`;
    const current = latest.get(key);
    if (!current || row.day > current.day) latest.set(key, row);
  }
  const rows = [...latest.values()].sort(
    (a, b) => a.channel.localeCompare(b.channel) || a.name.localeCompare(b.name),
  );
  return (
    <Section title="Liczby zapisane przez zespół" note="Najnowsza wartość każdej miary, z dniem i źródłem, z którego zespół ją wziął.">
      <TableBox minWidth={480}>
        <thead>
          <tr>
            <th scope="col" className={th}>Kanał</th>
            <th scope="col" className={th}>Miara</th>
            <th scope="col" className={`${th} text-right`}>Wartość</th>
            <th scope="col" className={th}>Dzień</th>
            <th scope="col" className={th}>Źródło</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.channel}|${row.name}`}>
              <td className={td}>{platformLabel(row.channel)}</td>
              <td className={td}>{row.name}</td>
              <td className={`${td} text-right tabular-nums`}>{formatCount(row.value)}</td>
              <td className={`${td} tabular-nums`}>{row.day}</td>
              <td className={`${td} text-[var(--text-secondary)]`}>{row.source || "—"}</td>
            </tr>
          ))}
        </tbody>
      </TableBox>
    </Section>
  );
}
