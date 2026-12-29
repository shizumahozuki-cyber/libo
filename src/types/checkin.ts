/** Check-in API response contract (shared by server and client). */
export interface CheckinSuccess {
  ok: true;
  checkInId: string;
  business: { id: string; name: string; slug: string };
  method: "GPS" | "QR" | "GPS_QR";
  xpEligible: boolean;
  isFirstVisit: boolean;
  awards: { source: string; amount: number; reason: string }[];
  xpTotalGained: number;
  user: { totalXp: number; levelBefore: number; levelAfter: number; ratio: number; ratioBefore: number; xpToNext: number };
  kin: null | {
    userKinId: string;
    speciesName: string;
    speciesSlug: string;
    rarity: string;
    collected: boolean;
    xpGained: number;
    levelBefore: number;
    levelAfter: number;
    stageBefore: number;
    stageAfter: number;
    stageName: string;
    artworkKey: string;
    previousArtworkKey: string;
    evolved: boolean;
    reachedMax: boolean;
    maxLevel: number;
    ratio: number;
    ratioBefore: number;
  };
  streak: { current: number; advanced: boolean };
  questsCompleted: { questId: string; title: string }[];
  questsProgressed: { questId: string; title: string; ratio: number }[];
  rewardsUnlocked: { userRewardId: string; rewardId: string; title: string; businessName: string | null }[];
  badgesEarned: { slug: string; name: string; icon: string; xpReward: number }[];
  replayed?: boolean;
}

export interface CheckinFailure {
  ok: false;
  code: string;
  message: string;
  status: "REJECTED" | "FLAGGED";
  distanceM: number | null;
}

export type CheckinResult = CheckinSuccess | CheckinFailure;
