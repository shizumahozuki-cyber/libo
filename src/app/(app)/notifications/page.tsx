"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, Bell, Gift, ScrollText, Sparkles, Store, TrendingUp } from "lucide-react";
import { api } from "@/lib/api";
import { BackLink } from "@/components/BackLink";
import { Card } from "@/components/ui/Card";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/cn";

interface N { id: string; type: string; title: string; body: string; href: string | null; readAt: string | null; createdAt: string }
const ICON: Record<string, React.ReactNode> = {
  KIN_LEVEL_UP: <TrendingUp className="size-5" />, KIN_EVOLVED: <Sparkles className="size-5" />, KIN_COLLECTED: <Sparkles className="size-5" />,
  REWARD_UNLOCKED: <Gift className="size-5" />, REWARD_REDEEMED: <Gift className="size-5" />, QUEST_COMPLETED: <ScrollText className="size-5" />,
  BADGE_EARNED: <Award className="size-5" />, LEVEL_UP: <TrendingUp className="size-5" />, BUSINESS_STATUS: <Store className="size-5" />,
};

export default function NotificationsPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["notifications"], queryFn: () => api<{ items: N[]; unread: number }>("/api/notifications") });
  const read = useMutation({ mutationFn: () => api("/api/notifications", { method: "POST" }), onSuccess: () => void qc.invalidateQueries({ queryKey: ["me"] }) });
  useEffect(() => {
    if (q.data?.unread) read.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.data?.unread]);
  return (
    <div className="mx-auto max-w-2xl px-4 pb-6">
      <header className="pb-4 pt-5 pt-safe"><BackLink href="/profile" label="Profile" /><h1 className="t-display mt-2">Notifications</h1></header>
      {q.isPending ? <Skeleton className="h-60" /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.data!.items.length === 0 ? (
        <EmptyState title="All caught up" body="Level-ups, rewards and quest news will appear here." art="maya-2" />
      ) : (
        <Card className="divide-y divide-line overflow-hidden">
          {q.data!.items.map((n) => {
            const inner = (
              <div className={cn("flex gap-3 px-4 py-3.5", !n.readAt && "bg-orange-soft/40")}>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-cream text-orange-deep">{ICON[n.type] ?? <Bell className="size-5" />}</span>
                <div className="min-w-0 flex-1"><p className="font-semibold">{n.title}</p><p className="t-caption">{n.body}</p></div>
                <span className="shrink-0 text-xs text-ink-faint">{timeAgo(n.createdAt)}</span>
              </div>
            );
            return n.href ? <Link key={n.id} href={n.href} className="block">{inner}</Link> : <div key={n.id}>{inner}</div>;
          })}
        </Card>
      )}
      <p className="t-caption mt-4 text-center">Push notifications are coming soon. We'll never spam you.</p>
    </div>
  );
}
