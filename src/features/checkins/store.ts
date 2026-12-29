"use client";
import { create } from "zustand";
import type { CheckinSuccess } from "@/types/checkin";

interface CelebrationState {
  result: CheckinSuccess | null;
  show: (r: CheckinSuccess) => void;
  close: () => void;
}
export const useCelebration = create<CelebrationState>((set) => ({ result: null, show: (result) => set({ result }), close: () => set({ result: null }) }));
