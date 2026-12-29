"use client";
import Link from "next/link";
import { CalendarDays, Check, Gift, Star } from "lucide-react";
import type { BusinessSummaryDTO } from "@/types/dto";
import { KinArt } from "@/features/kins/art/KinArt";
import { CategoryIcon } from "@/components/ui/icons";
import { formatDistance } from "@/lib/game/geo";
import { useSay, useT } from "@/i18n";
import { cn } from "@/lib/cn";

/** A place, with its Kin standing in front of it. */
export function BusinessCard({ b, variant = "carousel", className }: { b: BusinessSummaryDTO; variant?: "carousel" | "row"; className?: string }) {
  const t = useT();
  const say = useSay();
  if (variant === "row") {
    return (
      <Link href={`/place/${b.slug}`} className={cn("flex items-center gap-3 rounded-card bg-white p-2.5 shadow-card transition active:scale-[0.99]", className)}>
        <span className="relative size-24 shrink-0">
          <Picture b={b} className="size-full rounded-2xl" />
          {b.kin && <KinArt artworkKey={b.kin.artworkKey} size={58} className="absolute -bottom-2 -right-3 drop-shadow-[0_2px_0_rgb(255_255_255/.9)]" />}
        </span>
        <span className="min-w-0 flex-1 py-0.5 pl-1.5">
          <span className="block truncate font-display text-lg font-semibold leading-tight">{b.name}</span>
          <span className="t-caption block truncate">{say(b.category.name)}, {b.neighborhood ?? b.city}</span>
          <Facts b={b} />
        </span>
      </Link>
    );
  }
  return (
    <Link href={`/place/${b.slug}`} className={cn("block w-66 shrink-0 snap-start rounded-card bg-white shadow-card transition active:scale-[0.98]", className)}>
      <span className="relative block">
        <Picture b={b} className="h-36 w-full rounded-t-card" />
        {(b.isNew || b.visited) && <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-chip bg-white px-2.5 py-1 text-xs font-semibold">{b.visited ? <><Check className="size-3.5" strokeWidth={3} aria-hidden /> {t("Been here")}</> : t("New")}</span>}
        {b.kin && <KinArt artworkKey={b.kin.artworkKey} size={86} title={b.kin.name} className="absolute -bottom-7 right-2 drop-shadow-[0_2px_0_rgb(255_255_255/.9)]" />}
      </span>
      <span className="block p-3.5 pt-3">
        <span className="block truncate pr-20 font-display text-lg font-semibold leading-tight">{b.name}</span>
        <span className="t-caption block truncate pr-14">{say(b.category.name)}, {b.neighborhood ?? b.city}</span>
        <Facts b={b} />
      </span>
    </Link>
  );
}

function Picture({ b, className }: { b: BusinessSummaryDTO; className: string }) {
  return <span className={cn("flex items-center justify-center overflow-hidden", className)} style={{ background: `color-mix(in srgb, ${b.category.color} 22%, #fff7e8)` }}>{b.thumbUrl ? <img src={b.thumbUrl} alt="" loading="lazy" className="size-full object-cover" /> : <CategoryIcon name={b.category.icon} className="size-9" style={{ color: b.category.color }} />}</span>;
}

function Facts({ b }: { b: BusinessSummaryDTO }) {
  const t = useT();
  return (
    <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[13px] font-semibold text-ink-soft">
      {b.rating !== null && <span className="inline-flex items-center gap-0.5 text-ink"><Star className="size-4 fill-yellow text-yellow" aria-hidden /> {b.rating.toFixed(1)}</span>}
      {b.distanceM !== null && <span>{formatDistance(b.distanceM)}</span>}
      <span className={b.isOpenNow ? "text-teal-ink" : undefined}>{b.isOpenNow ? t("Open") : t("Closed")}</span>
      {b.rewardTitle && <Gift className="size-4 text-coral" aria-label={t("Gives a reward")} />}
      {b.hasEvent && <CalendarDays className="size-4 text-orange-ink" aria-label={t("Has an event")} />}
    </span>
  );
}
