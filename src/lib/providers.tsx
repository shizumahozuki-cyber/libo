"use client";
import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { MotionConfig } from "motion/react";
import { useEffect, useState } from "react";
import { Toaster } from "@/components/ui/Toast";
import { LangProvider, type Dict, type Lang } from "@/i18n";
import { ApiError } from "@/lib/api";
import { trackClient } from "@/lib/analytics-client";

/** Queries whose cached data is worth keeping offline (profile, Kin, quests, recently viewed places). */
const PERSISTED = new Set(["me", "kins", "kin", "quests", "business", "rewards", "explore"]);

export function Providers({ lang, dict, children }: { lang?: Lang; dict?: Dict | null; children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 24 * 3600_000,
            retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
            refetchOnWindowFocus: false,
            networkMode: "offlineFirst",
          },
          mutations: { networkMode: "always" },
        },
      }),
  );
  // On the server `storage` is undefined and the persister is a no-op, so server and client render the same tree.
  const [persister] = useState(() => createSyncStoragePersister({ storage: typeof window === "undefined" ? undefined : window.localStorage, key: "libo-cache-v1", throttleTime: 2000 }));
  useEffect(() => {
    trackClient({ name: "app_opened" });
  }, []);

  const inner = (
    <LangProvider lang={lang} dict={dict}>
      <MotionConfig reducedMotion="user">
        {children}
        <Toaster />
      </MotionConfig>
    </LangProvider>
  );
  return (
    <PersistQueryClientProvider
      client={client}
      persistOptions={{
        persister,
        maxAge: 7 * 24 * 3600_000,
        buster: "v1",
        dehydrateOptions: { shouldDehydrateQuery: (q) => q.state.status === "success" && PERSISTED.has(String(q.queryKey[0])) },
      }}
      // Offline-first: restored data renders instantly, then is always revalidated (game state may have
      // changed on the server since it was cached). If offline, the refetch fails quietly and the cache stays.
      onSuccess={() => void client.invalidateQueries()}
    >
      {inner}
    </PersistQueryClientProvider>
  );
}
