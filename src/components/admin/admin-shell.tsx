"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { User } from "firebase/auth";
import {
  ArrowLeft,
  Flag,
  LayoutGrid,
  LogOut,
  Plug,
  RefreshCw,
  ScrollText,
  TrendingUp,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { useAuth } from "@/hooks/use-auth";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { fetchMyCapabilities } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/use-async";
import {
  accountRoleLabel,
  consoleSections,
  homeSection,
  type ConsoleSection,
  type ConsoleSectionId,
  type StaffCapabilities,
} from "@/lib/admin/capabilities";
import { ErrorBlock, LoadingBlock, Notice, card } from "@/components/admin/ui";
import { OWNER_EMAIL, OwnerBootstrapCard } from "@/components/admin/owner-tools";

type AdminContextValue = {
  user: User;
  capabilities: StaffCapabilities;
  sections: ConsoleSection[];
  /** Forces a fresh ID token (new role claims) and re-reads capabilities. */
  refreshSession: () => Promise<void>;
};

const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin(): AdminContextValue {
  const value = useContext(AdminContext);
  if (!value) throw new Error("useAdmin must be used inside the YO Voice Console");
  return value;
}

const ICONS: Record<ConsoleSectionId, LucideIcon> = {
  overview: LayoutGrid,
  reports: Flag,
  users: Users,
  growth: TrendingUp,
  integrations: Plug,
  audit: ScrollText,
  tools: Wrench,
};

const GROUP_LABELS: Record<ConsoleSection["group"], string | null> = {
  panel: null,
  moderation: "Moderacja",
  people: "Ludzie",
  growth: "Wzrost i marketing",
  security: "Bezpieczeństwo",
};

function sectionIdForPath(pathname: string): ConsoleSectionId | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/admin") return "overview";
  const segment = path.split("/")[2] ?? "";
  const known: ConsoleSectionId[] = ["reports", "users", "growth", "integrations", "audit", "tools"];
  return (known as string[]).includes(segment) ? (segment as ConsoleSectionId) : null;
}

type CapabilityState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; capabilities: StaffCapabilities };

async function loadCapabilities(): Promise<StaffCapabilities> {
  const capabilities = await fetchMyCapabilities();
  if (!capabilities) throw new Error("unreadable capabilities");
  return capabilities;
}

export function AdminShell({ children }: { children: ReactNode }) {
  const { user, loading } = useRequireAuth();
  const { signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);

  // One capability read per signed-in account and per "refresh session".
  const request = useAsync(user ? `${user.uid}:${attempt}` : null, loadCapabilities);
  const state: CapabilityState = request.data
    ? { status: "ready", capabilities: request.data }
    : request.error
      ? { status: "error", message: request.error }
      : { status: "loading" };

  const refreshSession = useCallback(async () => {
    if (!user) return;
    // Role claims only reach the client in a NEW token.
    await user.getIdToken(true);
    setAttempt((n) => n + 1);
  }, [user]);

  const capabilities = state.status === "ready" ? state.capabilities : null;
  const sections = useMemo(() => consoleSections(capabilities), [capabilities]);
  const home = homeSection(sections);
  const currentId = sectionIdForPath(pathname);
  const current = sections.find((s) => s.id === currentId) ?? null;

  // /admin is the owner's overview; everyone else starts in their own section.
  useEffect(() => {
    if (state.status !== "ready") return;
    if (currentId === "overview" && !current && home && home.href !== "/admin") {
      router.replace(home.href);
    }
  }, [state.status, currentId, current, home, router]);

  if (loading || !user || state.status === "loading") {
    return (
      <Frame>
        <main id="main-content" tabIndex={-1} className="outline-none">
          <LoadingBlock label="Sprawdzam uprawnienia…" />
        </main>
      </Frame>
    );
  }

  if (state.status === "error") {
    return (
      <Frame>
        <main id="main-content" tabIndex={-1} className="mx-auto max-w-xl pt-16 outline-none">
          <ErrorBlock message={state.message} onRetry={() => setAttempt((n) => n + 1)} />
        </main>
      </Frame>
    );
  }

  if (sections.length === 0) {
    const ownerEmail = (user.email ?? "").trim().toLowerCase() === OWNER_EMAIL;
    return (
      <Frame>
        <main id="main-content" tabIndex={-1} className="mx-auto max-w-xl space-y-4 pt-16 outline-none">
          {ownerEmail ? (
            <OwnerBootstrapCard onActivated={() => void refreshSession()} />
          ) : (
            <div className={card}>
              <h1 className="text-2xl font-bold">Brak dostępu do konsoli</h1>
              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                Konto {user.email ?? ""} nie ma roli personelu YO Voice. Jeśli rola
                została właśnie nadana, odśwież sesję.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void refreshSession()}
                  className="premium-button min-h-11"
                >
                  Odśwież sesję
                </button>
                <Link href="/" className="premium-button-secondary focus-ring inline-flex min-h-11 items-center">
                  Wróć na stronę
                </Link>
              </div>
            </div>
          )}
        </main>
      </Frame>
    );
  }

  let content: ReactNode;
  if (!current) {
    content =
      currentId === "overview" && home ? (
        <LoadingBlock label="Otwieram Twoją sekcję…" />
      ) : (
        <Notice tone="warning" title="Ta sekcja nie jest dostępna dla Twojej roli">
          {home ? (
            <Link href={home.href} className="font-semibold underline">
              Przejdź do: {home.label}
            </Link>
          ) : null}
        </Notice>
      );
  } else if (current.access === "soon") {
    content = <SoonPanel section={current} />;
  } else {
    content = children;
  }

  const value: AdminContextValue = {
    user,
    capabilities: state.capabilities,
    sections,
    refreshSession,
  };

  return (
    <AdminContext.Provider value={value}>
      <Frame>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-6">
          <Sidebar
            sections={sections}
            activeId={current?.id ?? null}
            account={user.displayName || user.email || "Konto"}
            roleLine={accountRoleLabel(state.capabilities)}
            ownerColor={state.capabilities.isOwner}
            onRefresh={() => void refreshSession()}
            onSignOut={() => void signOut().then(() => router.replace("/"))}
          />
          <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 space-y-6 outline-none">
            {content}
          </main>
        </div>
      </Frame>
    </AdminContext.Provider>
  );
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--background)] bg-[radial-gradient(900px_520px_at_22%_-8%,var(--background-top),transparent_62%)] text-[var(--foreground)]">
      <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6 sm:py-6">{children}</div>
    </div>
  );
}

