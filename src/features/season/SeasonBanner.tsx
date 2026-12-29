"use client";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { KinArt } from "@/features/kins/art/KinArt";
import { useSay, useT } from "@/i18n";
import { cn } from "@/lib/cn";
import { Kites } from "./Kites";
import { useSeason } from "./useSeason";

export const seasonSky = "bg-[linear-gradient(165deg,#8FD3EA_0%,#C9ECF3_48%,#FFF1D6_100%)]";

/** What's on right now, and how close you are. Nothing at all between seasons. */
export function SeasonBanner({ className }: { className?: string }) {
  const t = useT();
  const say = useSay();
  const { season, progress, joined, ready, daysLeft } = useSeason();
  if (!season) return null;
  return (
    <Link href="/season" className={cn("relative isolate flex items-end gap-2 overflow-hidden rounded-card py-4 pl-5 pr-3 shadow-card transition active:scale-[0.99]", seasonSky, className)}>
      <Kites flock="corner" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{t(daysLeft === 1 ? "{n} day left" : "{n} days left", { n: daysLeft })}</span>
        <span className="mt-0.5 flex items-center gap-1 font-display text-3xl font-semibold leading-none">{say(season.name)} <ChevronRight className="size-6" aria-hidden /></span>
        <span className="mt-1.5 block text-[15px] font-medium leading-snug">{joined ? t("{kin} is flying with you.", { kin: season.kin?.name ?? "" }) : ready ? t("{kin} is ready to join you!", { kin: season.kin?.name ?? "" }) : say(season.tagline)}</span>
        {progress && !joined && (
          <span className="mt-3 flex items-center gap-2.5"><ProgressBar className="flex-1 !bg-white/70" value={progress.done / progress.of} height={10} label={t("Season progress")} /><span className="shrink-0 text-sm font-semibold tabular-nums">{t("{n} of {max} places", { n: progress.done, max: progress.of })}</span></span>
        )}
      </span>
      {season.kin && <KinArt artworkKey={season.kin.artworkKey} size={104} silhouette={!joined && !ready} className="shrink-0" float />}
    </Link>
  );
}
