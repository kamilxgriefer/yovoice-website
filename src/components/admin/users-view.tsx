"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";

import { useAdmin } from "@/components/admin/admin-shell";
import { ActionNotice } from "@/components/admin/fresh-sign-in";
import { AccountSanctions } from "@/components/admin/reports-view";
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
} from "@/components/admin/ui";
import {
  actionFailure,
  adminErrorMessage,
  type ActionMessage,
  assignUserRole,
  fetchUserRole,
  searchUsers,
  setUserBan,
  type DirectoryFilter,
  type DirectoryUser,
} from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/use-async";
import { ASSIGNABLE_ROLES, roleLabel } from "@/lib/admin/capabilities";
import { formatDate, shortId } from "@/lib/admin/format";
import { reasonProblem } from "@/lib/admin/sanctions";

const FILTERS: { id: DirectoryFilter; label: string }[] = [
  { id: "all", label: "Wszystkie" },
  { id: "staff", label: "Personel" },
  { id: "restricted", label: "Z ograniczeniem" },
  { id: "banned", label: "Zablokowane" },
];

export function UsersView() {
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [filter, setFilter] = useState<DirectoryFilter>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const key = `users:${filter}:${submitted}:${version}`;
  const firstPage = useCallback(() => searchUsers({ query: submitted, filter }), [submitted, filter]);
  const first = useAsync(key, firstPage);
  // Further pages from "Pokaż więcej", kept only for the same search.
  const [extra, setExtra] = useState<{ key: string; users: DirectoryUser[]; cursor: string | null } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  const appended = extra && extra.key === key ? extra : null;
  const rows = first.data ? [...first.data.users, ...(appended?.users ?? [])] : first.error ? [] : null;
  const cursor = appended ? appended.cursor : first.data?.nextCursor ?? null;
  const error = first.error ?? moreError;

  async function loadMore() {
    if (!cursor) return;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const page = await searchUsers({ query: submitted, filter, cursor });
      setExtra({ key, users: [...(appended?.users ?? []), ...page.users], cursor: page.nextCursor });
    } catch (e) {
      setMoreError(adminErrorMessage(e));
    } finally {
      setLoadingMore(false);
    }
  }

  const detailRef = useRef<HTMLElement>(null);
  function pick(uid: string) {
    setSelected(uid);
    revealDetail(detailRef.current);
  }

  function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSelected(null);
    setSubmitted(query);
  }

  return (
    <>
      <PageHeader
        title="Użytkownicy i role"
        lead="Konta, role i blokady. Listy nie pokazują adresów e-mail; adres widać tylko w karcie wybranego konta."
      />

      <form onSubmit={onSearch} className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-[1_1_320px] flex-col gap-1 text-xs text-[var(--text-tertiary)]">
          Szukaj konta: uid, e-mail albo początek nazwy lub @nicku (od 2 znaków; puste = najnowsze)
          <span className={fieldBox}>
            <input value={query} onChange={(e) => setQuery(e.target.value)} className={fieldClass} placeholder="np. @kamil" />
          </span>
        </label>
        <label className="flex flex-[0_1_200px] flex-col gap-1 text-xs text-[var(--text-tertiary)]">
          Filtr listy
          <span className={fieldBox}>
            <select
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value as DirectoryFilter);
                setSelected(null);
              }}
              className={`${fieldClass} appearance-none [color-scheme:dark]`}
            >
              {FILTERS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </span>
        </label>
        <button type="submit" className="premium-button min-h-11">
          Szukaj
        </button>
      </form>

      {error ? <ErrorBlock message={error} onRetry={() => setVersion((n) => n + 1)} /> : null}

      <div className="flex flex-wrap items-start gap-5">
        <section className={`${card} min-w-0 flex-[3_1_520px]`} aria-label="Lista kont">
          {rows === null ? <LoadingBlock /> : null}
          {rows !== null && rows.length === 0 && !error ? (
            <EmptyBlock title="Nic nie znaleziono">
              Nazwa i nick są szukane od początku, bez względu na wielkość liter. Uid i e-mail muszą być pełne.
            </EmptyBlock>
          ) : null}
          {rows && rows.length > 0 ? (
            <ul className="flex flex-col gap-2 sm:hidden" aria-label="Konta">
              {rows.map((u) => {
                const active = u.uid === selected;
                return (
                  <li key={u.uid}>
                    <button
                      type="button"
                      onClick={() => pick(u.uid)}
                      aria-pressed={active}
                      className={`${mobileRow} ${active ? "border-[var(--primary)] bg-[var(--primary)]/15" : ""}`}
                    >
                      <span className="w-full break-words font-semibold">{u.displayName || "Konto bez nazwy"}</span>
                      <span className="w-full break-all text-xs text-[var(--text-tertiary)]">
                        {u.username ? `@${u.username}` : shortId(u.uid)}
                      </span>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <Chip tone="info">{roleLabel(u.staffRole)}</Chip>
                        {u.banned ? (
                          <Chip tone="danger">Zablokowane</Chip>
                        ) : u.restricted ? (
                          <Chip tone="warning">Ograniczenie</Chip>
                        ) : (
                          <Chip tone="success">Aktywne</Chip>
                        )}
                        {u.isVip ? <Chip tone="neutral">VIP</Chip> : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {rows && rows.length > 0 ? (
            <TableBox minWidth={560} wideOnly>
              <thead>
                <tr>
                  <th scope="col" className={th} style={{ width: "40%" }}>Konto</th>
                  <th scope="col" className={th} style={{ width: "20%" }}>Rola</th>
                  <th scope="col" className={th} style={{ width: "24%" }}>Status</th>
                  <th scope="col" className={th} style={{ width: "16%" }}>Dołączył</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => {
                  const active = u.uid === selected;
                  const bg = active ? "bg-[var(--primary)]/15" : "";
                  return (
                    <tr key={u.uid}>
                      <td className={`${td} ${bg}`}>
                        <button
                          type="button"
                          onClick={() => pick(u.uid)}
                          aria-pressed={active}
                          className="focus-ring flex min-h-11 w-full flex-col items-start justify-center text-left"
                        >
                          <span className="font-semibold">{u.displayName || "Konto bez nazwy"}</span>
                          <span className="text-xs text-[var(--text-tertiary)]">
                            {u.username ? `@${u.username}` : shortId(u.uid)}
                          </span>
                        </button>
                      </td>
                      <td className={`${td} ${bg}`}>{roleLabel(u.staffRole)}</td>
                      <td className={`${td} ${bg}`}>
                        <span className="flex flex-wrap gap-1.5">
                          {u.banned ? (
                            <Chip tone="danger">Zablokowane</Chip>
                          ) : u.restricted ? (
                            <Chip tone="warning">Ograniczenie</Chip>
                          ) : (
                            <Chip tone="success">Aktywne</Chip>
                          )}
                          {u.isVip ? <Chip tone="neutral">VIP</Chip> : null}
                        </span>
                      </td>
                      <td className={`${td} ${bg} text-[var(--text-secondary)]`}>{formatDate(u.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </TableBox>
          ) : null}
          {cursor ? (
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => void loadMore()}
              className="premium-button-secondary focus-ring mt-4 min-h-11 disabled:opacity-60"
            >
              {loadingMore ? "Wczytuję…" : "Pokaż więcej"}
            </button>
          ) : null}
        </section>

        <section
          ref={detailRef}
          tabIndex={-1}
          className={`${card} min-w-0 flex-[2_1_340px] scroll-mt-4 outline-none`}
          aria-label="Wybrane konto"
        >
          {selected ? (
            <UserDetail key={selected} uid={selected} onChanged={() => setVersion((n) => n + 1)} />
          ) : (
            <EmptyBlock title="Wybierz konto">Karta pokaże rolę, blokady i dostępne działania.</EmptyBlock>
          )}
        </section>
      </div>

      <RoleMatrix />
    </>
  );
}

function UserDetail({ uid, onChanged }: { uid: string; onChanged: () => void }) {
  const { user } = useAdmin();
  const [reload, setReload] = useState(0);
  const loadRecord = useCallback(() => fetchUserRole(uid), [uid]);
  const request = useAsync(`user:${uid}:${reload}`, loadRecord);
  const record = request.data ?? null;
  const error = request.error;
  // The role picker starts at the account's current role and follows it
  // after every reload, until the owner picks something else.
  const [picked, setPicked] = useState<{ base: string; role: string } | null>(null);
  const role = record && picked && picked.base === record.role ? picked.role : record?.role ?? "user";
  const setRole = (next: string) => record && setPicked({ base: record.role, role: next });
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<ActionMessage | null>(null);

  if (error) return <ErrorBlock message={error} />;
  if (!record) return <LoadingBlock />;

  const protectedOwner = record.role === "superAdmin";
  const self = record.uid === user.uid;

  async function saveRole() {
    if (!record) return;
    const problem = reasonProblem(reason);
    if (problem) return setMessage({ tone: "danger", text: problem });
    setBusy("role");
    setMessage(null);
    try {
      await assignUserRole({ uid: record.uid, role, reason, expectedRole: record.role });
      setMessage({ tone: "success", text: `Rola zmieniona: ${roleLabel(role)}.` });
      setReason("");
      setReload((n) => n + 1);
      onChanged();
    } catch (e) {
      setMessage(actionFailure(e));
    } finally {
      setBusy(null);
    }
  }

  async function liftBan() {
    if (!record) return;
    const problem = reasonProblem(reason);
    if (problem) return setMessage({ tone: "danger", text: problem });
    setBusy("lift");
    setMessage(null);
    try {
      await setUserBan({ uid: record.uid, banned: false, reason });
      setMessage({ tone: "success", text: "Blokada zdjęta." });
      setReason("");
      setReload((n) => n + 1);
      onChanged();
    } catch (e) {
      setMessage(actionFailure(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="min-w-0">
        <h2 className="truncate text-lg font-bold">{record.displayName || "Konto bez nazwy"}</h2>
        <p className="text-sm text-[var(--text-tertiary)]">
          {record.username ? `@${record.username} · ` : ""}
          <span className="font-mono text-xs">{record.uid}</span>
        </p>
        <p className="mt-1 break-all text-sm text-[var(--text-secondary)]">{record.email ?? "bez adresu e-mail"}</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Chip tone="info">{roleLabel(record.role)}</Chip>
        {record.banned ? <Chip tone="danger">Zablokowane</Chip> : <Chip tone="success">Aktywne</Chip>}
      </div>

      <ActionNotice message={message} />

      {protectedOwner || self ? (
        <Notice tone="info">
          {protectedOwner
            ? "Konto właściciela jest chronione: roli superAdmin nie da się nadać ani zmienić z konsoli."
            : "To Twoje konto. Zmian ról i blokad dla siebie nie robi się z konsoli."}
        </Notice>
      ) : (
        <>
          <label className="flex flex-col gap-1 text-xs text-[var(--text-tertiary)]">
            Powód zmiany (wymagany, trafia do dziennika)
            <span className={fieldBox}>
              <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} className={fieldClass} />
            </span>
          </label>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-1 basis-44 flex-col gap-1 text-xs text-[var(--text-tertiary)]">
              Rola
              <span className={fieldBox}>
                <select value={role} onChange={(e) => setRole(e.target.value)} className={`${fieldClass} appearance-none [color-scheme:dark]`}>
                  {ASSIGNABLE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {roleLabel(r)}
                    </option>
                  ))}
                </select>
              </span>
            </label>
            <button
              type="button"
              disabled={!!busy || role === record.role}
              onClick={saveRole}
              className="premium-button min-h-11 disabled:opacity-60"
            >
              {busy === "role" ? "Zapisuję…" : "Zapisz rolę"}
            </button>
          </div>
          {record.banned ? (
            <button
              type="button"
              disabled={!!busy}
              onClick={liftBan}
              className="premium-button-secondary focus-ring min-h-11 disabled:opacity-60"
            >
              {busy === "lift" ? "Zdejmuję…" : "Zdejmij blokadę"}
            </button>
          ) : null}
        </>
      )}

      {!protectedOwner && !self && !record.banned ? (
        <AccountSanctions uid={record.uid} name={record.displayName} />
      ) : null}
    </div>
  );
}

const MATRIX: { section: string; cells: string[] }[] = [
  { section: "Przegląd", cells: ["pełny", "—", "—", "—", "—", "—"] },
  { section: "Zgłoszenia", cells: ["wszystkie", "wszystkie kolejki", "przejmowanie i decyzje", "—", "—", "—"] },
  { section: "Kary i blokady", cells: ["także na stałe", "do 30 dni, zdejmowanie", "do 24 h", "—", "—", "—"] },
  { section: "Użytkownicy i role", cells: ["pełny", "—", "—", "wkrótce", "—", "—"] },
  { section: "Dziennik audytu", cells: ["pełny", "—", "—", "—", "wkrótce", "—"] },
  { section: "Wzrost i marketing", cells: ["pełny, z decyzjami", "—", "—", "—", "—", "podgląd i szkice postów"] },
  { section: "Integracje", cells: ["pełny", "—", "—", "—", "—", "tylko stan połączeń"] },
];

const MATRIX_ROLES = ["Właściciel", "superModerator", "Moderator", "Support", "Audytor", "Marketing"];

function RoleMatrix() {
  return (
    <section className={card} aria-labelledby="role-matrix-title">
      <h2 id="role-matrix-title" className="text-lg font-bold">
        Role i dostęp
      </h2>
      <p className="mt-1 text-sm text-[var(--text-secondary)]">
        Tak liczy uprawnienia serwer (getMyStaffCapabilities). „Wkrótce” oznacza, że rola ma to w macierzy,
        ale funkcja serwera jeszcze jej nie wpuszcza.
      </p>
      <dl className="mt-4 flex flex-col divide-y divide-[var(--border)] sm:hidden">
        {MATRIX.map((row) => (
          <div key={row.section} className="flex flex-col gap-1 py-3 text-sm">
            <dt className="font-semibold">{row.section}</dt>
            {row.cells.map((cell, i) =>
              cell === "—" ? null : (
                <dd key={i} className="text-[var(--text-secondary)]">
                  {MATRIX_ROLES[i]}: {cell}
                </dd>
              ),
            )}
          </div>
        ))}
      </dl>
      <div className="mt-4">
        <TableBox minWidth={880} wideOnly>
          <thead>
            <tr>
              <th scope="col" className={th} style={{ width: "18%" }}>Sekcja</th>
              <th scope="col" className={th} style={{ width: "15%" }}>Właściciel</th>
              <th scope="col" className={th} style={{ width: "16%" }}>superModerator</th>
              <th scope="col" className={th} style={{ width: "16%" }}>Moderator</th>
              <th scope="col" className={th} style={{ width: "10%" }}>Support</th>
              <th scope="col" className={th} style={{ width: "10%" }}>Audytor</th>
              <th scope="col" className={th} style={{ width: "15%" }}>Marketing</th>
            </tr>
          </thead>
          <tbody>
            {MATRIX.map((row) => (
              <tr key={row.section}>
                <th scope="row" className={`${td} text-left font-semibold`}>
                  {row.section}
                </th>
                {row.cells.map((cell, i) => (
                  <td key={i} className={`${td} ${cell === "—" ? "text-[var(--text-tertiary)]" : ""}`}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </TableBox>
      </div>
    </section>
  );
}
