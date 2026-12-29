"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart, Search } from "lucide-react";
import { useExplore, useMe } from "@/hooks/queries";
import { useGeolocation } from "@/features/location/useGeolocation";
import { BusinessCard } from "@/features/businesses/BusinessCard";
import { EventRow } from "@/features/businesses/EventRow";
import { KinArt } from "@/features/kins/art/KinArt";
import { SeasonBanner } from "@/features/season/SeasonBanner";
import { SectionHeader } from "@/components/ui/Card";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { useSettled } from "@/hooks/useSettled";
import { useSay, useT } from "@/i18n";

/** The greeting is Filipino in both languages, the way people here say it anyway. */
const greeting = (h: number) => (h < 5 ? "Gising ka pa" : h < 11 ? "Magandang umaga" : h < 13 ? "Magandang tanghali" : h < 18 ? "Magandang hapon" : "Magandang gabi");

export default function ExplorePage() {
  const t = useT();
  const { origin } = useGeolocation();
  const q = useExplore(origin);
  const me = useMe();
  const [hello, setHello] = useState("Magandang araw");
  useEffect(() => setHello(greeting((new Date().getUTCHours() + 8) % 24)), []);
  const buddy = me.data?.activeKin;
  const settled = useSettled();
  return (
    <div className="mx-auto max-w-2xl">
      <header className="px-4 pb-1 pt-6 pt-safe">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0 pb-1"><p className="truncate font-semibold text-ink-soft">{hello}{me.data ? `, ${me.data.profile.displayName}` : ""}!</p><h1 className="t-display">{t("Explore")}</h1></div>
          {buddy && (
            <Link href={`/kins/${buddy.id}`} aria-label={t("{kin} is with you, {n} of 5 hearts", { kin: buddy.name, n: buddy.hearts })} className="relative -mb-1 shrink-0">
              <KinArt artworkKey={buddy.artworkKey} size={88} />
              <span className="absolute -bottom-0.5 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-chip bg-white px-2 py-0.5 text-sm font-semibold shadow-soft"><Heart className="size-4 fill-coral text-coral" aria-hidden /> {buddy.hearts}</span>
            </Link>
          )}
        </div>
        <Link href="/map" className="mt-4 flex h-13 items-center gap-3 rounded-2xl bg-white px-4 text-ink-faint shadow-soft"><Search className="size-5 text-orange-ink" aria-hidden /> {t("Search the map")}</Link>
        <SeasonBanner className="mt-4" />
      </header>
      {q.isPending ? (
        <div className="space-y-3 px-4 pt-5"><CardSkeleton /><CardSkeleton /></div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data?.sections.length ? (
        <EmptyState title={t("LIBO is just arriving here")} body={t("We're adding places near you. Try another area on the map.")} />
      ) : (
        <div className="space-y-8 pb-6 pt-6">
          {q.data.sections.slice(0, settled ? 2 : 1).map((s) => <Carousel key={s.key} s={s} first={settled ? undefined : 2} />)}
          {settled && q.data.weekend.length > 0 && <section className="px-4"><SectionHeader title={t("Coming up")} subtitle={t("Music, markets and nights out")} /><div className="space-y-2.5">{q.data.weekend.slice(0, 4).map((e) => <EventRow key={e.id} e={e} />)}</div></section>}
          {settled && q.data.sections.slice(2).map((s) => <Carousel key={s.key} s={s} />)}
        </div>
      )}
    </div>
  );
}

function Carousel({ s, first }: { first?: number; s: { key: string; title: string; subtitle: string; items: Parameters<typeof BusinessCard>[0]["b"][] } }) {
  const say = useSay();
  return (
    <section>
      <div className="px-4"><SectionHeader title={say(s.title)} subtitle={say(s.subtitle)} /></div>
      <div className="scrollbar-none flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-3">{s.items.slice(0, first).map((b) => <BusinessCard key={b.id} b={b} />)}</div>
    </section>
  );
}
