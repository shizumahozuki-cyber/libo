"use client";
import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useOnline } from "@/components/OfflineBanner";
import { useCheckinQueue } from "./queue";
import { invalidateGameQueries, submitCheckin } from "./useCheckin";
import { useCelebration } from "./store";
import { toast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api";
import { useSay, useT } from "@/i18n";

/** Flushes queued offline check-ins when connectivity returns and shows their honest status. */
export function PendingCheckins() {
  const t = useT();
  const say = useSay();
  const online = useOnline();
  const { pending, remove } = useCheckinQueue();
  const qc = useQueryClient();
  const show = useCelebration((s) => s.show);
  const busy = useRef(false);

  useEffect(() => {
    if (!online || !pending.length || busy.current) return;
    busy.current = true;
    (async () => {
      for (const p of pending) {
        try {
          const res = await submitCheckin(p);
          remove(p.clientRequestId);
          if (res.ok) {
            show(res);
            invalidateGameQueries(qc);
          } else toast.error(`${p.businessName}: ${say(res.message)}`);
        } catch (e) {
          if (e instanceof ApiError && e.code === "NETWORK") break;
          remove(p.clientRequestId);
          toast.error(`${p.businessName}: ${say((e as Error).message)}`);
        }
      }
      busy.current = false;
    })();
  }, [online, pending, remove, qc, show, say]);

  if (!pending.length) return null;
  return (
    <div role="status" className="sticky top-0 z-30 mx-auto flex max-w-md items-center gap-2 rounded-b-2xl bg-yellow-soft px-4 py-2 text-sm font-semibold text-[#7a5200] shadow-soft">
      <Loader2 className="size-4 animate-spin" aria-hidden />
      {t("Waiting for a connection: {places}", { places: pending.map((p) => p.businessName).join(", ") })}
    </div>
  );
}
