import { localDateKey, localDayOfWeek, startOfLocalDay } from "./game/time";

/**
 * "Your week": the few numbers a café owner can act on, from Monday to Sunday in local time.
 * Pure, so the server and the phone demo share it and it can be tested without a database.
 */
const DAY = 86_400_000;

export interface ReportInput {
  now: Date;
  timeZone: string;
  /** 0 = this week so far, 1 = last week, … */
  weeksAgo: number;
  /** Verified check-ins here. Must reach back at least to the week before the one reported. */
  visits: { userId: string; at: Date; together?: boolean }[];
  /** Each visitor's very first check-in here, ever. */
  firstVisit: Map<string, Date>;
  /** Check-ins LIBO turned down during these weeks. */
  refused: { reason: string | null; at: Date }[];
  rewardsUsed: { title: string; costCents: number | null; at: Date }[];
  /** Times the place appeared on someone's map, and times its page was opened, during the week. */
  seen: { map: number; opened: number };
  /** Days of the week the place opens (0 = Sunday). Empty = unknown, treated as every day. */
  openDays: number[];
}

export type RefusedKind = "far" | "again" | "code" | "other";
export interface Idea {
  id: "first-steps" | "quiet-day" | "new-faces" | "regulars" | "no-rewards" | "steady";
  /** Day of the week for "quiet-day" (0 = Sunday). */
  day?: number;
}

export interface WeekReport {
  from: string;
  to: string;
  weeksAgo: number;
  /** False while the week is still running. */
  complete: boolean;
  visits: number;
  /** Visits in the same stretch of the week before, so Wednesday is compared with Wednesday. */
  visitsBefore: number;
  days: { date: string; weekday: number; visits: number; open: boolean; past: boolean }[];
  busiest: number | null;
  people: number;
  newFaces: number;
  cameBack: number;
  /** Visits by people who came with a LIBO friend. */
  withFriend: number;
  seenOnMap: number;
  opened: number;
  rewards: { title: string; count: number; costCents: number | null }[];
  rewardsUsed: number;
  /** Null until the owner has told us what the rewards cost to make. */
  rewardCostCents: number | null;
  refused: { kind: RefusedKind; count: number }[];
  idea: Idea;
}

const REFUSED: Record<string, RefusedKind> = { TOO_FAR: "far", IMPOSSIBLE_TRAVEL: "far", LOW_ACCURACY: "far", SUSPICIOUS_GPS: "far", COOLDOWN: "again", INVALID_CODE: "code" };

/** Monday 00:00 to the next Monday 00:00, local time. `until` stops at now while the week is running. */
export function weekRange(now: Date, timeZone: string, weeksAgo: number) {
  const sinceMonday = (localDayOfWeek(now, timeZone) + 6) % 7;
  const start = startOfLocalDay(now, timeZone).getTime() - (sinceMonday + weeksAgo * 7) * DAY;
  const end = start + 7 * DAY;
  return { start, end, until: Math.min(end, now.getTime()), weekBefore: start - 7 * DAY };
}

export function buildWeekReport(i: ReportInput): WeekReport {
  const { start, end, until } = weekRange(i.now, i.timeZone, i.weeksAgo);
  const inWeek = (d: Date) => d.getTime() >= start && d.getTime() < until;
  const visits = i.visits.filter((v) => inWeek(v.at));
  const before = i.visits.filter((v) => v.at.getTime() >= start - 7 * DAY && v.at.getTime() < until - 7 * DAY);

  const days = Array.from({ length: 7 }, (_, n) => {
    const at = new Date(start + n * DAY);
    const weekday = (n + 1) % 7;
    return {
      date: localDateKey(at, i.timeZone),
      weekday,
      visits: visits.filter((v) => v.at.getTime() >= at.getTime() && v.at.getTime() < at.getTime() + DAY).length,
      open: !i.openDays.length || i.openDays.includes(weekday),
      past: at.getTime() + DAY <= i.now.getTime(),
    };
  });
  const most = Math.max(...days.map((d) => d.visits));
  const busiest = most > 0 ? days.findIndex((d) => d.visits === most) : null;

  const perPerson = new Map<string, number>();
  for (const v of visits) perPerson.set(v.userId, (perPerson.get(v.userId) ?? 0) + 1);
  const newFaces = [...perPerson.keys()].filter((u) => (i.firstVisit.get(u)?.getTime() ?? 0) >= start).length;
  const cameBack = [...perPerson].filter(([u, n]) => n > 1 || (i.firstVisit.get(u)?.getTime() ?? start) < start).length;

  const used = i.rewardsUsed.filter((r) => inWeek(r.at));
  const byTitle = new Map<string, { title: string; count: number; costCents: number | null }>();
  for (const r of used) {
    const row = byTitle.get(r.title) ?? { title: r.title, count: 0, costCents: r.costCents };
    row.count++;
    byTitle.set(r.title, row);
  }
  const rewards = [...byTitle.values()].sort((a, b) => b.count - a.count);
  const rewardCostCents = rewards.some((r) => r.costCents === null) ? null : rewards.reduce((s, r) => s + r.count * r.costCents!, 0);

  const counts = new Map<RefusedKind, number>();
  for (const r of i.refused.filter((r) => inWeek(r.at))) {
    const kind = REFUSED[r.reason ?? ""] ?? "other";
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }

  return {
    from: localDateKey(new Date(start), i.timeZone),
    to: localDateKey(new Date(end - DAY), i.timeZone),
    weeksAgo: i.weeksAgo,
    complete: i.now.getTime() >= end,
    visits: visits.length,
    visitsBefore: before.length,
    days,
    busiest,
    people: perPerson.size,
    newFaces,
    cameBack,
    withFriend: visits.filter((v) => v.together).length,
    seenOnMap: i.seen.map,
    opened: i.seen.opened,
    rewards,
    rewardsUsed: used.length,
    rewardCostCents,
    refused: [...counts].map(([kind, count]) => ({ kind, count })).sort((a, b) => b.count - a.count),
    idea: pickIdea({ visits: visits.length, newFaces, cameBack, days, rewardsUsed: used.length }),
  };
}

/** One suggestion, the most useful first. Never a list: a busy owner does one thing or nothing. */
function pickIdea(w: { visits: number; newFaces: number; cameBack: number; days: WeekReport["days"]; rewardsUsed: number }): Idea {
  if (w.visits < 3) return { id: "first-steps" };
  const seenDays = w.days.filter((d) => d.past && d.open);
  if (seenDays.length >= 4) {
    const quiet = seenDays.reduce((a, b) => (b.visits < a.visits ? b : a));
    const average = seenDays.reduce((s, d) => s + d.visits, 0) / seenDays.length;
    if (quiet.visits <= average / 2.5) return { id: "quiet-day", day: quiet.weekday };
  }
  if (w.newFaces === 0) return { id: "new-faces" };
  if (w.cameBack < w.newFaces) return { id: "regulars" };
  if (w.rewardsUsed === 0) return { id: "no-rewards" };
  return { id: "steady" };
}

/** What a "free drink after 11 visits" really costs. Shared by the setup, the rewards page and the report. */
export function rewardMath({ visits, spendCents, costCents }: { visits: number; spendCents: number; costCents: number }) {
  const earned = visits * spendCents;
  return { earnedCents: earned, share: earned > 0 ? costCents / earned : 0 };
}
