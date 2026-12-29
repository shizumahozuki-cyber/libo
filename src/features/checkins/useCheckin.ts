"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import type { CheckinFailure, CheckinResult } from "@/types/checkin";
import { useCelebration } from "./store";
import { newRequestId, useCheckinQueue, type PendingCheckin } from "./queue";
import { trackClient } from "@/lib/analytics-client";

export interface CheckinVars {
  businessId: string;
  businessName: string;
  position: { lat: number; lng: number; accuracyM: number } | null;
  code?: string;
}

export type CheckinOutcome = { kind: "success" } | { kind: "rejected"; failure: CheckinFailure } | { kind: "queued" };

export function invalidateGameQueries(qc: ReturnType<typeof useQueryClient>) {
  for (const k of ["me", "kins", "kin", "quests", "rewards", "business", "explore", "nearby", "notifications", "passport", "badges"]) void qc.invalidateQueries({ queryKey: [k] });
}

export async function submitCheckin(p: PendingCheckin): Promise<CheckinResult> {
  return api<CheckinResult>("/api/checkins", {
    body: { businessId: p.businessId, position: p.position, code: p.code || undefined, clientRequestId: p.clientRequestId, clientCapturedAt: p.clientCapturedAt },
  });
}

/** Check in. On network failure the reading is queued and shown as "Pending verification" — never as success. */
export function useCheckin() {
  const qc = useQueryClient();
  const show = useCelebration((s) => s.show);
  const enqueue = useCheckinQueue((s) => s.add);
  return useMutation({
    mutationFn: async (v: CheckinVars): Promise<CheckinOutcome> => {
      trackClient({ name: "checkin_started", businessId: v.businessId, properties: { method: v.code ? "code" : "gps" } });
      const pending: PendingCheckin = { clientRequestId: newRequestId(), businessId: v.businessId, businessName: v.businessName, position: v.position, code: v.code, clientCapturedAt: new Date().toISOString() };
      try {
        const res = await submitCheckin(pending);
        if (!res.ok) return { kind: "rejected", failure: res };
        show(res);
        invalidateGameQueries(qc);
        return { kind: "success" };
      } catch (e) {
        if (e instanceof ApiError && e.code === "NETWORK") {
          enqueue(pending);
          return { kind: "queued" };
        }
        throw e;
      }
    },
  });
}
