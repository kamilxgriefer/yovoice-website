"use client";

import { useCallback, useState, type FormEvent } from "react";

import { useAdmin } from "@/components/admin/admin-shell";
import { FailureBlock, NotConnectedNotice, Section } from "@/components/admin/growth-parts";
import { Chip, EmptyBlock, LoadingBlock, Notice, fieldBox, fieldClass } from "@/components/admin/ui";
import {
  MAX_DRAFT_LENGTH,
  formatCount,
  groupPostsByDay,
  isUnpublished,
  notConnected,
  platformLabel,
  postState,
  type SocialChannel,
  type SocialPost,
} from "@/lib/admin/marketing";
import {
  createSocialDraft,
  deleteSocialPost,
  fetchChannelAnalytics,
  fetchSocialOverview,
  marketingFailure,
  setSocialPostStatus,
} from "@/lib/admin/marketing-api";
import { useMarketingData } from "@/lib/admin/use-marketing";

const dayHeading = new Intl.DateTimeFormat("pl-PL", { weekday: "long", day: "numeric", month: "long" });
const hourMinute = new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit" });

function dayLabel(day: string): string {
  if (!day) return "Bez daty";
  const label = dayHeading.format(new Date(`${day}T12:00:00`));
  return `${label.charAt(0).toUpperCase()}${label.slice(1)}`;
}

function postTime(post: SocialPost): string {
  const date = post.publishDate ? new Date(post.publishDate) : null;
  return date && !Number.isNaN(date.getTime()) ? hourMinute.format(date) : "—";
}

