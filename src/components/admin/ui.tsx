import type { ReactNode } from "react";

/**
 * Small building blocks of the YO Voice Console, drawn only with the site's
 * semantic tokens (src/app/globals.css), so the console follows the palette
 * the design-system test pins.
 */

export const card =
  "rounded-[24px] border border-[var(--border)] bg-[var(--surface)]/85 p-5 sm:p-6";

export const fieldClass = "glass-field__input";
/** The field's box. Its own text size, because the input inherits the
 *  font of the (small) label it sits in. */
export const fieldBox = "glass-field text-base text-[var(--foreground)]";

export function PageHeader({
  title,
  lead,
  actions,
}: {
  title: string;
  lead?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold leading-tight text-[var(--foreground)]">{title}</h1>
        {lead ? (
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">{lead}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "live";

const toneClass: Record<Tone, string> = {
  neutral: "bg-[var(--surface-raised)] text-[var(--text-secondary)]",
  info: "bg-[var(--info-surface)] text-[var(--info)]",
  success: "bg-[var(--success-surface)] text-[var(--success)]",
  warning: "bg-[var(--warning-surface)] text-[var(--warning)]",
  danger: "bg-[var(--danger-surface)] text-[var(--error)]",
  live: "bg-[var(--danger-surface)] text-[var(--error)]",
};

export function Chip({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex min-h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold ${toneClass[tone]}`}
    >
      {children}
    </span>
  );
}

export function StatTile({
  label,
  value,
  note,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  tone?: "neutral" | "danger";
}) {
  return (
    <div
      className={`flex min-w-0 flex-1 basis-40 flex-col gap-1 rounded-[20px] border p-4 ${
        tone === "danger"
          ? "border-[var(--error)]/40 bg-[var(--danger-surface)]"
          : "border-[var(--border)] bg-[var(--surface)]/85"
      }`}
    >
      <span className="text-[13px] text-[var(--text-secondary)]">{label}</span>
      <span className="text-3xl font-bold tabular-nums leading-9 text-[var(--foreground)]">{value}</span>
      {note ? <span className="text-xs text-[var(--text-secondary)]">{note}</span> : null}
    </div>
  );
}

export function Notice({
  tone = "info",
  title,
  children,
  action,
}: {
  tone?: "info" | "warning" | "danger" | "success";
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  const t = toneClass[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`flex flex-wrap items-start gap-3 rounded-[18px] p-4 text-sm leading-6 ${t}`}
    >
      <div className="min-w-0 flex-1 basis-60">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className="text-[var(--foreground)]/90">{children}</div> : null}
      </div>
      {action}
    </div>
  );
}

export function LoadingBlock({ label = "Wczytuję…" }: { label?: string }) {
  return (
    <div className="flex min-h-32 items-center justify-center" role="status" aria-live="polite">
      <span className="text-sm text-[var(--text-tertiary)]">{label}</span>
    </div>
  );
}

export function EmptyBlock({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex min-h-32 flex-col items-center justify-center gap-1 px-4 py-8 text-center">
      <p className="font-semibold text-[var(--foreground)]">{title}</p>
      {children ? <p className="max-w-md text-sm text-[var(--text-secondary)]">{children}</p> : null}
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Notice
      tone="danger"
      title="Nie udało się wczytać"
      action={
        onRetry ? (
          <button type="button" onClick={onRetry} className="premium-button-secondary focus-ring min-h-11">
            Spróbuj ponownie
          </button>
        ) : undefined
      }
    >
      {message}
    </Notice>
  );
}

/** A real table that scrolls sideways inside its card on narrow screens. */
/** A table from the `sm` width up; narrow screens get the view's card list. */
export function TableBox({
  children,
  minWidth = 640,
  wideOnly = false,
}: {
  children: ReactNode;
  minWidth?: number;
  wideOnly?: boolean;
}) {
  return (
    <div className={`-mx-1 overflow-x-auto px-1 ${wideOnly ? "hidden sm:block" : ""}`}>
      <table className="w-full border-separate border-spacing-0 text-sm" style={{ minWidth }}>
        {children}
      </table>
    </div>
  );
}

export const th =
  "border-b border-[var(--border)] px-3 pb-2.5 text-left text-xs font-semibold tracking-wide text-[var(--text-tertiary)]";
export const td = "border-b border-[var(--border)]/70 px-3 py-3 align-middle text-[var(--foreground)]";

/** One tappable row of a narrow-screen card list. */
export const mobileRow =
  "focus-ring flex min-h-11 w-full flex-col items-start gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-left text-sm";

/**
 * Where a list and its detail sit one above the other, a tap on the list
 * would change nothing visible: bring the detail into view and focus it.
 */
export function revealDetail(element: HTMLElement | null) {
  if (!element) return;
  requestAnimationFrame(() => {
    const top = element.getBoundingClientRect().top;
    element.focus({ preventScroll: true });
    if (top > window.innerHeight * 0.6 || top < 0) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      element.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }
  });
}
