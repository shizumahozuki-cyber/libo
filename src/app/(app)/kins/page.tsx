"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useCollection } from "@/hooks/queries";
import { Tabs } from "@/components/ui/Tabs";
import { KinCard } from "@/features/kins/KinCard";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Button } from "@/components/ui/Button";
import type { RarityDTO } from "@/types/dto";

type Tab = "ALL" | RarityDTO;
const TABS: { value: Tab; label: string }[] = [
  { value: "ALL", label: "All" }, { value: "COMMON", label: "Common" }, { value: "UNCOMMON", label: "Uncommon" }, { value: "RARE", label: "Rare" },
  { value: "EPIC", label: "Epic" }, { value: "LEGENDARY", label: "Legendary" }, { value: "LIMITED", label: "Limited" },
];

export default function KinsPage() {
  const q = useCollection();
  const [tab, setTab] = useState<Tab>("ALL");
  const entries = (q.data?.entries ?? []).filter((e) => tab === "ALL" || e.species.rarity === tab);
  return (
    <div className="mx-auto max-w-3xl px-4">
      <header className="pb-4 pt-5 pt-safe">
        <Link href="/profile" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-soft"><ArrowLeft className="size-4" /> Profile</Link>
        <h1 className="t-display mt-2">Kin Collection</h1>
        {q.data && (
          <div className="mt-3 max-w-sm">
            <div className="mb-1 flex justify-between text-sm font-semibold"><span>{q.data.owned} of {q.data.total} found</span><span className="text-ink-soft">{Math.round((q.data.owned / Math.max(1, q.data.total)) * 100)}%</span></div>
            <ProgressBar value={q.data.owned / Math.max(1, q.data.total)} tone="purple" label="Collection progress" />
          </div>
        )}
      </header>
      <Tabs value={tab} onChange={setTab} tabs={TABS} scroll />
      <div className="mt-4">
        {q.isPending ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-64" />)}</div>
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : q.data!.owned === 0 && tab === "ALL" ? (
          <EmptyState title="Your collection is waiting for its first adventure." body="Check in at a participating place to meet your first Kin." action={<Link href="/map"><Button>Explore nearby</Button></Link>} />
        ) : entries.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{entries.map((e) => <KinCard key={e.species.id} species={e.species} owned={e.owned} />)}</div>
        ) : (
          <EmptyState title="None of these yet" body="Keep exploring — rarer Kins appear at special places and events." art="butanding-1" />
        )}
      </div>
    </div>
  );
}
