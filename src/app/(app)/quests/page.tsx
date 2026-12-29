"use client";
import Link from "next/link";
import { useQuests, type QuestDTO } from "@/hooks/queries";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { QuestCard, useClaim } from "@/features/quests/QuestCard";
import { SeasonBanner } from "@/features/season/SeasonBanner";
import { useT } from "@/i18n";

const ROUTINE = ["DAILY", "WEEKLY", "MONTHLY"];

export default function QuestsPage() {
  const t = useT();
  const q = useQuests();
  const all = q.data?.quests ?? [];
  const open = all.filter((x) => x.status === "IN_PROGRESS").sort((a, b) => b.ratio - a.ratio);
  const ready = all.filter((x) => x.status === "COMPLETED");
  const takeAll = useClaim();
  const groups: { title: string; items: QuestDTO[]; action?: React.ReactNode }[] = [
    { title: t("Ready for you"), items: ready, action: ready.length > 1 && <Button size="sm" variant="teal" loading={takeAll.isPending} onClick={() => takeAll.mutate(ready.map((x) => x.id))}>{t("Take all {n}", { n: ready.length })}</Button> },
    { title: t("Right now"), items: open.filter((x) => ROUTINE.includes(x.type)) },
    // A season's quests have their own page, one tap away on the banner.
    { title: t("Around town"), items: open.filter((x) => !ROUTINE.includes(x.type) && !x.season) },
  ].filter((g) => g.items.length);
  const done = all.filter((x) => x.status === "CLAIMED");
  return (
    <div>
      <PageHeader title={t("Quests")} subtitle={t("Small adventures for real visits")} />
      <div className="mx-auto max-w-2xl px-4 pb-6">
        <SeasonBanner className="mb-7" />
        {q.isPending ? <div className="space-y-3"><CardSkeleton /><CardSkeleton /></div> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : groups.length ? (
          <div className="space-y-8">{groups.map((g) => <section key={g.title}><div className="mb-3 flex min-h-11 items-center justify-between gap-3"><h2 className="t-heading">{g.title}</h2>{g.action}</div><div className="space-y-3">{g.items.map((x) => <QuestCard key={x.id} q={x} />)}</div></section>)}</div>
        ) : <EmptyState title={t("All done for now")} body={t("New ones are on their way. Go and see somewhere new.")} art="pawikan-1" action={<Link href="/explore"><Button variant="secondary">{t("Explore")}</Button></Link>} />}
        {done.length > 0 && <details className="mt-8"><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-ink-soft">{t("Done ({n})", { n: done.length })}</summary><div className="mt-2 space-y-3">{done.map((x) => <QuestCard key={x.id} q={x} />)}</div></details>}
      </div>
    </div>
  );
}
