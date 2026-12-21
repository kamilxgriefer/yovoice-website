"use client";

import { useState } from "react";

import { FindUserCard, GrantPremiumCard } from "@/components/admin/owner-tools";
import { PageHeader } from "@/components/admin/ui";

export default function AdminToolsPage() {
  const [uid, setUid] = useState("");
  return (
    <>
      <PageHeader
        title="Narzędzia właściciela"
        lead="Narzędzia z dawnej strony /admin. Każde działanie sprawdza ponownie funkcja, którą wywołuje."
      />
      <div className="grid max-w-3xl gap-5">
        <FindUserCard onUseUid={setUid} />
        <GrantPremiumCard uid={uid} onUidChange={setUid} />
      </div>
    </>
  );
}
