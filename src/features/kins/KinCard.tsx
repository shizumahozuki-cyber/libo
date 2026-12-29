"use client";
import Link from "next/link";
import { Star } from "lucide-react";
import type { KinSpeciesDTO, UserKinProgressDTO } from "@/types/dto";
import { KinArt } from "./art/KinArt";
import { RarityBadge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { rarity } from "@/theme/tokens";
import { useT } from "@/i18n";

/** One page of the album: found, or still a shadow with a hint where to look. */
export function KinCard({ species, owned }: { species: KinSpeciesDTO; owned: UserKinProgressDTO | null }) {
  const t = useT();
  const look = rarity[species.rarity];
  if (!owned) {
    const hint = species.business ? t("Lives at {place}", { place: species.business.name }) : species.rarity === "LIMITED" ? t("Only here for a season") : t("Joins you after a quest");
    return (
      <Link href={species.business ? `/place/${species.business.slug}` : "/quests"} className="flex h-full flex-col rounded-card bg-cream-deep/70 p-3 transition active:scale-[0.98]" aria-label={t("A Kin you haven't met. {hint}", { hint })}>
        <span className="flex aspect-square items-center justify-center"><KinArt artworkKey={species.evolutions[0]!.artworkKey} size={122} silhouette /></span>
        <span className="mt-1 font-display text-lg font-semibold">???</span>
        <span className="t-caption leading-snug">{hint}</span>
      </Link>
    );
  }
  const evo = species.evolutions.find((e) => e.stage === owned.stage) ?? species.evolutions[0]!;
  return (
    <Link href={`/kins/${owned.id}`} className="flex h-full flex-col rounded-card bg-white p-3 shadow-card transition active:scale-[0.98]">
      <span className="relative flex aspect-square items-center justify-center rounded-2xl" style={{ background: look.soft }}>
        <KinArt artworkKey={evo.artworkKey} size={128} />
        {owned.isActiveCompanion && <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-chip bg-dark px-2.5 py-1 text-xs font-semibold text-yellow"><Star className="size-3.5 fill-yellow" aria-hidden /> {t("With you")}</span>}
        {owned.cycle > 0 && <span className="absolute right-2 top-2 rounded-chip bg-white px-2.5 py-1 text-xs font-semibold" aria-label={t(owned.cycle === 1 ? "{n} finished journey" : "{n} finished journeys", { n: owned.cycle })}>×{owned.cycle}</span>}
      </span>
      <span className="mt-2.5 flex items-baseline justify-between gap-2"><span className="truncate font-display text-lg font-semibold">{species.name}</span><span className="shrink-0 text-sm font-semibold text-ink-soft">{owned.status === "MAXED" ? t("Grown") : t("Lv {n}", { n: owned.level })}</span></span>
      <span className="t-caption mb-2 truncate">{evo.name}</span>
      <span className="mt-auto"><ProgressBar value={owned.status === "MAXED" ? 1 : owned.ratio} tone={owned.status === "MAXED" ? "yellow" : "teal"} height={8} label={t("{name} level progress", { name: species.name })} /></span>
      <span className="mt-2.5"><RarityBadge rarity={species.rarity} /></span>
    </Link>
  );
}
