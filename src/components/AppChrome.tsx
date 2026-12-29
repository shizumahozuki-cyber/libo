"use client";
import { useQuests, useRewards } from "@/hooks/queries";
import { NavigationBar } from "./NavigationBar";
import { CheckinCelebration } from "@/features/checkins/CheckinCelebration";
import { PendingCheckins } from "@/features/checkins/PendingCheckins";
import { OfflineBanner } from "./OfflineBanner";

export function AppChrome({ children }: { children: React.ReactNode }) {
  const quests = useQuests();
  const rewards = useRewards();
  const claimable = quests.data?.quests.filter((q) => q.status === "COMPLETED").length ?? 0;
  const available = rewards.data?.available.length ?? 0;
  return (
    <div className="min-h-dvh">
      <OfflineBanner />
      <PendingCheckins />
      <main id="main" className="pb-28">{children}</main>
      <NavigationBar badges={{ "/quests": claimable, "/rewards": available }} />
      <CheckinCelebration />
    </div>
  );
}
