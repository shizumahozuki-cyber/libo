"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Crown } from "lucide-react";
import { api, qs } from "@/lib/api";
import { BackLink } from "@/components/BackLink";
import { Tabs } from "@/components/ui/Tabs";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";

type Period = "weekly" | "monthly" | "all";
type Scope = "global" | "city" | "friends";
type Metric = "xp" | "discoveries";
interface Board { entries: { rank: number; userId: string; displayName: string; username: string; avatarUrl: string | null; level: number; score: number; isMe: boolean }[]; me: { rank: number } | null }

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<Period>("weekly");
  const [scope, setScope] = useState<Scope>("global");
  const [metric, setMetric] = useState<Metric>("xp");
  const q = useQuery({ queryKey: ["leaderboard", period, scope, metric], queryFn: () => api<Board>(`/api/leaderboards${qs({ period, scope, metric })}`) });
  return (
    <div className="mx-auto max-w-2xl px-4 pb-6">
      <header className="pb-4 pt-5 pt-safe">
        <BackLink href="/profile" label="Profile" />
        <h1 className="t-display mt-2">Leaderboard</h1>
        <p className="t-body text-ink-soft">Ranked by real exploring — never by spending.</p>
      </header>
      <div className="space-y-2">
        <Tabs value={period} onChange={setPeriod} tabs={[{ value: "weekly", label: "This week" }, { value: "monthly", label: "Month" }, { value: "all", label: "All-time" }]} />
        <div className="flex gap-2">
          <Tabs className="flex-1" value={scope} onChange={setScope} tabs={[{ value: "global", label: "Global" }, { value: "city", label: "My city" }, { value: "friends", label: "Friends" }]} />
          <Tabs value={metric} onChange={setMetric} tabs={[{ value: "xp", label: "XP" }, { value: "discoveries", label: "Visits" }]} />
        </div>
      </div>
      <div className="mt-4">
        {q.isPending ? <Skeleton className="h-80" /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.data!.entries.length === 0 ? (
          <EmptyState title="No rankings yet" body={scope === "friends" ? "Follow friends to compete together (coming soon)." : "Be the first to explore this period!"} art="butiki-1" />
        ) : (
          <Card className="divide-y divide-line overflow-hidden">
            {q.data!.entries.map((e) => (
              <div key={e.userId} className={cn("flex items-center gap-3 px-4 py-3", e.isMe && "bg-orange-soft/60")}>
                <span className={cn("flex size-8 items-center justify-center rounded-xl font-display font-bold", e.rank === 1 ? "bg-yellow text-dark" : e.rank === 2 ? "bg-[#dfe3e6]" : e.rank === 3 ? "bg-[#f0c9a0]" : "text-ink-soft")}>
                  {e.rank === 1 ? <Crown className="size-4" aria-label="1st" /> : e.rank}
                </span>
                <Avatar name={e.displayName} src={e.avatarUrl} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{e.displayName}{e.isMe && " (you)"}</p>
                  <p className="t-caption">Lv {e.level} · @{e.username}</p>
                </div>
                <span className="font-display font-bold">{e.score.toLocaleString()} <span className="text-xs text-ink-soft">{metric === "xp" ? "XP" : "visits"}</span></span>
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}
