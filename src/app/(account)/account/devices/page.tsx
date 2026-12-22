"use client";

import { Monitor } from "lucide-react";

import { useAuth } from "@/hooks/use-auth";

import s from "../account.module.css";

export default function DevicesPage() {
  const { user, signOut } = useAuth();
  if (!user) return null;

  const lastSignIn = user.metadata.lastSignInTime
    ? new Date(user.metadata.lastSignInTime).toLocaleString()
    : "Unknown";

  return (
    <div>
      <h1 className="display-section">Devices & sessions</h1>
      <p className={s.lead}>
        You can see and end the session in this browser. A list of your other
        devices isn&apos;t available here yet.
      </p>

      <div className="panel mt-6 flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <Monitor className="size-7 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
          <div>
            <p className="text-lg font-semibold">This browser</p>
            <p className="mt-1 text-[.9375rem] text-text-secondary">Last sign-in: {lastSignIn}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => signOut()}
          className="premium-button-secondary focus-ring shrink-0"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
