"use client";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { WeekReport } from "@/lib/report";

export interface ReportDTO {
  report: WeekReport;
  kin: { name: string; artworkKey: string | null; raising: number; almost: number } | null;
}
export const useReport = (id: string, weeksAgo: number) =>
  useQuery({ queryKey: ["biz-report", id, weeksAgo], queryFn: () => api<ReportDTO>(`/api/businesses/${id}/report?weeksAgo=${weeksAgo}`), placeholderData: keepPreviousData });
