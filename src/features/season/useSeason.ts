"use client";
import { useMeta, useQuests } from "@/hooks/queries";

/** The season that is on, with this explorer's own progress in it. */
export function useSeason() {
  const meta = useMeta();
  const quests = useQuests();
  const season = meta.data?.season ?? null;
  const mine = (quests.data?.quests ?? []).filter((q) => q.season !== null && q.season === season?.slug);
  // The one that brings the season's Kin is the main thread; the others are stops along the way.
  const main = mine.find((q) => q.reward.kinName) ?? null;
  const step = main?.requirements[0];
  return {
    season, quests: mine, loading: meta.isPending || quests.isPending,
    progress: step ? { done: Math.min(step.current, step.target), of: step.target } : null,
    joined: main?.status === "CLAIMED",
    ready: main?.status === "COMPLETED",
    daysLeft: season ? Math.max(0, Math.ceil((Date.parse(season.endsAt) - Date.now()) / 86_400_000)) : 0,
  };
}
