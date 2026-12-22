"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { Notice } from "@/components/admin/ui";
import { useAuth } from "@/hooks/use-auth";
import type { ActionMessage } from "@/lib/admin/errors";

/**
 * The server lets sensitive actions through only after a sign-in from the
 * last five minutes. This says so and offers that sign-in, returning to the
 * page the person was on, instead of leaving a dead end.
 */
export function FreshSignInNotice({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { signOut } = useAuth();
  const [leaving, setLeaving] = useState(false);

  return (
    <Notice
      tone="warning"
      title="Potrzebne świeże logowanie"
      action={
        <button
          type="button"
          disabled={leaving}
          onClick={() => {
            setLeaving(true);
            void signOut().then(() => router.replace(`/login?redirect=${encodeURIComponent(pathname || "/admin")}`));
          }}
          className="premium-button min-h-11 disabled:opacity-60"
        >
          {leaving ? "Wylogowuję…" : "Zaloguj ponownie"}
        </button>
      }
    >
      {children}
    </Notice>
  );
}

/** The result of an action: saved, refused, or refused until a new sign-in. */
export function ActionNotice({ message }: { message: ActionMessage | null }) {
  if (!message) return null;
  if (message.freshSignIn) return <FreshSignInNotice>{message.text}</FreshSignInNotice>;
  return <Notice tone={message.tone === "success" ? "success" : "danger"}>{message.text}</Notice>;
}
