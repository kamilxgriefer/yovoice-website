/** Polish date and time wording for the console. */

const dateTime = new Intl.DateTimeFormat("pl-PL", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const dateOnly = new Intl.DateTimeFormat("pl-PL", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

function asDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDateTime(value: Date | string | null | undefined): string {
  const d = asDate(value);
  return d ? dateTime.format(d) : "—";
}

export function formatDate(value: Date | string | null | undefined): string {
  const d = asDate(value);
  return d ? dateOnly.format(d) : "—";
}

export function timeAgo(value: Date | string | null | undefined, now = new Date()): string {
  const d = asDate(value);
  if (!d) return "—";
  const minutes = Math.round((now.getTime() - d.getTime()) / 60000);
  if (minutes < 1) return "przed chwilą";
  if (minutes < 60) return `${minutes} min temu`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h temu`;
  const days = Math.round(hours / 24);
  if (days === 1) return "wczoraj";
  if (days < 7) return `${days} dni temu`;
  return formatDate(d);
}

/** A uid is shown shortened, never as a name. */
export function shortId(id: string | null | undefined): string {
  if (!id) return "—";
  return id.length > 8 ? `${id.slice(0, 6)}…` : id;
}
