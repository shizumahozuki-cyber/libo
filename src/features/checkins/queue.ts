"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Offline check-in queue. When the network is down we capture the reading and
 * show "Pending verification" — never a fake success. The server re-validates
 * on submit (and rejects captures older than its skew window).
 */
export interface PendingCheckin {
  clientRequestId: string;
  businessId: string;
  businessName: string;
  position: { lat: number; lng: number; accuracyM: number } | null;
  code?: string;
  clientCapturedAt: string;
}

interface QueueState {
  pending: PendingCheckin[];
  add: (p: PendingCheckin) => void;
  remove: (id: string) => void;
}

export const useCheckinQueue = create<QueueState>()(
  persist(
    (set, get) => ({
      pending: [],
      add: (p) => set({ pending: [...get().pending.filter((x) => x.businessId !== p.businessId), p] }),
      remove: (id) => set({ pending: get().pending.filter((x) => x.clientRequestId !== id) }),
    }),
    { name: "libo-checkin-queue" },
  ),
);

export const newRequestId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
