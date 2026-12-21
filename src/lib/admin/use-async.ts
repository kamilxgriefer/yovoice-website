"use client";

import { useEffect, useState } from "react";

import { adminErrorMessage } from "@/lib/admin/api";

/**
 * Loads `load()` once per `key` and keeps the answer tagged with that key,
 * so "loading" is derived (the stored key differs from the current one)
 * instead of being set synchronously inside the effect. Pass a `load`
 * memoised on the same inputs as `key`; `null` as key loads nothing.
 */
export function useAsync<T>(key: string | null, load: () => Promise<T>) {
  const [state, setState] = useState<{ key: string; data?: T; error?: string } | null>(null);

  useEffect(() => {
    if (key === null) return;
    let cancelled = false;
    load()
      .then((data) => {
        if (!cancelled) setState({ key, data });
      })
      .catch((error) => {
        if (!cancelled) setState({ key, error: adminErrorMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [key, load]);

  const current = state && state.key === key ? state : null;
  return {
    data: current?.data,
    error: current?.error ?? null,
    loading: key !== null && current === null,
  };
}
