"use client";
import { create } from "zustand";

export type PermissionState = "unknown" | "prompt" | "granted" | "denied" | "unsupported";
export interface Position { lat: number; lng: number; accuracyM: number; at: number; simulated?: boolean }

interface LocationState {
  permission: PermissionState;
  position: Position | null;
  /** Manually chosen area when GPS is off (never sent anywhere except as a map origin). */
  manual: { lat: number; lng: number; label: string } | null;
  /** DEMO MODE ONLY: simulated position for walkthroughs without being on-site. */
  simulated: { lat: number; lng: number; label: string } | null;
  setPermission: (p: PermissionState) => void;
  setPosition: (p: Position | null) => void;
  setManual: (m: LocationState["manual"]) => void;
  setSimulated: (s: LocationState["simulated"]) => void;
}

export const useLocationStore = create<LocationState>((set) => ({
  permission: "unknown",
  position: null,
  manual: null,
  simulated: null,
  setPermission: (permission) => set({ permission }),
  setPosition: (position) => set({ position }),
  setManual: (manual) => set({ manual }),
  setSimulated: (simulated) => set({ simulated }),
}));

export const DEFAULT_CENTER = { lat: 14.5794, lng: 121.0359, label: "Metro Manila" };
