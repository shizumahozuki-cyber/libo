"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuests } from "@/hooks/queries";
import { PageHeader } from "@/components/PageHeader";
import { Tabs } from "@/components/ui/Tabs";
import { QuestCard } from "@/features/quests/QuestCard";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";

type Tab = "active" | "daily" | "special" | "done";

export default function QuestsPage() {
  const q = useQuests();
  const [tab, setTab] = useState<Tab>("active");
  const list = useMemo(() => {
    const all = q.data?.quests ?? [];
    const order = (s: string) => (s === "COMPLETED" ? 0 : s === "IN_PROGRESS" ? 1 : 2);
    const sorted = [...all].sort((a, b) => order(a.status) - order(b.status) || b.ratio - a.ratio);
    if (tab === "daily") return sorted.filter((x) => ["DAILY", "WEEKLY", "MONTHLY"].includes(x.type) && x.status !== "CLAIMED");
    if (tab === "special") return sorted.filter((x) => !["DAILY", "WEEKLY", "MONTHLY"].includes(x.type) && x.status !== "CLAIMED");
    if (tab === "done") return sorted.filter((x) => x.status === "CLAIMED");
    return sorted.filter((x) => x.status !== "CLAIMED");
  }, [q.data, tab]);
  const claimable = q.data?.quests.filter((x) => x.status === "COMPLETED").length ?? 0;
  return (
    <div>
      <PageHeader title="Quests" subtitle={claimable ? `${claimable} reward${claimable > 1 ? "s" : ""} ready to claim!` : "Adventures that reward real visits"} />
      <div className="mx-auto max-w-2xl px-4">
        <Tabs value={tab} onChange={setTab} scroll tabs={[{ value: "active", label: "Active" }, { value: "daily", label: "Daily & weekly" }, { value: "special", label: "Special" }, { value: "done", label: "Claimed" }]} />
        <div className="mt-4 space-y-3">
          {q.isPending ? <><CardSkeleton /><CardSkeleton /></> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : list.length ? list.map((x) => <QuestCard key={`${x.id}`} q={x} />) : (
            <EmptyState title="The next adventure hasn't arrived yet" body="Check back soon — or go discover somewhere new." art="pawikan-1" action={<Link href="/explore"><Button variant="secondary">Explore places</Button></Link>} />
          )}
        </div>
      </div>
    </div>
  );
}
