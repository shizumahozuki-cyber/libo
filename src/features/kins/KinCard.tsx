import Link from "next/link";
import { Lock, Star } from "lucide-react";
import type { KinSpeciesDTO, UserKinProgressDTO } from "@/types/dto";
import { KinArt } from "./art/KinArt";
import { RarityBadge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { rarity } from "@/theme/tokens";
import { cn } from "@/lib/cn";

export function KinCard({ species, owned }: { species: KinSpeciesDTO; owned: UserKinProgressDTO | null }) {
  const evo = owned ? (species.evolutions.find((e) => e.stage === owned.stage) ?? species.evolutions[0]) : species.evolutions[0];
  const t = rarity[species.rarity];
  const body = (
    <div
      className={cn("relative flex h-full flex-col overflow-hidden rounded-card bg-white p-3 shadow-card transition", owned && "active:scale-[0.98]")}
      style={owned && t.glow ? { boxShadow: `0 0 0 2px ${t.color}, var(--shadow-card)` } : undefined}
    >
      <div className="relative flex aspect-square items-center justify-center rounded-2xl" style={{ background: owned ? t.soft : "var(--color-cream-deep)" }}>
        {evo && <KinArt artworkKey={evo.artworkKey} size={120} silhouette={!owned} title={owned ? evo.name : undefined} />}
        {!owned && <Lock className="absolute size-7 text-ink/30" aria-label="Not yet collected" />}
        {owned?.isActiveCompanion && (
          <span className="t-badge absolute left-2 top-2 inline-flex items-center gap-1 rounded-chip bg-dark px-2 py-1 text-yellow">
            <Star className="size-3 fill-yellow" aria-hidden /> Buddy
          </span>
        )}
        {owned && owned.cycle > 0 && <span className="t-badge absolute right-2 top-2 rounded-chip bg-white/90 px-2 py-1">×{owned.cycle}</span>}
      </div>
      <div className="mt-2.5 flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate font-display text-[17px] font-semibold">{owned ? species.name : "???"}</h3>
          {owned && <span className="shrink-0 font-display text-sm font-semibold text-ink-soft">Lv {owned.level}</span>}
        </div>
        <p className="t-caption truncate">{owned ? evo?.name : species.business ? `Found at ${species.business.name}` : "Hidden reward"}</p>
        <div className="mt-2"><RarityBadge rarity={species.rarity} /></div>
        {owned && (
          <div className="mt-auto pt-2.5">
            <ProgressBar value={owned.ratio} tone={owned.status === "MAXED" ? "yellow" : "teal"} height={7} label={`${species.name} level progress`} />
            <p className="mt-1 truncate text-[11px] font-semibold text-ink-soft">{owned.status === "MAXED" ? "Max level · reward ready" : species.ability.name}</p>
          </div>
        )}
      </div>
    </div>
  );
  if (owned) return <Link href={`/kins/${owned.id}`} className="block h-full">{body}</Link>;
  return (
    <Link href={species.business ? `/place/${species.business.slug}` : "/quests"} className="block h-full" aria-label={`Undiscovered ${rarity[species.rarity].label} Kin`}>
      {body}
    </Link>
  );
}
