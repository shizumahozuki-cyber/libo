"use client";
import { useQuery } from "@tanstack/react-query";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "@/lib/api";

export interface ManagedBusiness { id: string; slug: string; name: string; status: "DRAFT" | "PENDING" | "VERIFIED" | "REJECTED" | "SUSPENDED"; publishedAt: string | null }

const useSelected = create<{ id: string | null; set: (id: string) => void }>()(persist((set) => ({ id: null, set: (id) => set({ id }) }), { name: "libo-active-business" }));

export function useActiveBusiness() {
  const list = useQuery({ queryKey: ["my-businesses"], queryFn: () => api<{ businesses: ManagedBusiness[] }>("/api/businesses") });
  const { id, set } = useSelected();
  const all = list.data?.businesses ?? [];
  const active = all.find((b) => b.id === id) ?? all[0] ?? null;
  return { list, all, active, select: set };
}
