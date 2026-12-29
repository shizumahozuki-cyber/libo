"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { AnalyticsChart, StatTile } from "@/features/business/AnalyticsChart";
import type { Analytics } from "@/features/business/types";
import { Card, SectionHeader } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";

export default function AnalyticsPage() {
  return <NeedsBusiness>{(b) => <Inner id={b.id} />}</NeedsBusiness>;
}

function Inner({ id }: { id: string }) {
  const [days, setDays] = useState<"7" | "30" | "90">("30");
  const q = useQuery({ queryKey: ["biz-analytics", id, Number(days)], queryFn: () => api<Analytics>(`/api/businesses/${id}/analytics?days=${days}`) });
  const t = q.data?.totals;
  const conv = t && t.profileViews ? Math.round((t.uniqueVisitors / t.profileViews) * 100) : 0;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="t-display">Analytics</h1><p className="t-body text-ink-soft">How explorers find and visit you</p></div>
        <Tabs value={days} onChange={setDays} tabs={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }]} />
      </div>
      {!t ? <Skeleton className="h-96" /> : (
        <>
          <section><SectionHeader title="Discovery" subtitle="Before the visit" />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatTile label="Map impressions" value={t.mapImpressions} />
              <StatTile label="Profile views" value={t.profileViews} />
              <StatTile label="New discoveries" value={t.discoveries} hint="First-ever visits" />
              <StatTile label="View → visit" value={`${conv}%`} hint="Unique visitors / views" />
            </div>
          </section>
          <section><SectionHeader title="Visits" />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              <StatTile label="Check-ins" value={t.checkins} />
              <StatTile label="Unique visitors" value={t.uniqueVisitors} />
              <StatTile label="Repeat visitors" value={t.repeatVisitors} />
            </div>
            <Card className="mt-3 p-4"><AnalyticsChart series={q.data!.series} height={280} /></Card>
          </section>
          <section><SectionHeader title="Engagement" subtitle="Kins, rewards, quests and events" />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              <StatTile label="Kin collectors" value={t.kinCollectors} hint="All-time" />
              <StatTile label="Kin interactions" value={t.kinInteractions} />
              <StatTile label="Rewards unlocked" value={t.rewardsUnlocked} />
              <StatTile label="Rewards redeemed" value={t.rewardsRedeemed} />
              <StatTile label="Quests completed" value={t.questsCompleted} />
              <StatTile label="Event RSVPs" value={t.eventParticipation} />
            </div>
          </section>
          <details className="rounded-card bg-white p-4 shadow-card"><summary className="cursor-pointer font-semibold">Daily table</summary>
            <table className="mt-3 w-full text-sm"><thead><tr className="text-left text-ink-soft"><th className="py-1">Date</th><th>Check-ins</th><th>Unique</th></tr></thead>
              <tbody>{q.data!.series.slice().reverse().map((r) => <tr key={r.date} className="border-t border-line"><td className="py-1.5">{r.date}</td><td>{r.checkins}</td><td>{r.unique}</td></tr>)}</tbody></table>
          </details>
        </>
      )}
    </div>
  );
}
