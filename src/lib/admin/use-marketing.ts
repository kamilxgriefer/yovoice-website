"use client";

import { useCallback, useEffect, useState } from "react";

import { marketingFailure } from "@/lib/admin/marketing-api";
import type { MarketingFailure } from "@/lib/admin/marketing";

/**
 * Loads one answer of the growth workspace and keeps the last good one on
 * screen while a refresh is on its way. Unlike `useAsync` it keeps the
 * server's reason with a failure, because the views treat "not connected
 * yet" as a state to explain, not as an error. Pass a stable `load`.
 */
export function useMarketingData<T>(name: string, load: () => Promise<T>, enabled = true) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{ key: string; data?: T; failure?: MarketingFailure } | null>(null);
  const [last, setLast] = useState<{ name: string; data: T } | null>(null);
  const key = enabled ? `${name}:${version}` : null;

  useEffect(() => {
    if (key === null) return;
    let cancelled = false;
    load().then(
      (data) => {
        if (cancelled) return;
        setState({ key, data });
        setLast({ name, data });
      },
      (error) => {
        if (!cancelled) setState({ key, failure: marketingFailure(error) });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [key, load, name]);

  const current = state && state.key === key ? state : null;
  const reload = useCallback(() => setVersion((n) => n + 1), []);
  return {
    data: current?.data ?? (last && last.name === name ? last.data : undefined),
    failure: current?.failure ?? null,
    loading: key !== null && current === null,
    reload,
  };
}
