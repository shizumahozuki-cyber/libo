"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ManageDTO } from "./types";
export const useManage = (id: string | undefined) => useQuery({ queryKey: ["manage", id], queryFn: () => api<ManageDTO>(`/api/businesses/${id}/manage`), enabled: Boolean(id) });
