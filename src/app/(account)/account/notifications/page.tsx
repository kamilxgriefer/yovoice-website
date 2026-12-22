"use client";

import { useEffect, useState } from "react";
import { Bell, BellRing } from "lucide-react";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";

import { getFirebaseFirestore } from "@/lib/firebase/config";
import { useAuth } from "@/hooks/use-auth";

import s from "../account.module.css";

type NotificationType =
  | "friendRequest"
  | "friendAccepted"
  | "follow"
  | "clubInvite"
  | "clubInviteAccepted"
  | "roomInvite"
  | "broadcastInvite"
  | "directMessage"
  | "mention"
  | "reply";

// Mirrors app_notification.dart's NotificationType — same Firestore field
// names under users/{uid}.notificationPreferences, same opt-out default
// (absent key = enabled). 'achievementUnlocked'/'moderation'/'system' are
// deliberately left out here too, same as the Flutter preferences screen —
// there's nothing to opt out of for those.
const GROUPS: {
  title: string;
  creatorOnly?: boolean;
  types: { id: NotificationType; label: string }[];
}[] = [
  {
    title: "Friends",
    types: [
      { id: "friendRequest", label: "Friend requests" },
      { id: "friendAccepted", label: "Friend request accepted" },
    ],
  },
  {
    title: "Creator audience",
    creatorOnly: true,
    types: [{ id: "follow", label: "New followers" }],
  },
  {
    title: "Servers",
    types: [
      { id: "clubInvite", label: "Server invitations" },
      { id: "clubInviteAccepted", label: "Server invitation accepted" },
      { id: "roomInvite", label: "Voice channel invitations" },
      { id: "broadcastInvite", label: "Podcast invitations" },
    ],
  },
  {
    title: "Messages",
    types: [
      { id: "directMessage", label: "Direct messages" },
      { id: "mention", label: "Mentions" },
      { id: "reply", label: "Replies" },
    ],
  },
];

type BrowserPermission = "unsupported" | NotificationPermission;

export default function NotificationsPage() {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<Record<string, boolean>>({});
  const [creatorAudienceProjection, setCreatorAudienceProjection] = useState<{
    uid: string;
    visible: boolean;
  } | null>(null);
  const creatorAudienceVisible =
    creatorAudienceProjection !== null &&
    creatorAudienceProjection.uid === user?.uid &&
    creatorAudienceProjection.visible;
  const [pending, setPending] = useState<Set<NotificationType>>(new Set());
  // Lazy initializer, not an effect — this only ever READS the browser's
  // existing permission state, it never prompts, so there's nothing here
  // that needs to run after mount instead of during initial render.
  const [permission, setPermission] = useState<BrowserPermission>(() =>
    typeof window === "undefined" || !("Notification" in window)
      ? "unsupported"
      : Notification.permission,
  );

  useEffect(() => {
    if (!user) return;
    const ref = doc(getFirebaseFirestore(), "users", user.uid);
    const unsubscribe = onSnapshot(ref, (snapshot) => {
      const data = snapshot.data();
      const raw = data?.notificationPreferences;
      setPreferences(
        raw && typeof raw === "object" ? (raw as Record<string, boolean>) : {},
      );
    });
    return unsubscribe;
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const uid = user.uid;
    const ref = doc(getFirebaseFirestore(), "publicProfiles", user.uid);
    return onSnapshot(
      ref,
      (snapshot) => {
        // This is the public, server-derived eligibility projection. Premium,
        // age verification and opt-in are deliberately not recomputed here.
        setCreatorAudienceProjection({
          uid,
          visible: snapshot.data()?.creatorAudienceVisible === true,
        });
      },
      () => setCreatorAudienceProjection({ uid, visible: false }),
    );
  }, [user]);

  async function toggle(type: NotificationType, enabled: boolean) {
    if (!user || pending.has(type)) return;
    setPending((prev) => new Set(prev).add(type));
    try {
      await updateDoc(doc(getFirebaseFirestore(), "users", user.uid), {
        [`notificationPreferences.${type}`]: enabled,
      });
    } finally {
      setPending((prev) => {
        const next = new Set(prev);
        next.delete(type);
        return next;
      });
    }
  }

  // Only ever called from the button's onClick below — never on mount,
  // never automatically. Browsers themselves refuse a permission prompt
  // that isn't triggered by a real user gesture, but the point stands
  // independent of that enforcement.
  async function requestPermission() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const result = await Notification.requestPermission();
    setPermission(result);
  }

  return (
    <div>
      <h1 className="display-section">Notifications</h1>
      <p className={s.lead}>
        Choose which activity sends you a push notification. In-app activity
        is always recorded in your notification center regardless of these
        settings.
      </p>

      <div className="panel mt-6 flex flex-wrap items-center gap-4 p-5 sm:p-6">
        {permission === "granted" ? (
          <BellRing className="size-7 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
        ) : (
          <Bell className="size-7 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
        )}
        <div className="flex-[1_1_min(100%,12rem)]">
          <p className="text-base font-semibold text-[var(--foreground)]">
            Browser notifications
          </p>
          <p className="mt-0.5 text-[.9375rem] text-text-secondary">
            {permission === "unsupported" &&
              "Not supported in this browser."}
            {permission === "granted" && "Enabled for this browser."}
            {permission === "denied" &&
              "Blocked — enable it from your browser's site settings."}
            {permission === "default" && "Not enabled yet."}
          </p>
        </div>
        {permission === "default" && (
          <button
            type="button"
            onClick={requestPermission}
            className="premium-button shrink-0"
          >
            Enable
          </button>
        )}
      </div>

      {!creatorAudienceVisible ? (
        <p data-tone="info" className="status-alert mt-4">
          Follower alerts appear only when the server marks a Premium Creator
          profile as age-verified and explicitly opted in to public audience
          visibility.
        </p>
      ) : null}

      <div className="mt-10 space-y-10">
        {GROUPS.filter((group) => !group.creatorOnly || creatorAudienceVisible).map((group) => (
          <div key={group.title}>
            <h2 className="display-card">{group.title}</h2>
            <div className={s.rows}>
              {group.types.map(({ id, label }) => {
                const enabled = preferences[id] !== false;
                return (
                  <div
                    key={id}
                    className={s.row}
                  >
                    <span>{label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={label}
                      disabled={pending.has(id)}
                      onClick={() => toggle(id, !enabled)}
                      className={`focus-ring ${s.switch}`}
                    >
                      <span aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
