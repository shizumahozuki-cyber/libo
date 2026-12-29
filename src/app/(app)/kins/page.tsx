"use client";
import Link from "next/link";
import { useCollection } from "@/hooks/queries";
import { BackLink } from "@/components/BackLink";
import { KinCard } from "@/features/kins/KinCard";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { useT } from "@/i18n";

/** The album: the Kins you're raising first, then the ones still out there. */
export default function KinsPage() {
  const t = useT();
  const q = useCollection();
  const mine = q.data?.entries.filter((e) => e.owned) ?? [];
  const others = q.data?.entries.filter((e) => !e.owned) ?? [];
  return (
    <div className="mx-auto max-w-3xl px-4 pb-6">
      <header className="pb-5 pt-5 pt-safe">
        <BackLink href="/profile" label={t("Profile")} />
        <h1 className="t-display mt-1">{t("My Kins")}</h1>
        {q.data && (
          <div className="mt-2 flex items-center gap-3"><ProgressBar className="max-w-xs flex-1" value={q.data.owned / Math.max(1, q.data.total)} tone="purple" label={t("Kins found")} /><span className="shrink-0 text-sm font-semibold">{t("{n} of {max} found", { n: q.data.owned, max: q.data.total })}</span></div>
        )}
      </header>
      {q.isPending ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-64" />)}</div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <>
          {mine.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{mine.map((e) => <KinCard key={e.species.id} species={e.species} owned={e.owned} />)}</div>
          ) : (
            <EmptyState title={t("Your first Kin is waiting")} body={t("Check in at a place where one lives and it comes along with you.")} action={<Link href="/map"><Button>{t("Open the map")}</Button></Link>} />
          )}
          {others.length > 0 && (
            <section className="mt-9">
              <h2 className="t-heading">{t("Still out there")}</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{others.map((e) => <KinCard key={e.species.id} species={e.species} owned={null} />)}</div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
