import type { Metadata } from "next";

import { AdminShell } from "@/components/admin/admin-shell";

// Staff-only surface: never indexed, never linked from public navigation.
// Access is enforced server-side by the Cloud Functions' role checks and
// the Firestore rules — this metadata just keeps crawlers from advertising
// the route (robots.ts disallows /admin as well).
export const metadata: Metadata = {
  title: "YO Voice Console",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
