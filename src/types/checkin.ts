import type { Snack } from "@/lib/game/care";

/** How one Kin changed because of a visit. */
export interface KinGrowth {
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
}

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
  /** The Kin that lives here. */
  kin: KinGrowth | null;
  /** A buddy without a home of its own (from a quest or a season) grows wherever you take it. */
  buddy: KinGrowth | null;
  /** The snack that came with this visit. */
  snack: Snack | null;
  /** Friends who checked in here around the same time. */
  together: { names: string[]; xp: number } | null;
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
