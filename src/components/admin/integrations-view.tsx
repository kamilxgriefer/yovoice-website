"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";

import { useAdmin } from "@/components/admin/admin-shell";
import { FailureBlock } from "@/components/admin/growth-parts";
import { Chip, LoadingBlock, Notice, PageHeader, card, fieldBox, fieldClass } from "@/components/admin/ui";
import { useAuth } from "@/hooks/use-auth";
import { formatDateTime } from "@/lib/admin/format";
import {
  CONNECT_PLATFORMS,
  needsFreshSignIn,
  safeHttpsHref,
  type Integration,
  type IntegrationId,
  type MarketingFailure,
} from "@/lib/admin/marketing";
import {
  checkIntegration,
  createSyncToken,
  fetchConnectLink,
  fetchIntegrations,
  marketingFailure,
  removeIntegration,
  saveIntegration,
  sendTelegramTest,
} from "@/lib/admin/marketing-api";
import { useMarketingData } from "@/lib/admin/use-marketing";

/** Where the team's `mkt.py sync` sends its queue (functions/marketing/workspace.js). */
const SYNC_URL = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  ? `https://europe-west1-${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}.cloudfunctions.net/marketingSyncV1`
  : null;

export function IntegrationsView() {
  const { capabilities } = useAdmin();
  const { data, failure, reload } = useMarketingData("integrations", fetchIntegrations);
  const owner = capabilities.manageIntegrations;

  return (
    <>
      <PageHeader
        title="Integracje"
        lead={
          owner
            ? "Programy, z których korzysta marketing. Klucz jest sprawdzany u dostawcy, szyfrowany na serwerze i nigdy nie wraca do przeglądarki."
            : "Programy, z których korzysta marketing. Łączy je i odłącza właściciel; tu widzisz, co działa."
        }
      />

      {failure ? <FailureBlock failure={failure} onRetry={reload} /> : null}
      {!data && !failure ? <LoadingBlock /> : null}

      {data ? (
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <PostizCard integration={find(data, "postiz")} owner={owner} onChanged={reload} />
          <KeyCard
            integration={find(data, "brevo")}
            owner={owner}
            onChanged={reload}
            title="Brevo"
            purpose="E-mail: kontakty, listy i wyniki kampanii. Konsola tylko czyta; nie wysyła żadnej wiadomości."
            fields={[{ name: "apiKey", label: "Klucz API Brevo", secret: true, help: "Brevo → SMTP & API → API Keys." }]}
          />
          <TelegramCard integration={find(data, "telegram")} owner={owner} onChanged={reload} />
          <KeyCard
            integration={find(data, "calcom")}
            owner={owner}
            onChanged={reload}
            title="Cal.com"
            purpose="Link do umawiania rozmów z twórcami. Zespół wstawia go do wiadomości, które zatwierdzasz."
            fields={[{ name: "bookingUrl", label: "Link do rezerwacji", secret: false, help: "Na przykład https://cal.com/twoja-nazwa/15min." }]}
            linkField="bookingUrl"
          />
          <TeamTokenCard integration={find(data, "claudeCode")} owner={owner} onChanged={reload} />
          <TeamToolsCard />
        </div>
      ) : null}
    </>
  );
}

const find = (integrations: Integration[], provider: IntegrationId): Integration =>
  integrations.find((entry) => entry.provider === provider) ?? {
    provider,
    connected: false,
    config: {},
    keyHint: null,
    updatedAt: null,
    lastCheck: null,
  };

// ---------------------------------------------------------------- shared pieces

