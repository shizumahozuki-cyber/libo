"use client";
import { KinArt } from "@/features/kins/art/KinArt";
import { useT } from "@/i18n";
import { visitsToKinLevel } from "@/lib/game/kin";
import type { KinEvolutionDTO } from "@/types/dto";
import { cn } from "@/lib/cn";

/** Its forms in a row: the ones you've seen, and the shadow of what comes next. */
export function EvolutionRow({ evolutions, stage }: { evolutions: KinEvolutionDTO[]; stage: number }) {
  const t = useT();
  return (
    <ol className="flex gap-2">
      {evolutions.map((e) => {
        const reached = stage >= e.stage;
        const at = visitsToKinLevel(e.minLevel);
        return (
          <li key={e.stage} className={cn("flex min-w-0 flex-1 flex-col items-center rounded-2xl px-1 pb-2.5 pt-2 text-center", e.stage === stage ? "bg-teal-soft" : "bg-cream")}>
            <KinArt artworkKey={e.artworkKey} size={76} silhouette={!reached} />
            <span className="mt-1 text-sm font-semibold leading-tight">{reached ? e.name : "???"}</span>
            <span className="text-xs text-ink-soft">{at === 1 ? t("first visit") : t("about {n} visits", { n: at })}</span>
          </li>
        );
      })}
    </ol>
  );
}
