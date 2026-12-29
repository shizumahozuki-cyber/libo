"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, ChevronRight, Clock } from "lucide-react";
import { useRewards, type EntitlementDTO, type RewardsDTO } from "@/hooks/queries";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { RedeemSheet } from "@/features/rewards/RedeemSheet";
import { timeAgo, timeUntil } from "@/lib/format";
import { useLang, useSay, useT } from "@/i18n";

export default function RewardsPage() {
  const t = useT();
  const say = useSay();
  const { lang } = useLang();
  const q = useRewards();
  const [using, setUsing] = useState<EntitlementDTO | null>(null);
  const d = q.data;
  return (
    <div>
      <PageHeader title={t("Rewards")} subtitle={t("Real treats from places you visit")} />
      <div className="mx-auto max-w-2xl px-4 pb-6">
        {q.isPending ? <div className="space-y-3"><CardSkeleton /><CardSkeleton /></div> : q.isError || !d ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : (
          <>
            {d.available.length ? (
              <div className="space-y-3">{d.available.map((e) => <Ticket key={e.id} e={e} onUse={() => setUsing(e)} />)}</div>
            ) : (
              <EmptyState className="rounded-card bg-white shadow-card" title={t("Nothing to use yet")} body={d.locked.length ? t("You're on your way, look below.") : t("Visit a place with a reward and it starts counting.")} art="bigbrew-1" action={d.locked.length ? undefined : <Link href="/map"><Button>{t("Open the map")}</Button></Link>} />
            )}
            {d.locked.length > 0 && <section className="mt-9"><h2 className="t-heading mb-3">{t("On the way")}</h2><div className="space-y-3">{d.locked.map((l) => <Locked key={l.reward.id} l={l} />)}</div></section>}
            {d.history.length > 0 && (
              <details className="mt-8">
                <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-ink-soft">{t("Used ({n})", { n: d.history.length })}</summary>
                <Card className="mt-2 px-4 py-1">{d.history.map((e) => <div key={e.id} className="flex items-center gap-3 border-t border-line py-3 first:border-0"><Check className={e.status === "REDEEMED" ? "size-5 shrink-0 text-teal-ink" : "size-5 shrink-0 text-ink-faint"} strokeWidth={3} aria-hidden /><div className="min-w-0 flex-1"><p className="font-semibold leading-snug">{e.reward.title}</p><p className="t-caption">{e.reward.business?.name}, {e.status === "REDEEMED" ? timeAgo(e.redeemedAt ?? e.unlockedAt, undefined, lang) : t("expired")}</p></div></div>)}</Card>
              </details>
            )}
          </>
        )}
      </div>
      <RedeemSheet entitlement={using} onClose={() => setUsing(null)} />
    </div>
  );

  function Locked({ l }: { l: RewardsDTO["locked"][number] }) {
    const body = (
      <Card className="flex items-center gap-3 p-4">
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-semibold leading-tight">{l.reward.title}</p>
          <p className="t-caption">{l.reward.business?.name}</p>
          {l.progress.map((p) => <div key={p.label} className="mt-2.5"><ProgressBar value={p.current / p.target} height={10} label={say(p.label)} /><p className="mt-1 flex justify-between gap-3 text-sm font-semibold"><span className="text-ink-soft">{say(p.label)}</span><span className="tabular-nums">{t("{n} of {max}", { n: p.current, max: p.target })}</span></p></div>)}
        </div>
        {l.reward.business && <ChevronRight className="size-5 shrink-0 text-ink-faint" aria-hidden />}
      </Card>
    );
    return l.reward.business ? <Link href={`/place/${l.reward.business.slug}`} className="block">{body}</Link> : body;
  }
}

/** The same yellow ticket that's printed on the counter poster. */
function Ticket({ e, onUse }: { e: EntitlementDTO; onUse: () => void }) {
  const t = useT();
  const { lang } = useLang();
  const hole = "absolute top-1/2 size-7 -translate-y-1/2 rounded-full bg-cream";
  return (
    <div className="relative overflow-hidden rounded-card bg-yellow px-7 py-5 shadow-card">
      <span className={`${hole} -left-3.5`} aria-hidden /><span className={`${hole} -right-3.5`} aria-hidden />
      <p className="font-semibold">{e.reward.business?.name}</p>
      <h3 className="font-display text-2xl font-semibold leading-tight">{e.reward.title}</h3>
      <div className="mt-3 flex items-center justify-between gap-3 border-t-2 border-dashed border-dark/25 pt-3.5">
        <span className="inline-flex items-center gap-1.5 text-[15px] font-medium"><Clock className="size-4.5" aria-hidden /> {e.expiresAt ? t("{time} left", { time: timeUntil(e.expiresAt, undefined, lang) }) : t("No end date")}</span>
        <Button size="sm" variant="dark" onClick={onUse}>{t("Use it")}</Button>
      </div>
    </div>
  );
}
