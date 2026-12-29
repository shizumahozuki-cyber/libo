"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import type { Analytics } from "@/features/business/types";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs } from "@/components/ui/Tabs";
import { useLang, useT } from "@/i18n";
import { api } from "@/lib/api";

const AnalyticsChart = dynamic(() => import("@/features/business/AnalyticsChart").then((m) => m.AnalyticsChart), { ssr: false, loading: () => <Skeleton className="h-64" /> });

export default function AnalyticsPage() {
  return <NeedsBusiness>{(b) => <Inner id={b.id} />}</NeedsBusiness>;
}

/** Every count, for owners who like to dig. "Your week" is the short version. */
function Inner({ id }: { id: string }) {
  const t = useT();
  const { locale } = useLang();
  const [days, setDays] = useState<"7" | "30" | "90">("30");
  const q = useQuery({ queryKey: ["biz-analytics", id, Number(days)], queryFn: () => api<Analytics>(`/api/businesses/${id}/analytics?days=${days}`) });
  const n = q.data?.totals;
  const groups = n && [
    { title: t("Before they come"), rows: [[t("Times you were on someone's map"), n.mapImpressions], [t("Times your page was opened"), n.profileViews]] },
    { title: t("When they're here"), rows: [[t("Check-ins"), n.checkins], [t("Different people"), n.uniqueVisitors], [t("First time at your place"), n.discoveries], [t("Came more than once"), n.repeatVisitors]] },
    { title: t("What they do"), rows: [[t("Raising your Kin, all time"), n.kinCollectors], [t("Rewards earned"), n.rewardsUnlocked], [t("Rewards used"), n.rewardsRedeemed], [t("Quests finished"), n.questsCompleted], [t("Joined an event"), n.eventParticipation]] },
  ] as { title: string; rows: [string, number][] }[] | undefined;
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="t-display">{t("All numbers")}</h1>
      <Tabs className="mt-4" value={days} onChange={setDays} tabs={[{ value: "7", label: t("7 days") }, { value: "30", label: t("30 days") }, { value: "90", label: t("90 days") }]} />
      {!groups ? <Skeleton className="mt-4 h-96" /> : (
        <div className="mt-4 space-y-4">
          <Card className="p-4"><AnalyticsChart series={q.data!.series} height={240} /></Card>
          <div className="grid gap-4 md:grid-cols-3">
            {groups.map((g) => (
              <Card key={g.title} className="p-5">
                <h2 className="t-subheading">{g.title}</h2>
                <dl className="mt-2">{g.rows.map(([label, value]) => <div key={label} className="flex items-baseline justify-between gap-3 border-t border-line py-2.5 first:border-0"><dt className="text-[15px]">{label}</dt><dd className="font-display text-xl font-semibold tabular-nums">{value.toLocaleString("en-PH")}</dd></div>)}</dl>
              </Card>
            ))}
          </div>
          <details className="rounded-card bg-white p-5 shadow-card">
            <summary className="cursor-pointer font-semibold">{t("Day by day")}</summary>
            <table className="mt-3 w-full text-[15px] tabular-nums">
              <thead><tr className="text-left text-sm text-ink-soft"><th className="py-1.5 font-semibold">{t("Day")}</th><th className="text-right font-semibold">{t("Check-ins")}</th><th className="text-right font-semibold">{t("Different people")}</th></tr></thead>
              <tbody>{q.data!.series.slice().reverse().map((r) => <tr key={r.date} className="border-t border-line"><td className="py-2">{new Date(`${r.date}T12:00:00+08:00`).toLocaleDateString(locale, { weekday: "short", month: "short", day: "numeric" })}</td><td className="text-right">{r.checkins}</td><td className="text-right">{r.unique}</td></tr>)}</tbody>
            </table>
          </details>
        </div>
      )}
    </div>
  );
}
