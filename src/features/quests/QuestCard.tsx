"use client";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, Egg, Gift, Store } from "lucide-react";
import { motion } from "motion/react";
import type { QuestDTO } from "@/hooks/queries";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Badge";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/Toast";
import { timeUntil } from "@/lib/format";
import { invalidateGameQueries } from "@/features/checkins/useCheckin";
import { cn } from "@/lib/cn";

const TYPE_LABEL: Record<string, string> = { DAILY: "Daily", WEEKLY: "Weekly", MONTHLY: "Monthly", SPECIAL: "Special", EVENT: "Event", BUSINESS: "Local", CITY: "City" };
const TYPE_TONE: Record<string, "orange" | "teal" | "purple" | "yellow" | "cream"> = { DAILY: "orange", WEEKLY: "teal", MONTHLY: "purple", SPECIAL: "yellow", EVENT: "orange", BUSINESS: "cream", CITY: "purple" };

export function QuestCard({ q }: { q: QuestDTO }) {
  const qc = useQueryClient();
  const claim = useMutation({
    mutationFn: () => api<{ xp: number; levelAfter: number; levelBefore: number; kinGranted: string | null; rewardsUnlocked: { title: string }[] }>(`/api/quests/${q.id}/claim`, { method: "POST" }),
    onSuccess: (r) => {
      toast.success([`+${r.xp} XP`, r.kinGranted && `${r.kinGranted} joined you!`, ...r.rewardsUnlocked.map((x) => `${x.title} unlocked`), r.levelAfter > r.levelBefore && `Level ${r.levelAfter}!`].filter(Boolean).join(" · "));
      invalidateGameQueries(qc);
    },
    onError: (e) => toast.error(e.message),
  });
  const done = q.status !== "IN_PROGRESS";
  return (
    <motion.article layout className={cn("rounded-card bg-white p-4 shadow-card", q.status === "COMPLETED" && "ring-2 ring-teal")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Pill tone={TYPE_TONE[q.type] ?? "cream"}>{TYPE_LABEL[q.type] ?? q.type}</Pill>
            {q.endsAt && <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-soft"><Clock className="size-3.5" aria-hidden />{timeUntil(q.endsAt)} left</span>}
          </div>
          <h3 className="mt-2 font-display text-lg font-semibold leading-tight">{q.title}</h3>
          <p className="t-caption mt-0.5">{q.description}</p>
          {q.business && (
            <Link href={`/place/${q.business.slug}`} className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-orange-deep">
              <Store className="size-3.5" aria-hidden /> {q.business.name}
            </Link>
          )}
        </div>
        <div className="shrink-0 rounded-2xl bg-yellow-soft px-3 py-2 text-center">
          {q.reward.kinName ? <Egg className="mx-auto size-5 text-[#8a5d00]" aria-hidden /> : q.reward.rewardTitle ? <Gift className="mx-auto size-5 text-coral" aria-hidden /> : null}
          <p className="font-display text-sm font-bold text-[#8a5d00]">+{q.reward.xp} XP</p>
          {(q.reward.label || q.reward.kinName) && <p className="max-w-20 text-[10px] font-semibold leading-tight text-[#8a5d00]">{q.reward.label ?? q.reward.kinName}</p>}
        </div>
      </div>
      <ul className="mt-3 space-y-2">
        {q.requirements.map((r) => (
          <li key={r.label}>
            <div className="mb-1 flex justify-between text-xs font-semibold">
              <span className="text-ink-soft">{r.label}</span>
              <span>{Math.min(r.current, r.target).toLocaleString()} / {r.target.toLocaleString()}</span>
            </div>
            <ProgressBar value={done ? 1 : r.current / r.target} tone={done ? "teal" : "orange"} height={8} label={r.label} />
          </li>
        ))}
      </ul>
      {q.status === "COMPLETED" && (
        <Button className="mt-4" variant="teal" block loading={claim.isPending} onClick={() => claim.mutate()}>
          Claim reward
        </Button>
      )}
      {q.status === "CLAIMED" && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-deep"><CheckCircle2 className="size-4" aria-hidden /> Claimed</p>
      )}
    </motion.article>
  );
}
