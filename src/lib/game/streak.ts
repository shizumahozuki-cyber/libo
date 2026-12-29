import { daysBetween } from "./time";

export interface StreakState {
  current: number;
  longest: number;
  lastDate: string | null;
}

export interface StreakUpdate extends StreakState {
  /** true if the streak counter changed today (first qualifying visit of the day) */
  advanced: boolean;
  broken: boolean;
}

/**
 * Advance a streak for a qualifying visit on local date `today`.
 * Forgiving by design: up to `graceDays` missed days keep the streak alive.
 */
export function advanceStreak(state: StreakState, today: string, graceDays: number): StreakUpdate {
  if (!state.lastDate) return { current: 1, longest: Math.max(1, state.longest), lastDate: today, advanced: true, broken: false };
  const gap = daysBetween(state.lastDate, today);
  if (gap <= 0) return { ...state, advanced: false, broken: false };
  if (gap <= 1 + graceDays) {
    const current = state.current + 1;
    return { current, longest: Math.max(current, state.longest), lastDate: today, advanced: true, broken: false };
  }
  return { current: 1, longest: Math.max(1, state.longest), lastDate: today, advanced: true, broken: true };
}

/** Streak as displayed today: shows 0 if it has lapsed beyond the grace window. */
export function displayStreak(state: StreakState, today: string, graceDays: number): number {
  if (!state.lastDate) return 0;
  return daysBetween(state.lastDate, today) <= 1 + graceDays ? state.current : 0;
}
