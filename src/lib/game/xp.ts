import type { XPConfig } from "./config";

export type XPAwardSource =
  | "CHECKIN_FIRST_VISIT"
  | "CHECKIN_RETURN_VISIT"
  | "NEW_CATEGORY"
  | "DAILY_EXPLORATION"
  | "STREAK_BONUS";

export interface XPAward {
  source: XPAwardSource;
  amount: number;
  reason: string;
}

export interface CheckinXpInput {
  businessName: string;
  categoryName: string;
  isFirstVisit: boolean;
  isNewCategory: boolean;
  isFirstCheckinToday: boolean;
  /** streak length after this check-in, only set when the streak advanced today */
  streakReached: number | null;
  /** campaign multiplier on top of the global multiplier (1 = none) */
  campaignMultiplier?: number;
}

/** Pure XP calculation for a verified, XP-eligible check-in. */
export function computeCheckinXp(input: CheckinXpInput, cfg: XPConfig): XPAward[] {
  const mult = cfg.globalMultiplier * (input.campaignMultiplier ?? 1);
  const scale = (n: number) => Math.round(n * mult);
  const awards: XPAward[] = [];

  if (input.isFirstVisit) {
    awards.push({ source: "CHECKIN_FIRST_VISIT", amount: scale(cfg.firstVisit), reason: `First visit · ${input.businessName}` });
  } else {
    awards.push({ source: "CHECKIN_RETURN_VISIT", amount: scale(cfg.returnVisit), reason: `Return visit · ${input.businessName}` });
  }
  if (input.isNewCategory) {
    awards.push({ source: "NEW_CATEGORY", amount: scale(cfg.newCategory), reason: `New category discovered · ${input.categoryName}` });
  }
  if (input.isFirstCheckinToday && cfg.dailyExploration > 0) {
    awards.push({ source: "DAILY_EXPLORATION", amount: scale(cfg.dailyExploration), reason: "Daily exploration bonus" });
  }
  if (input.streakReached !== null) {
    const bonus = cfg.streakBonuses[String(input.streakReached)];
    if (bonus) awards.push({ source: "STREAK_BONUS", amount: scale(bonus), reason: `${input.streakReached}-day streak` });
  }
  return awards.filter((a) => a.amount > 0);
}

export const sumXp = (awards: { amount: number }[]) => awards.reduce((s, a) => s + a.amount, 0);