export function SocialPanel() {
  const { capabilities } = useAdmin();
  const { data, failure, loading, reload } = useMarketingData("social", fetchSocialOverview);

  if (notConnected(failure)) {
    return (
      <NotConnectedNotice
        program="Postiz"
        what="Postiz trzyma połączenia z TikTokiem, Instagramem, YouTube, X i Redditem i publikuje zaplanowane posty. Po połączeniu zobaczysz tu kanały, ich statystyki i kalendarz."
      />
    );
  }
  if (!data) {
    return failure ? <FailureBlock failure={failure} onRetry={reload} /> : <LoadingBlock label="Pytam Postiz…" />;
  }

  const days = groupPostsByDay(data.posts);

  return (
    <>
      {failure ? <FailureBlock failure={failure} onRetry={reload} /> : null}

      <Section
        title="Kanały"
        note="Konta połączone w Postiz. Nowy kanał dodasz w Integracjach."
        actions={
          <button type="button" onClick={reload} disabled={loading} className="premium-button-secondary focus-ring min-h-11 disabled:opacity-60">
            {loading ? "Odświeżam…" : "Odśwież"}
          </button>
        }
      >
        {data.channels.length === 0 ? (
          <EmptyBlock title="Postiz nie ma jeszcze żadnego kanału">
            Otwórz Integracje i połącz pierwszy kanał, na przykład TikTok.
          </EmptyBlock>
        ) : (
          <ul className="space-y-2">
            {data.channels.map((channel) => (
              <ChannelRow key={channel.id} channel={channel} />
            ))}
          </ul>
        )}
      </Section>

      <Section
        title="Kalendarz"
        note="Posty z ostatniego tygodnia i na najbliższe 30 dni, tak jak ma je Postiz."
      >
        {days.length === 0 ? (
          <EmptyBlock title="Kalendarz jest pusty">
            {capabilities.draftSocialPosts
              ? "Zapisz pierwszy szkic w formularzu poniżej."
              : "Nie ma jeszcze żadnego posta."}
          </EmptyBlock>
        ) : (
          <div className="space-y-5">
            {days.map((day) => (
              <div key={day.day || "undated"}>
                <h3 className="text-sm font-semibold text-[var(--text-secondary)]">{dayLabel(day.day)}</h3>
                <ul className="mt-2 space-y-2">
                  {day.posts.map((post) => (
                    <PostRow key={post.id} post={post} canManage={capabilities.approveMarketing} onChanged={reload} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Section>

      {capabilities.draftSocialPosts ? <DraftForm channels={data.channels} onSaved={reload} /> : null}
    </>
  );
}

// ---------------------------------------------------------------- channels

const RANGES = [7, 30, 90] as const;

function ChannelRow({ channel }: { channel: SocialChannel }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-48">
          <p className="break-words font-semibold text-[var(--foreground)]">{channel.name || platformLabel(channel.identifier)}</p>
          <p className="text-sm text-[var(--text-secondary)]">
            {platformLabel(channel.identifier)}
            {channel.profile ? ` · @${channel.profile.replace(/^@/, "")}` : ""}
          </p>
        </div>
        {channel.disabled ? <Chip tone="warning">Wyłączony w Postiz</Chip> : <Chip tone="success">Połączony</Chip>}
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="premium-button-secondary focus-ring min-h-11"
        >
          {open ? "Ukryj statystyki" : "Statystyki"}
        </button>
      </div>
      {open ? <ChannelAnalytics channelId={channel.id} /> : null}
    </li>
  );
}

function ChannelAnalytics({ channelId }: { channelId: string }) {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const load = useCallback(() => fetchChannelAnalytics(channelId, days), [channelId, days]);
  const { data, failure, loading, reload } = useMarketingData(`analytics:${channelId}:${days}`, load);

  return (
    <div className="mt-3 border-t border-[var(--border)]/70 pt-3">
      <div role="group" aria-label="Okres statystyk" className="flex flex-wrap gap-1.5">
        {RANGES.map((range) => (
          <button
            key={range}
            type="button"
            aria-pressed={range === days}
            onClick={() => setDays(range)}
            className={`focus-ring min-h-11 rounded-full border px-3.5 text-sm font-semibold ${
              range === days
                ? "border-[var(--accent)] bg-[var(--surface-raised)] text-[var(--foreground)]"
                : "border-[var(--border)] text-[var(--text-secondary)]"
            }`}
          >
            {range} dni
          </button>
        ))}
      </div>
      {failure ? (
        <div className="mt-3">
          <FailureBlock failure={failure} onRetry={reload} />
        </div>
      ) : !data || loading ? (
        <LoadingBlock label="Pytam Postiz o statystyki…" />
      ) : data.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--text-secondary)]">
          Ta platforma nie udostępnia statystyk przez Postiz albo kanał nie ma jeszcze danych z tego okresu.
        </p>
      ) : (
        <dl className="mt-3 flex flex-wrap gap-2">
          {data.map((metric) => (
            <div key={metric.label} className="min-w-0 flex-1 basis-36 rounded-xl border border-[var(--border)] bg-[var(--surface)]/85 p-3">
              <dt className="text-[13px] text-[var(--text-secondary)]">
                {metric.label}
                {metric.average ? " (średnia)" : ""}
              </dt>
              <dd className="mt-0.5 text-2xl font-bold tabular-nums text-[var(--foreground)]">
                {metric.total === null ? "—" : formatCount(Math.round(metric.total * 100) / 100)}
              </dd>
              {metric.percentageChange !== null ? (
                <dd className="text-xs text-[var(--text-secondary)]">
                  {metric.percentageChange === 0
                    ? "bez zmiany"
                    : `${metric.percentageChange > 0 ? "wzrost" : "spadek"} o ${formatCount(Math.abs(Math.round(metric.percentageChange * 10) / 10))}%`}
                  {" wobec poprzedniego okresu"}
                </dd>
              ) : null}
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- calendar

type PostAction = "schedule" | "draft" | "delete";

function PostRow({ post, canManage, onChanged }: { post: SocialPost; canManage: boolean; onChanged: () => void }) {
  const [busy, setBusy] = useState<PostAction | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const state = postState(post.state);

  const run = async (action: PostAction) => {
    setBusy(action);
    setError(null);
    try {
      if (action === "delete") await deleteSocialPost(post.id);
      else await setSocialPostStatus(post.id, action);
      setConfirmDelete(false);
      onChanged();
    } catch (failure) {
      setError(marketingFailure(failure).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <li className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
        <span className="font-semibold tabular-nums text-[var(--foreground)]">{postTime(post)}</span>
        <span className="text-[var(--text-secondary)]">
          {platformLabel(post.channel.identifier)}
          {post.channel.name ? ` · ${post.channel.name}` : ""}
        </span>
        <Chip tone={state.tone}>{state.label}</Chip>
      </div>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-[var(--foreground)]">
        {post.content || "Post bez tekstu (sam obraz albo wideo)."}
      </p>
      {post.error ? (
        <p className="mt-2 text-sm text-[var(--error)]">Postiz zgłasza: {post.error}</p>
      ) : null}
      {post.releaseUrl ? (
        <a
          href={post.releaseUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="focus-ring mt-2 inline-flex min-h-11 items-center rounded-lg text-sm font-semibold underline"
        >
          Zobacz opublikowany post
        </a>
      ) : null}

      {canManage && isUnpublished(post) ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {post.state === "DRAFT" ? (
            <button type="button" disabled={busy !== null} onClick={() => void run("schedule")} className="premium-button min-h-11 disabled:opacity-60">
              {busy === "schedule" ? "Planuję…" : "Zaplanuj publikację"}
            </button>
          ) : (
            <button type="button" disabled={busy !== null} onClick={() => void run("draft")} className="premium-button-secondary focus-ring min-h-11 disabled:opacity-60">
              {busy === "draft" ? "Cofam…" : "Cofnij do szkicu"}
            </button>
          )}
          {confirmDelete ? (
            <>
              <button type="button" disabled={busy !== null} onClick={() => void run("delete")} className="premium-button-secondary focus-ring min-h-11 text-[var(--error)] disabled:opacity-60">
                {busy === "delete" ? "Usuwam…" : "Tak, usuń z Postiz"}
              </button>
              <button type="button" disabled={busy !== null} onClick={() => setConfirmDelete(false)} className="premium-button-secondary focus-ring min-h-11">
                Zostaw
              </button>
            </>
          ) : (
            <button type="button" disabled={busy !== null} onClick={() => setConfirmDelete(true)} className="premium-button-secondary focus-ring min-h-11">
              Usuń
            </button>
          )}
        </div>
      ) : null}
      {post.state === "DRAFT" && canManage ? (
        <p className="mt-2 text-xs text-[var(--text-tertiary)]">
          „Zaplanuj publikację” oddaje post do kolejki Postiz: zostanie opublikowany o podanej godzinie.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-2 text-sm text-[var(--error)]">
          {error}
        </p>
      ) : null}
    </li>
  );
}

// ---------------------------------------------------------------- new draft

/** `datetime-local` value for tomorrow at 10:00, local time. */
function defaultDraftTime(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(10, 0, 0, 0);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function DraftForm({ channels, onSaved }: { channels: SocialChannel[]; onSaved: () => void }) {
  const usable = channels.filter((channel) => !channel.disabled);
  const [content, setContent] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [when, setWhen] = useState(defaultDraftTime);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const date = new Date(when);
  /** Checked when the form is sent, so "now" is the moment of sending. */
  const findProblem = (): string | null => {
    if (!content.trim()) return "Wpisz treść posta.";
    if (selected.length === 0) return "Wybierz przynajmniej jeden kanał.";
    if (Number.isNaN(date.getTime()) || date.getTime() < Date.now()) return "Wybierz datę w przyszłości.";
    return null;
  };

  const toggle = (id: string) =>
    setSelected((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const problem = findProblem();
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await createSocialDraft({ content, channelIds: selected, date });
      setContent("");
      setSelected([]);
      setSaved(true);
      onSaved();
    } catch (failure) {
      setError(marketingFailure(failure).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section
      title="Nowy szkic"
      note="Szkic trafia do Postiz jako szkic. Nie zostanie opublikowany, dopóki właściciel go nie zaplanuje."
    >
      {usable.length === 0 ? (
        <EmptyBlock title="Najpierw połącz kanał">Szkic trzeba przypisać do kanału, a Postiz nie ma jeszcze żadnego.</EmptyBlock>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-xs text-[var(--text-tertiary)]">
            Treść posta
            <span className={fieldBox}>
              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                maxLength={MAX_DRAFT_LENGTH}
                rows={5}
                className={`${fieldClass} min-h-32 resize-y py-3 leading-6`}
              />
            </span>
            <span className="tabular-nums">
              {content.length} / {MAX_DRAFT_LENGTH} znaków
            </span>
          </label>

          <fieldset>
            <legend className="text-xs text-[var(--text-tertiary)]">Kanały</legend>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {usable.map((channel) => (
                <label
                  key={channel.id}
                  className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border px-4 text-sm font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus)] ${
                    selected.includes(channel.id)
                      ? "border-[var(--accent)] bg-[var(--surface-raised)] text-[var(--foreground)]"
                      : "border-[var(--border)] text-[var(--text-secondary)]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(channel.id)}
                    onChange={() => toggle(channel.id)}
                    className="size-4 accent-[var(--accent)]"
                  />
                  {platformLabel(channel.identifier)}
                  {channel.name ? ` · ${channel.name}` : ""}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="flex max-w-xs flex-col gap-1 text-xs text-[var(--text-tertiary)]">
            Proponowana data i godzina publikacji
            <span className={fieldBox}>
              <input
                type="datetime-local"
                value={when}
                onChange={(event) => setWhen(event.target.value)}
                className={`${fieldClass} [color-scheme:dark]`}
              />
            </span>
          </label>

          {error ? <Notice tone="danger">{error}</Notice> : null}
          {saved ? <Notice tone="success">Szkic zapisany w Postiz. Jest w kalendarzu powyżej.</Notice> : null}

          <div>
            <button type="submit" disabled={saving} className="premium-button min-h-11 disabled:opacity-60">
              {saving ? "Zapisuję szkic…" : "Zapisz szkic"}
            </button>
          </div>
        </form>
      )}
    </Section>
  );
}
