"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { ErrorBlock, Notice, card } from "@/components/admin/ui";
import type { MarketingFailure } from "@/lib/admin/marketing";

/** A titled block of the growth pages. */
export function Section({
  title,
  note,
  actions,
  children,
}: {
  title: string;
  note?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={card}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold leading-snug text-[var(--foreground)]">{title}</h2>
          {note ? <p className="mt-1 max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">{note}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** A program that is not connected yet is a state to explain, with the way out. */
export function NotConnectedNotice({ program, what }: { program: string; what: string }) {
  return (
    <Notice
      tone="info"
      title={`${program} nie jest jeszcze połączony`}
      action={
        <Link href="/admin/integrations" className="premium-button-secondary focus-ring inline-flex min-h-11 items-center">
          Otwórz Integracje
        </Link>
      }
    >
      {what}
    </Notice>
  );
}

export function FailureBlock({ failure, onRetry }: { failure: MarketingFailure; onRetry: () => void }) {
  return <ErrorBlock message={failure.message} onRetry={onRetry} />;
}