function Sidebar({
  sections,
  activeId,
  account,
  roleLine,
  ownerColor,
  onRefresh,
  onSignOut,
}: {
  sections: ConsoleSection[];
  activeId: ConsoleSectionId | null;
  account: string;
  roleLine: string;
  ownerColor: boolean;
  onRefresh: () => void;
  onSignOut: () => void;
}) {
  const groups = (Object.keys(GROUP_LABELS) as ConsoleSection["group"][])
    .map((group) => ({ group, items: sections.filter((s) => s.group === group) }))
    .filter((g) => g.items.length > 0);

  return (
    <aside className="lg:sticky lg:top-6 lg:w-64 lg:shrink-0">
      <CompactBar
        sections={sections}
        activeId={activeId}
        account={account}
        roleLine={roleLine}
        ownerColor={ownerColor}
        onRefresh={onRefresh}
        onSignOut={onSignOut}
      />
      <nav
        aria-label="Menu konsoli"
        className="hidden flex-col gap-4 rounded-[24px] border border-[var(--border)] bg-[var(--navigation-surface)]/90 p-4 backdrop-blur lg:flex"
      >
        <div className="flex items-center gap-2.5 px-1.5">
          <span
            aria-hidden="true"
            className="size-8 shrink-0 rounded-full bg-[conic-gradient(from_200deg,var(--primary),var(--secondary),var(--brand-cyan),var(--primary))]"
          />
          <span className="flex flex-col leading-tight">
            <span className="text-[17px] font-bold">YO Voice</span>
            <span className="text-xs text-[var(--text-secondary)]">Console</span>
          </span>
        </div>

        {groups.map(({ group, items }) => (
          <div key={group} className="flex flex-col gap-1.5">
            {GROUP_LABELS[group] ? (
              <span className="px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
                {GROUP_LABELS[group]}
              </span>
            ) : null}
            <ul className="flex flex-wrap gap-1">
              {items.map((section) => {
                const Icon = ICONS[section.id];
                const active = section.id === activeId;
                return (
                  <li key={section.id} className="min-w-0 flex-[1_1_150px]">
                    <Link
                      href={section.href}
                      aria-current={active ? "page" : undefined}
                      className={`focus-ring flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-semibold transition-colors ${
                        active
                          ? "bg-[var(--primary)]/25 text-[var(--foreground)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--surface-raised)] hover:text-[var(--foreground)]"
                      }`}
                    >
                      <Icon aria-hidden="true" className="size-[18px] shrink-0" strokeWidth={1.8} />
                      <span className="min-w-0 flex-1 leading-snug">{section.label}</span>
                      {section.access === "soon" ? (
                        <span className="rounded-full bg-[var(--warning-surface)] px-2 py-0.5 text-[11px] text-[var(--warning)]">
                          wkrótce
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        <div className="flex flex-col gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{account}</p>
            <p className={`text-xs font-semibold ${ownerColor ? "text-[var(--error)]" : "text-[var(--accent)]"}`}>
              {roleLine}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={onRefresh}
              className="focus-ring inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] px-2.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--foreground)]"
            >
              <RefreshCw aria-hidden="true" className="size-3.5" />
              Odśwież sesję
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="focus-ring inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] px-2.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--foreground)]"
            >
              <LogOut aria-hidden="true" className="size-3.5" />
              Wyloguj
            </button>
          </div>
          <Link
            href="/"
            className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-xl px-1 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--foreground)]"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            yovoice.app
          </Link>
        </div>
      </nav>
    </aside>
  );
}

function SoonPanel({ section }: { section: ConsoleSection }) {
  return (
    <div className={`${card} max-w-2xl space-y-3`}>
      <span className="inline-flex rounded-full bg-[var(--warning-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--warning)]">
        W przygotowaniu
      </span>
      <h1 className="text-2xl font-bold">{section.label}</h1>
      <p className="text-sm leading-6 text-[var(--text-secondary)]">{section.soonReason}</p>
      <p className="text-sm leading-6 text-[var(--text-secondary)]">
        Ta sekcja nic nie udaje: pojawi się, gdy serwer zacznie ją obsługiwać dla tej roli.
      </p>
    </div>
  );
}

/**
 * Below the desktop width the full sidebar would push every screen's
 * content a whole phone-height down: a two-line bar instead — brand,
 * account and session buttons, then the sections as a row of tabs that
 * scrolls sideways and keeps the current one in view.
 */
function CompactBar({
  sections,
  activeId,
  account,
  roleLine,
  ownerColor,
  onRefresh,
  onSignOut,
}: {
  sections: ConsoleSection[];
  activeId: ConsoleSectionId | null;
  account: string;
  roleLine: string;
  ownerColor: boolean;
  onRefresh: () => void;
  onSignOut: () => void;
}) {
  const activeRef = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [activeId]);

  const iconButton =
    "focus-ring inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--foreground)]";

  return (
    <div className="flex flex-col gap-3 rounded-[20px] border border-[var(--border)] bg-[var(--navigation-surface)]/90 p-3 backdrop-blur lg:hidden">
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="size-8 shrink-0 rounded-full bg-[conic-gradient(from_200deg,var(--primary),var(--secondary),var(--brand-cyan),var(--primary))]"
        />
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate text-[15px] font-bold">YO Voice Console</span>
          <span className="truncate text-xs">
            <span className="text-[var(--text-secondary)]">{account} · </span>
            <span className={`font-semibold ${ownerColor ? "text-[var(--error)]" : "text-[var(--accent)]"}`}>{roleLine}</span>
          </span>
        </span>
        <button type="button" onClick={onRefresh} className={iconButton} aria-label="Odśwież sesję" title="Odśwież sesję">
          <RefreshCw aria-hidden="true" className="size-4" />
        </button>
        <button type="button" onClick={onSignOut} className={iconButton} aria-label="Wyloguj" title="Wyloguj">
          <LogOut aria-hidden="true" className="size-4" />
        </button>
      </div>
      <nav aria-label="Menu konsoli">
        <ul className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
          {sections.map((section) => {
            const Icon = ICONS[section.id];
            const active = section.id === activeId;
            return (
              <li key={section.id} className="shrink-0">
                <Link
                  ref={active ? activeRef : undefined}
                  href={section.href}
                  aria-current={active ? "page" : undefined}
                  className={`focus-ring flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 text-sm font-semibold transition-colors ${
                    active
                      ? "border-[var(--primary)] bg-[var(--primary)]/25 text-[var(--foreground)]"
                      : "border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--foreground)]"
                  }`}
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.8} />
                  {section.label}
                  {section.access === "soon" ? (
                    <span className="rounded-full bg-[var(--warning-surface)] px-1.5 py-0.5 text-[10px] text-[var(--warning)]">
                      wkrótce
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
