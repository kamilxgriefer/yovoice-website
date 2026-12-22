import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { APP_ENTRY_PATH } from "@/lib/auth/auth-redirect";

/**
 * Where YO Voice runs, on the account's Downloads page: the web app first,
 * because it works today, then one plain line for everything else. No row
 * offers a button it cannot keep: there are no store pages and no installers.
 * The app's repository is private, so there is no source link here either.
 */
const others = [
  {
    name: "iPhone and Android",
    text: "The phone apps are in testing. When they are ready for everyone, you will find them here.",
  },
  {
    name: "Windows",
    text: "Desktop installers are not available yet. Use YO Voice in your browser.",
  },
  {
    name: "Mac",
    text: "Desktop installers are not available yet. Use YO Voice in your browser.",
  },
] as const;

export function PlatformSelector() {
  return (
    <div className="max-w-3xl">
      <h2 className="display-card">In your browser</h2>
      <p className="mt-2 text-base leading-normal text-text-secondary">
        Works now, on a phone or a computer, with nothing to install.
      </p>
      <Link href={APP_ENTRY_PATH} className="premium-button focus-ring mt-5">
        Open YO Voice <ArrowRight className="arrow-nudge size-4" aria-hidden="true" />
      </Link>

      <ul className="mt-10 border-t border-border">
        {others.map(({ name, text }) => (
          <li key={name} className="grid gap-1 border-b border-border py-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6">
            <h2 className="text-base font-semibold text-foreground">{name}</h2>
            <p className="text-base leading-normal text-text-secondary">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
