"use client";
import Link from "next/link";
import { useState } from "react";
import { Gift, Lock, Clock, CheckCircle2 } from "lucide-react";
import { useRewards, type EntitlementDTO } from "@/hooks/queries";
import { PageHeader } from "@/components/PageHeader";
import { Tabs } from "@/components/ui/Tabs";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { RedeemSheet } from "@/features/rewards/RedeemSheet";
import { timeUntil, timeAgo } from "@/lib/format";

type Tab = "available" | "progress" | "history";

export default function RewardsPage() {
  const q = useRewards();
  const [tab, setTab] = useState<Tab>("available");
  const [redeem, setRedeem] = useState<EntitlementDTO | null>(null);
  const d = q.data;
  return (
    <div>
      <PageHeader title="Rewards" subtitle="Real perks from places you explore" />
      <div className="mx-auto max-w-2xl px-4">
        <Tabs value={tab} onChange={setTab} tabs={[{ value: "available", label: "Ready", count: d?.available.length }, { value: "progress", label: "In progress", count: d?.locked.length }, { value: "history", label: "History" }]} />
        <div className="mt-4 space-y-3">
          {q.isPending ? (
            <><CardSkeleton /><CardSkeleton /></>
          ) : q.isError ? (
            <ErrorState error={q.error} onRetry={() => q.refetch()} />
          ) : tab === "available" ? (
            d!.available.length ? (
              d!.available.map((e) => (
                <Card key={e.id} className="overflow-hidden">
                  <div className="flex items-center gap-3 bg-gradient-to-r from-orange-soft to-white p-4">
                    <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-coral text-white shadow-[0_4px_0_#d64d30]"><Gift className="size-7" aria-hidden /></span>
                    <div className="min-w-0 flex-1">
                      <p className="t-badge text-orange-deep">{e.reward.business?.name}</p>
                      <h3 className="font-display text-lg font-semibold leading-tight">{e.reward.title}</h3>
                      <p className="t-caption">{e.reward.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-soft">
                      <Clock className="size-3.5" aria-hidden /> {e.expiresAt ? `Expires in ${timeUntil(e.expiresAt)}` : "No expiry"}
                    </span>
                    <Button size="sm" onClick={() => setRedeem(e)}>Redeem</Button>
                  </div>
                </Card>
              ))
            ) : (
              <EmptyState title="No rewards ready yet" body="No rewards nearby yet. Let's find somewhere new." art="bigbrew-1" action={<Link href="/map"><Button>Explore nearby</Button></Link>} />
            )
          ) : tab === "progress" ? (
            d!.locked.length ? (
              d!.locked.map((l) => (
                <Card key={l.reward.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-ink/5 text-ink-soft"><Lock className="size-5" aria-hidden /></span>
                    <div className="min-w-0 flex-1">
                      <p className="t-badge text-ink-soft">{l.reward.business?.name}</p>
                      <h3 className="font-display text-lg font-semibold leading-tight">{l.reward.title}</h3>
                      <p className="t-caption">{l.requirement}</p>
                    </div>
                  </div>
                  {l.progress.map((p) => (
                    <div key={p.label} className="mt-3">
                      <div className="mb-1 flex justify-between text-xs font-semibold"><span className="text-ink-soft">{p.label}</span><span>{p.current} / {p.target}</span></div>
                      <ProgressBar value={p.current / p.target} height={8} label={p.label} />
                    </div>
                  ))}
                  {l.reward.business && <Link href={`/place/${l.reward.business.slug}`} className="mt-3 inline-block text-sm font-semibold text-orange-deep">Visit {l.reward.business.name} →</Link>}
                </Card>
              ))
            ) : (
              <EmptyState title="Nothing in progress" body="Check in at places with rewards to start unlocking them." art="askal-1" />
            )
          ) : d!.history.length ? (
            d!.history.map((e) => (
              <Card key={e.id} className="flex items-center gap-3 p-4">
                <CheckCircle2 className={e.status === "REDEEMED" ? "size-6 text-teal" : "size-6 text-ink-faint"} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{e.reward.title}</p>
                  <p className="t-caption">{e.reward.business?.name} · {e.status === "REDEEMED" ? `Redeemed ${e.redeemedAt ? timeAgo(e.redeemedAt) : ""}` : e.status.toLowerCase()}</p>
                </div>
              </Card>
            ))
          ) : (
            <EmptyState title="No history yet" body="Redeemed and expired rewards show up here." art="maya-1" />
          )}
        </div>
      </div>
      <RedeemSheet entitlement={redeem} onClose={() => setRedeem(null)} />
    </div>
  );
}
