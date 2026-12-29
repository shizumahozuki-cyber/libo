"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Crown } from "lucide-react";
import { BackLink } from "@/components/BackLink";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs } from "@/components/ui/Tabs";
import { useT } from "@/i18n";
import { api, qs } from "@/lib/api";
import { cn } from "@/lib/cn";

type Period = "weekly" | "monthly" | "all";
type Scope = "global" | "city" | "friends";
interface Board { entries: { rank: number; userId: string; displayName: string; username: string; avatarUrl: string | null; level: number; score: number; isMe: boolean }[]; me: { rank: number } | null }

export default function LeaderboardPage() {
  const t = useT();
  const [period, setPeriod] = useState<Period>("weekly");
  const [scope, setScope] = useState<Scope>("global");
  const q = useQuery({ queryKey: ["leaderboard", period, scope], queryFn: () => api<Board>(`/api/leaderboards${qs({ period, scope, metric: "xp" })}`) });
  return (
    <div className="mx-auto max-w-2xl px-4 pb-6">
      <header className="pb-4 pt-5 pt-safe">
        <BackLink href="/profile" label={t("Profile")} />
        <h1 className="t-display mt-1">{t("Ranking")}</h1>
        <p className="mt-1.5 text-ink-soft">{t("Only real visits count. Nobody can buy a place here.")}</p>
      </header>
      <div className="space-y-2">
        <Tabs value={scope} onChange={setScope} tabs={[{ value: "global", label: t("Everyone") }, { value: "city", label: t("My town") }, { value: "friends", label: t("Friends") }]} />
        <Tabs value={period} onChange={setPeriod} tabs={[{ value: "weekly", label: t("7 days") }, { value: "monthly", label: t("30 days") }, { value: "all", label: t("All time") }]} />
      </div>
      <div className="mt-4">
        {q.isPending ? <Skeleton className="h-80" /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.data!.entries.length === 0 ? (
          <EmptyState title={t("Nobody here yet")} body={t("One check-in and you're first.")} art="butiki-1" action={scope === "friends" ? <Link href="/friends"><Button>{t("Add a friend")}</Button></Link> : undefined} />
        ) : (
          <Card className="overflow-hidden p-2">
            <ol>
              {q.data!.entries.map((e) => (
                <li key={e.userId} className={cn("flex items-center gap-3 rounded-2xl px-2.5 py-2.5", e.isMe && "bg-orange-soft")}>
                  <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full font-display text-lg font-semibold", e.rank === 1 ? "bg-yellow" : e.rank === 2 ? "bg-[#dfe3e6]" : e.rank === 3 ? "bg-[#f0c9a0]" : "text-ink-soft")}>{e.rank === 1 ? <Crown className="size-5" aria-label="1" /> : e.rank}</span>
                  <Avatar name={e.displayName} src={e.avatarUrl} size={44} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{e.isMe ? t("{name} (you)", { name: e.displayName }) : e.displayName}</span><span className="t-caption">{t("level {n}", { n: e.level })}</span></span>
                  <span className="shrink-0 font-display text-lg font-semibold tabular-nums">{e.score.toLocaleString("en-PH")} <span className="text-sm text-ink-soft">XP</span></span>
                </li>
              ))}
            </ol>
          </Card>
        )}
      </div>
    </div>
  );
}
