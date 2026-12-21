"use client";

import { usePathname } from "next/navigation";

import { SpokenTitle } from "@/components/auth/spoken-title";
import { AUTH_MODE_VOICE, authModeFromPath, type AuthMode } from "@/lib/auth/auth-mode";

/**
 * The spoken title and the mode note above the switch, in the single
 * left-aligned column of the "Wstęga" auth surface (phone and desktop alike;
 * only the size differs). Log in and Create account only: the mail-action
 * pages carry their own headings.
 */
export function AuthVoiceHeader() {
  const mode = authModeFromPath(usePathname());
  if (!mode) return null;
  const voice = AUTH_MODE_VOICE[mode];
  return (
    <div className="auth-title-frame mt-16 lg:mt-8">
      <SpokenTitle text={voice.title} className="auth-spoken--wstega" />
      <AuthModeNotes mode={mode} className="mt-2 text-sm leading-[1.5] text-text-secondary" />
    </div>
  );
}

/** Both notes stay mounted and cross-fade, so the line below the title never
 * collapses and re-grows while the title is being said. Decorative: the page
 * repeats the current note for assistive technology. */
function AuthModeNotes({ mode, className }: { mode: AuthMode; className?: string }) {
  return (
    <p aria-hidden="true" className={`auth-notes ${className ?? ""}`}>
      {(Object.keys(AUTH_MODE_VOICE) as AuthMode[]).map((key) => (
        <span key={key} data-active={key === mode ? "" : undefined} className="auth-notes__note">
          {AUTH_MODE_VOICE[key].note}
        </span>
      ))}
    </p>
  );
}
