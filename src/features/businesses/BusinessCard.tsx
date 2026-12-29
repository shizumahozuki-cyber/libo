import Link from "next/link";
import { CalendarDays, Check, Gift, ScrollText, Star } from "lucide-react";
import type { BusinessSummaryDTO } from "@/types/dto";
import { KinArt } from "@/features/kins/art/KinArt";
import { Pill } from "@/components/ui/Badge";
import { CategoryIcon } from "@/components/ui/icons";
import { formatDistance } from "@/lib/game/geo";
import { rarity } from "@/theme/tokens";
import { cn } from "@/lib/cn";

export function BusinessCard({ b, variant = "carousel", className }: { b: BusinessSummaryDTO; variant?: "carousel" | "row"; className?: string }) {
  if (variant === "row") {
    return (
      <Link href={`/place/${b.slug}`} className={cn("flex gap-3 rounded-card bg-white p-2.5 shadow-card transition active:scale-[0.99]", className)}>
        <div className="relative size-24 shrink-0 overflow-hidden rounded-2xl bg-cream-deep">
          {b.thumbUrl && <img src={b.thumbUrl} alt="" loading="lazy" className="size-full object-cover" />}
          {b.kin && (
            <span className="absolute -bottom-1 -right-1 rounded-full bg-white p-0.5 shadow-soft" style={{ boxShadow: `0 0 0 2px ${rarity[b.kin.rarity].color}` }}>
              <KinArt artworkKey={b.kin.artworkKey} size={34} />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1 py-0.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: b.category.color }}>
            <CategoryIcon name={b.category.icon} className="size-3.5" /> {b.category.name}
            {b.neighborhood && <span className="truncate font-medium text-ink-faint">· {b.neighborhood}</span>}
          </div>
          <h3 className="mt-0.5 truncate font-display text-[17px] font-semibold">{b.name}</h3>
          <p className="t-caption line-clamp-1">{b.tagline}</p>
          <Meta b={b} />
        </div>
      </Link>
    );
  }
  return (
    <Link href={`/place/${b.slug}`} className={cn("block w-64 shrink-0 snap-start overflow-hidden rounded-card bg-white shadow-card transition active:scale-[0.98]", className)}>
      <div className="relative h-36 bg-cream-deep">
        {b.thumbUrl && <img src={b.thumbUrl} alt="" loading="lazy" className="size-full object-cover" />}
        <div className="absolute left-2.5 top-2.5 flex gap-1.5">
          {b.isNew && <Pill tone="white">New</Pill>}
          {b.visited && <Pill tone="white" icon={<Check className="size-3" />}>Visited</Pill>}
        </div>
        {b.kin && (
          <div className="absolute -bottom-5 right-3 rounded-full bg-white p-1 shadow-card" style={{ boxShadow: `0 0 0 3px ${rarity[b.kin.rarity].color}, var(--shadow-card)` }}>
            <KinArt artworkKey={b.kin.artworkKey} size={46} title={`${b.kin.name} Kin`} />
          </div>
        )}
      </div>
      <div className="p-3.5 pt-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: b.category.color }}>
          <CategoryIcon name={b.category.icon} className="size-3.5" /> {b.category.name}
        </div>
        <h3 className="mt-0.5 truncate pr-12 font-display text-lg font-semibold">{b.name}</h3>
        <p className="t-caption truncate">{b.neighborhood ?? b.city}</p>
        <Meta b={b} />
      </div>
    </Link>
  );
}

function Meta({ b }: { b: BusinessSummaryDTO }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-ink-soft">
      {b.rating !== null && (
        <span className="inline-flex items-center gap-0.5 text-ink">
          <Star className="size-3.5 fill-yellow text-yellow" aria-hidden /> {b.rating.toFixed(1)}
        </span>
      )}
      {b.distanceM !== null && <span>{formatDistance(b.distanceM)}</span>}
      {b.isOpenNow ? <span className="text-teal-deep">Open</span> : <span className="text-ink-faint">Closed</span>}
      {b.rewardTitle && <Gift className="size-3.5 text-coral" aria-label="Has rewards" />}
      {b.hasQuest && <ScrollText className="size-3.5 text-purple" aria-label="Has quests" />}
      {b.hasEvent && <CalendarDays className="size-3.5 text-orange" aria-label="Has events" />}
    </div>
  );
}