function CardFrame({
  title,
  purpose,
  integration,
  children,
}: {
  title: string;
  purpose: string;
  integration?: Integration;
  children?: ReactNode;
}) {
  return (
    <section className={`${card} flex flex-col gap-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <h2 className="text-lg font-bold leading-snug text-[var(--foreground)]">{title}</h2>
          <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">{purpose}</p>
        </div>
        {integration ? (
          integration.connected ? (
            <Chip tone={integration.lastCheck && !integration.lastCheck.ok ? "warning" : "success"}>
              {integration.lastCheck && !integration.lastCheck.ok ? "Połączony, ostatnie sprawdzenie nieudane" : "Połączony"}
            </Chip>
          ) : (
            <Chip>Niepołączony</Chip>
          )
        ) : null}
      </div>
      {integration?.connected ? <ConnectionFacts integration={integration} /> : null}
      {children}
    </section>
  );
}

function ConnectionFacts({ integration }: { integration: Integration }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      {integration.keyHint ? (
        <>
          <dt className="text-[var(--text-secondary)]">Klucz</dt>
          <dd className="break-all font-mono text-[13px]">{integration.keyHint}</dd>
        </>
      ) : null}
      {integration.lastCheck ? (
        <>
          <dt className="text-[var(--text-secondary)]">Sprawdzono</dt>
          <dd className="break-words">
            {formatDateTime(integration.lastCheck.at)}
            {integration.lastCheck.summary ? ` · ${integration.lastCheck.summary}` : ""}
          </dd>
        </>
      ) : null}
      {integration.updatedAt ? (
        <>
          <dt className="text-[var(--text-secondary)]">Zapisano</dt>
          <dd>{formatDateTime(integration.updatedAt)}</dd>
        </>
      ) : null}
    </dl>
  );
}

/**
 * What a failed change says. A change that needs a sign-in from the last
 * five minutes offers that sign-in instead of leaving a dead end.
 */
function FailureNotice({ failure }: { failure: MarketingFailure }) {
  const router = useRouter();
  const { signOut } = useAuth();
  const [leaving, setLeaving] = useState(false);

  if (!needsFreshSignIn(failure)) return <Notice tone="danger">{failure.message}</Notice>;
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
            void signOut().then(() => router.replace(`/login?redirect=${encodeURIComponent("/admin/integrations")}`));
          }}
          className="premium-button min-h-11 disabled:opacity-60"
        >
          {leaving ? "Wylogowuję…" : "Zaloguj ponownie"}
        </button>
      }
    >
      {failure.message}
    </Notice>
  );
}

/** Runs one change and keeps its outcome; every card uses the same wording. */
function useChange(onChanged: () => void) {
  const [busy, setBusy] = useState<string | null>(null);
  const [failure, setFailure] = useState<MarketingFailure | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const run = async (name: string, work: () => Promise<string | void>, refresh = true) => {
    setBusy(name);
    setFailure(null);
    setDone(null);
    try {
      const message = await work();
      if (message) setDone(message);
      if (refresh) onChanged();
      return true;
    } catch (error) {
      setFailure(marketingFailure(error));
      return false;
    } finally {
      setBusy(null);
    }
  };

  return { busy, failure, done, run };
}

function Outcome({ failure, done }: { failure: MarketingFailure | null; done: string | null }) {
  return (
    <>
      {failure ? <FailureNotice failure={failure} /> : null}
      {done ? <Notice tone="success">{done}</Notice> : null}
    </>
  );
}

function RemoveControl({
  busy,
  onRemove,
  label,
  ask = "Odłącz",
}: {
  busy: boolean;
  onRemove: () => void;
  label: string;
  ask?: string;
}) {
  const [confirming, setConfirming] = useState(false);
  return confirming ? (
    <>
      <button type="button" disabled={busy} onClick={onRemove} className="premium-button-secondary focus-ring min-h-11 text-[var(--error)] disabled:opacity-60">
        {busy ? "Odłączam…" : `Tak, ${label}`}
      </button>
      <button type="button" disabled={busy} onClick={() => setConfirming(false)} className="premium-button-secondary focus-ring min-h-11">
        Zostaw
      </button>
    </>
  ) : (
    <button type="button" disabled={busy} onClick={() => setConfirming(true)} className="premium-button-secondary focus-ring min-h-11">
      {ask}
    </button>
  );
}

type Field = { name: string; label: string; secret: boolean; help?: string; optional?: boolean };

/** The connect form: its values live in this component only and are cleared once saved. */
function ConnectForm({
  provider,
  fields,
  connected,
  change,
}: {
  provider: Exclude<IntegrationId, "claudeCode">;
  fields: Field[];
  connected: boolean;
  change: ReturnType<typeof useChange>;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(!connected);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const sent: Record<string, string> = {};
    for (const field of fields) {
      const value = (values[field.name] ?? "").trim();
      if (value) sent[field.name] = value;
    }
    const ok = await change.run("save", async () => {
      const answer = await saveIntegration(provider, sent);
      return answer.summary ? `Połączono (${answer.summary}).` : "Połączono.";
    });
    if (ok) {
      setValues({});
      setOpen(false);
    }
  };

  if (!open) {
    return (
      <div>
        <button type="button" onClick={() => setOpen(true)} className="premium-button-secondary focus-ring min-h-11">
          {fields.some((field) => field.secret) ? "Zmień klucz" : "Zmień link"}
        </button>
      </div>
    );
  }

  const missing = fields.some((field) => !field.optional && !(values[field.name] ?? "").trim());
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3" autoComplete="off">
      {fields.map((field) => (
        <label key={field.name} className="flex flex-col gap-1 text-xs text-[var(--text-tertiary)]">
          {field.label}
          {field.optional ? " (opcjonalnie)" : ""}
          <span className={fieldBox}>
            <input
              type={field.secret ? "password" : "text"}
              value={values[field.name] ?? ""}
              onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
              autoComplete={field.secret ? "new-password" : "off"}
              spellCheck={false}
              className={`${fieldClass} ${field.secret ? "font-mono text-sm" : ""}`}
            />
          </span>
          {field.help ? <span>{field.help}</span> : null}
        </label>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={change.busy !== null || missing} className="premium-button min-h-11 disabled:opacity-60">
          {change.busy === "save" ? "Sprawdzam i zapisuję…" : connected ? "Zapisz zmianę" : "Połącz"}
        </button>
        {connected ? (
          <button type="button" onClick={() => setOpen(false)} className="premium-button-secondary focus-ring min-h-11">
            Anuluj
          </button>
        ) : null}
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- one-key programs

function KeyCard({
  integration,
  owner,
  onChanged,
  title,
  purpose,
  fields,
  linkField,
}: {
  integration: Integration;
  owner: boolean;
  onChanged: () => void;
  title: string;
  purpose: string;
  fields: Field[];
  linkField?: string;
}) {
  const change = useChange(onChanged);
  const provider = integration.provider as Exclude<IntegrationId, "claudeCode">;
  const link = linkField ? safeHttpsHref(integration.config[linkField]) : null;

  return (
    <CardFrame title={title} purpose={purpose} integration={integration}>
      {link ? (
        <a href={link} target="_blank" rel="noopener noreferrer" className="focus-ring break-all rounded text-sm font-semibold underline">
          {link}
        </a>
      ) : null}
      {owner ? (
        <>
          <ConnectForm provider={provider} fields={fields} connected={integration.connected} change={change} />
          {integration.connected ? (
            <div className="flex flex-wrap gap-2">
              {linkField ? null : (
                <button
                  type="button"
                  disabled={change.busy !== null}
                  onClick={() =>
                    void change.run("check", async () => {
                      const answer = await checkIntegration(provider);
                      return answer.summary ? `Połączenie działa (${answer.summary}).` : "Połączenie działa.";
                    })
                  }
                  className="premium-button-secondary focus-ring min-h-11 disabled:opacity-60"
                >
                  {change.busy === "check" ? "Sprawdzam…" : "Sprawdź połączenie"}
                </button>
              )}
              <RemoveControl
                busy={change.busy === "remove"}
                label="odłącz"
                onRemove={() => void change.run("remove", async () => void (await removeIntegration(provider)))}
              />
            </div>
          ) : null}
          <Outcome failure={change.failure} done={change.done} />
        </>
      ) : null}
    </CardFrame>
  );
}

// ---------------------------------------------------------------- Postiz

function PostizCard({ integration, owner, onChanged }: { integration: Integration; owner: boolean; onChanged: () => void }) {
  const change = useChange(onChanged);
  const [connect, setConnect] = useState<{ label: string; url: string } | null>(null);
  const first = CONNECT_PLATFORMS.slice(0, 5);
  const more = CONNECT_PLATFORMS.slice(5);

  const askLink = (platform: { identifier: string; label: string }) =>
    void change.run(
      `link:${platform.identifier}`,
      async () => {
        setConnect(null);
        const url = await fetchConnectLink(platform.identifier);
        setConnect({ label: platform.label, url });
      },
      false,
    );

  const platformButton = (platform: { identifier: string; label: string }) => (
    <button
      key={platform.identifier}
      type="button"
      disabled={change.busy !== null}
      onClick={() => askLink(platform)}
      className="premium-button-secondary focus-ring min-h-11 disabled:opacity-60"
    >
      {change.busy === `link:${platform.identifier}` ? "Przygotowuję…" : `Połącz ${platform.label}`}
    </button>
  );

  return (
    <CardFrame
      title="Postiz"
      purpose="Publikowanie w social mediach. Postiz trzyma połączenia z platformami i publikuje to, co zaplanujesz; konsola nie dostaje haseł ani tokenów TikToka czy Instagrama."
      integration={integration}
    >
      {integration.connected && integration.config.apiBase ? (
        <p className="break-all text-sm text-[var(--text-secondary)]">Adres: {integration.config.apiBase}</p>
      ) : null}
      {owner ? (
        <>
          <ConnectForm
            provider="postiz"
            connected={integration.connected}
            change={change}
            fields={[
              { name: "apiKey", label: "Klucz API Postiz", secret: true, help: "Postiz → Settings → Public API." },
              {
                name: "apiBase",
                label: "Adres własnej instalacji",
                secret: false,
                optional: true,
                help: "Zostaw puste, jeśli używasz Postiz w chmurze.",
              },
            ]}
          />
          {integration.connected ? (
            <>
              <div>
                <h3 className="text-sm font-semibold text-[var(--foreground)]">Dodaj kanał</h3>
                <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
                  Przycisk przygotowuje stronę Postiz, na której logujesz się na platformie i zgadzasz na publikowanie.
                </p>
                <div className="mt-2 flex flex-wrap gap-2">{first.map(platformButton)}</div>
                <details className="mt-2">
                  <summary className="focus-ring inline-flex min-h-11 cursor-pointer items-center rounded-lg text-sm font-semibold text-[var(--text-secondary)]">
                    Inne platformy
                  </summary>
                  <div className="mt-1 flex flex-wrap gap-2">{more.map(platformButton)}</div>
                </details>
                {connect ? (
                  <Notice
                    tone="info"
                    title={`Strona łączenia: ${connect.label}`}
                    action={
                      <a href={connect.url} target="_blank" rel="noopener noreferrer" className="premium-button focus-ring inline-flex min-h-11 items-center">
                        Otwórz w Postiz
                      </a>
                    }
                  >
                    Otworzy się w nowej karcie. Po połączeniu wróć tutaj i odśwież kanały.
                  </Notice>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={change.busy !== null}
                  onClick={() =>
                    void change.run("check", async () => {
                      const answer = await checkIntegration("postiz");
                      return answer.summary ? `Połączenie działa (${answer.summary}).` : "Połączenie działa.";
                    })
                  }
                  className="premium-button-secondary focus-ring min-h-11 disabled:opacity-60"
                >
                  {change.busy === "check" ? "Sprawdzam…" : "Sprawdź połączenie"}
                </button>
                <RemoveControl
                  busy={change.busy === "remove"}
                  label="odłącz"
                  onRemove={() => void change.run("remove", async () => void (await removeIntegration("postiz")))}
                />
              </div>
            </>
          ) : null}
          <Outcome failure={change.failure} done={change.done} />
        </>
      ) : null}
    </CardFrame>
  );
}

// ---------------------------------------------------------------- Telegram

function TelegramCard({ integration, owner, onChanged }: { integration: Integration; owner: boolean; onChanged: () => void }) {
  const change = useChange(onChanged);
  return (
    <CardFrame
      title="Telegram"
      purpose="Powiadomienie na telefon, gdy zespół odda coś do decyzji właściciela. Wiadomość podaje liczbę pozycji, ich tytuły i link do konsoli."
      integration={integration}
    >
      {integration.connected && integration.config.chatId ? (
        <p className="text-sm text-[var(--text-secondary)]">Czat: {integration.config.chatId}</p>
      ) : null}
      {owner ? (
        <>
          <ConnectForm
            provider="telegram"
            connected={integration.connected}
            change={change}
            fields={[
              { name: "botToken", label: "Token bota", secret: true, help: "Od @BotFather, w postaci 123456:ABC…" },
              { name: "chatId", label: "Identyfikator czatu", secret: false, help: "Liczba (Twój czat z botem) albo @nazwa_kanału. Najpierw napisz do bota /start." },
            ]}
          />
          {integration.connected ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={change.busy !== null}
                onClick={() =>
                  void change.run(
                    "test",
                    async () => {
                      await sendTelegramTest();
                      return "Wiadomość próbna wysłana. Sprawdź Telegram.";
                    },
                    false,
                  )
                }
                className="premium-button-secondary focus-ring min-h-11 disabled:opacity-60"
              >
                {change.busy === "test" ? "Wysyłam…" : "Wyślij wiadomość próbną"}
              </button>
              <RemoveControl
                busy={change.busy === "remove"}
                label="odłącz"
                onRemove={() => void change.run("remove", async () => void (await removeIntegration("telegram")))}
              />
            </div>
          ) : null}
          <Outcome failure={change.failure} done={change.done} />
        </>
      ) : null}
    </CardFrame>
  );
}

// ---------------------------------------------------------------- the Claude Code team

function TeamTokenCard({ integration, owner, onChanged }: { integration: Integration; owner: boolean; onChanged: () => void }) {
  const change = useChange(onChanged);
  // Kept in memory only, for as long as this card is on screen.
  const [token, setToken] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState(false);

  const create = () =>
    void change.run("token", async () => {
      setToken(await createSyncToken());
      setConfirming(false);
      setCopied(false);
    });

  const envLines = token
    ? [SYNC_URL ? `MARKETING_PANEL_SYNC_URL=${SYNC_URL}` : null, `MARKETING_PANEL_TOKEN=${token}`].filter(Boolean).join("\n")
    : "";

  return (
    <CardFrame
      title="Zespół Claude Code"
      purpose="Zespół marketingu pracuje na komputerze właściciela. Tym tokenem jego skrypt wysyła tu kolejkę i odbiera decyzje. Token nie daje dostępu do kluczy ani do publikowania."
      integration={integration}
    >
      {owner ? (
        <>
          {token ? (
            <Notice tone="warning" title="Skopiuj teraz: token nie pokaże się drugi raz">
              <p>Wklej te wiersze do pliku .env w folderze zespołu marketingu.</p>
              <pre className="mt-2 max-w-full overflow-x-auto whitespace-pre-wrap break-all rounded-xl bg-[var(--surface-sunken)] p-3 font-mono text-[13px] leading-5 text-[var(--foreground)]">
                {envLines}
              </pre>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(envLines).then(
                      () => setCopied(true),
                      () => setCopied(false),
                    );
                  }}
                  className="premium-button min-h-11"
                >
                  {copied ? "Skopiowano" : "Skopiuj"}
                </button>
                <button type="button" onClick={() => setToken(null)} className="premium-button-secondary focus-ring min-h-11">
                  Ukryj token
                </button>
              </div>
            </Notice>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {integration.connected && !confirming ? (
              <button type="button" disabled={change.busy !== null} onClick={() => setConfirming(true)} className="premium-button-secondary focus-ring min-h-11">
                Utwórz nowy token
              </button>
            ) : (
              <button type="button" disabled={change.busy !== null} onClick={create} className="premium-button min-h-11 disabled:opacity-60">
                {change.busy === "token"
                  ? "Tworzę…"
                  : integration.connected
                    ? "Tak, utwórz nowy i unieważnij stary"
                    : "Utwórz token"}
              </button>
            )}
            {confirming ? (
              <button type="button" onClick={() => setConfirming(false)} className="premium-button-secondary focus-ring min-h-11">
                Zostaw stary
              </button>
            ) : null}
            {integration.connected ? (
              <RemoveControl
                busy={change.busy === "remove"}
                label="unieważnij token"
                ask="Unieważnij token"
                onRemove={() =>
                  void change.run("remove", async () => {
                    await removeIntegration("claudeCode");
                    setToken(null);
                  })
                }
              />
            ) : null}
          </div>
          {confirming ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Stary token przestanie działać od razu. Synchronizacja zespołu stanie, dopóki nie wpiszesz nowego do .env.
            </p>
          ) : null}
          <Outcome failure={change.failure} done={change.done} />
        </>
      ) : null}
    </CardFrame>
  );
}

// ---------------------------------------------------------------- tools the console does not connect to

const TEAM_TOOLS: { name: string; use: string }[] = [
  { name: "Canva", use: "Grafiki i szablony. Zespół używa jej przez łącznik Canva w Claude Code." },
  { name: "CapCut", use: "Montaż krótkich wideo. Działa na komputerze zespołu." },
  { name: "ffmpeg", use: "Przycinanie, napisy i formaty wideo. Działa na komputerze zespołu." },
];

function TeamToolsCard() {
  return (
    <CardFrame
      title="Narzędzia zespołu"
      purpose="Z tych programów zespół korzysta u siebie. Konsola się z nimi nie łączy i nie ma o nich żadnych danych."
    >
      <ul className="divide-y divide-[var(--border)]/70 text-sm">
        {TEAM_TOOLS.map((tool) => (
          <li key={tool.name} className="py-2.5">
            <span className="font-semibold">{tool.name}</span>
            <span className="block text-[var(--text-secondary)]">{tool.use}</span>
          </li>
        ))}
      </ul>
    </CardFrame>
  );
}
