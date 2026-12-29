"use client";
import Link from "next/link";
import { Search } from "lucide-react";
import { useExplore, useMe } from "@/hooks/queries";
import { useGeolocation } from "@/features/location/useGeolocation";
import { BusinessCard } from "@/features/businesses/BusinessCard";
import { SectionHeader } from "@/components/ui/Card";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { ErrorState, EmptyState } from "@/components/ui/States";
import { XPBar } from "@/components/ui/ProgressBar";
import { KinArt } from "@/features/kins/art/KinArt";
import { EventRow } from "@/features/businesses/PlaceScreen";

export default function ExplorePage() {
  const { origin } = useGeolocation();
  const q = useExplore(origin);
  const me = useMe();
  return (
    <div className="mx-auto max-w-2xl">
      <header className="px-4 pb-2 pt-6 pt-safe">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="t-caption">Magandang araw{me.data ? `, ${me.data.profile.displayName}` : ""}!</p>
            <h1 className="t-display">Explore</h1>
          </div>
          {me.data?.activeKin && (
            <Link href={`/kins/${me.data.activeKin.id}`} aria-label={`Your buddy ${me.data.activeKin.name}`} className="rounded-full bg-white p-1 shadow-card">
              <KinArt artworkKey={me.data.activeKin.artworkKey} size={56} />
            </Link>
          )}
        </div>
        {me.data && <div className="mt-4 rounded-card bg-white p-3.5 shadow-card"><XPBar level={me.data.level.level} ratio={me.data.level.ratio} xpToNext={me.data.level.xpToNext} title={me.data.level.title} /></div>}
        <Link href="/map" className="mt-3 flex h-12 items-center gap-3 rounded-2xl bg-white px-4 text-ink-faint shadow-soft"><Search className="size-5 text-orange" aria-hidden /> Search the map</Link>
      </header>
      {q.isPending ? (
        <div className="space-y-3 px-4 pt-4"><CardSkeleton /><CardSkeleton /></div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data?.sections.length ? (
        <EmptyState title="LIBO is just arriving here" body="We're adding places near you. Try another area on the map." />
      ) : (
        <div className="space-y-8 pb-6 pt-5">
          {q.data.sections.slice(0, 2).map((s) => <Carousel key={s.key} s={s} />)}
          {q.data.weekend.length > 0 && (
            <section className="px-4">
              <SectionHeader title="Explore This Weekend" subtitle="Events, markets and limited Kins" />
              <div className="space-y-2.5">{q.data.weekend.slice(0, 4).map((e) => <EventRow key={e.id} e={e} />)}</div>
            </section>
          )}
          {q.data.sections.slice(2).map((s) => <Carousel key={s.key} s={s} />)}
        </div>
      )}
    </div>
  );
}

function Carousel({ s }: { s: { key: string; title: string; subtitle: string; items: Parameters<typeof BusinessCard>[0]["b"][] } }) {
  return (
    <section aria-labelledby={`sec-${s.key}`}>
      <div className="px-4"><SectionHeader title={s.title} subtitle={s.subtitle} /></div>
      <div className="scrollbar-none flex snap-x gap-3 overflow-x-auto px-4 pb-3">
        {s.items.map((b) => <BusinessCard key={b.id} b={b} />)}
      </div>
    </section>
  );
}
