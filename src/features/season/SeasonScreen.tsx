"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, MapPin } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/States";
import { BusinessCard } from "@/features/businesses/BusinessCard";
import { KinArt } from "@/features/kins/art/KinArt";
import { useGeolocation } from "@/features/location/useGeolocation";
import { QuestCard } from "@/features/quests/QuestCard";
import { useSay, useT } from "@/i18n";
import { api, qs } from "@/lib/api";
import { HOME_REGION, inRegion } from "@/services/map/pack";
import type { BusinessSummaryDTO } from "@/types/dto";
import { cn } from "@/lib/cn";
import { Kites } from "./Kites";
import { seasonSky } from "./SeasonBanner";
import { useSeason } from "./useSeason";

export function SeasonScreen() {
  const t = useT();
  const say = useSay();
  const { season, quests, progress, joined, ready, daysLeft, loading } = useSeason();
  const { origin } = useGeolocation();
  const from = origin && inRegion(origin) ? origin : HOME_REGION.center;
  const places = useQuery({ queryKey: ["nearby", "season", from.lat.toFixed(2), from.lng.toFixed(2)], queryFn: () => api<{ items: BusinessSummaryDTO[] }>(`/api/businesses/nearby${qs({ lat: from.lat, lng: from.lng, radius: 50000 })}`), enabled: Boolean(season) });
  if (loading) return <Skeleton className="m-4 h-96" />;
  if (!season) return <EmptyState className="pt-24" title={t("No season right now")} body={t("Something new is on its way. Until then, every place is still worth a visit.")} art="maya-2" action={<Link href="/map"><Button>{t("Open the map")}</Button></Link>} />;
  const fresh = (places.data?.items ?? []).filter((b) => b.inSeason && !b.visited);
  const kin = season.kin?.name ?? "";
  const left = progress ? progress.of - progress.done : 0;
  return (
    <div className="mx-auto max-w-2xl pb-6 sm:pt-4">
      <header className={cn("relative isolate overflow-hidden px-5 pb-7 pt-safe text-center sm:rounded-sheet", seasonSky)}>
        <Kites className="h-3/4" />
        <div className="flex pt-4 text-left"><Link href="/explore" aria-label={t("Back")} className="flex size-12 items-center justify-center rounded-2xl bg-white shadow-soft"><ArrowLeft className="size-5" aria-hidden /></Link></div>
        {season.kin && <KinArt artworkKey={season.kin.artworkKey} size={210} silhouette={!joined && !ready} className="mx-auto -mt-3" float />}
        <h1 className="t-display mt-1 text-[3rem]">{say(season.name)}</h1>
        <p className="mt-2 text-lg font-medium">{joined ? t("{kin} is flying with you.", { kin }) : ready ? t("{kin} is ready to join you!", { kin }) : t(left === 1 ? "Visit {n} more new place and {kin} joins you." : "Visit {n} more new places and {kin} joins you.", { n: left, kin })}</p>
        {progress && !joined && <div className="mx-auto mt-4 max-w-xs"><ProgressBar className="!bg-white/70" value={progress.done / progress.of} height={14} label={t("Season progress")} /><p className="mt-1.5 text-sm font-semibold tabular-nums">{t("{n} of {max} places", { n: progress.done, max: progress.of })}</p></div>}
      </header>
      <div className="space-y-4 px-4 pt-5">
        <Card className="p-5"><p className="leading-relaxed">{say(season.story)}</p><p className="mt-3 font-semibold">{t(daysLeft === 1 ? "{n} day left" : "{n} days left", { n: daysLeft })}</p></Card>
        <h2 className="t-heading px-1 pt-3">{t("Along the way")}</h2>
        {[...quests].sort((a, b) => Number(b.status === "COMPLETED") - Number(a.status === "COMPLETED")).map((q) => <QuestCard key={q.id} q={q} />)}
        {fresh.length > 0 && (
          <section className="pt-3">
            <h2 className="t-heading px-1">{t("New to you")}</h2>
            <div className="mt-3 space-y-3">{fresh.slice(0, 5).map((b) => <BusinessCard key={b.id} b={b} variant="row" />)}</div>
            <Link href="/map" className="mt-4 block"><Button variant="secondary" size="lg" block icon={<MapPin className="size-5" aria-hidden />}>{t("See them on the map")}</Button></Link>
          </section>
        )}
      </div>
    </div>
  );
}
