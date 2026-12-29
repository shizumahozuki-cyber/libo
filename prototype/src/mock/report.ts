import { buildWeekReport, weekRange, type WeekReport } from "@/lib/report";
import { DEFAULT_GAME_CONFIG as CFG } from "@/lib/game";
import { MOONLIGHT_SLUG, bizById, capturedLog, getWorld, kinDefForBusiness, manageOf } from "./state";
import { localDay, slide } from "./time";

const TZ = CFG.streak.timezone;

/**
 * Moonlight's captured crowd, moved to now by whole weeks so Saturday's crowd stays on a Saturday.
 * The few days since then repeat the same weekdays from the week before.
 */
function moonlightLog(now: number) {
  const { log, capturedAt } = capturedLog;
  const behind = Math.max(0, localDay(now) - localDay(Date.parse(capturedAt)));
  const rest = behind % 7;
  const base = slide(log, behind - rest);
  const last = localDay(now) - rest;
  const day = (iso: string) => localDay(Date.parse(iso.length === 10 ? `${iso}T04:00:00Z` : iso));
  const again = <E,>(list: E[], when: (e: E) => string) => list.filter((e) => day(when(e)) + 7 > last && day(when(e)) + 7 <= last + rest).map((e) => slide(e, 7));
  return {
    ...base,
    visits: [...base.visits, ...again(base.visits, (v) => v.at)],
    refused: [...base.refused, ...again(base.refused, (v) => v.at)],
    used: [...base.used, ...again(base.used, (v) => v.at)],
    seen: [...base.seen, ...again(base.seen, (v) => v.date)],
  };
}

export function weekReport(placeId: string, weeksAgo: number, now = new Date()): { report: WeekReport; kin: { name: string; artworkKey: string | null; raising: number; almost: number } | null } {
  const w = getWorld();
  const place = bizById(placeId)!;
  const manage = manageOf(placeId)!;
  const log = place.slug === MOONLIGHT_SLUG ? moonlightLog(now.getTime()) : null;
  // People on this phone. Jade is already part of Moonlight's crowd, so her new visits count as the same person.
  const local = Object.values(w.explorers).flatMap((x) => x.visits.filter((v) => v.businessId === placeId && !v.flags.includes("captured")).map((v) => ({ userId: x.id === "jade" && log ? `u${log.jade}` : x.id, at: new Date(v.at), together: v.flags.includes("together") })));
  const visits = [...(log?.visits ?? []).map((v) => ({ userId: `u${v.u}`, at: new Date(v.at), together: Boolean(v.w) })), ...local].sort((a, b) => a.at.getTime() - b.at.getTime());
  const firstVisit = new Map(Object.entries(log?.first ?? {}).map(([u, at]) => [`u${u}`, new Date(at)]));
  for (const v of visits) if (!firstVisit.has(v.userId)) firstVisit.set(v.userId, v.at);
  const costOf = (title: string) => manage.rewards.find((r) => r.title === title)?.costCents ?? null;
  const range = weekRange(now, TZ, weeksAgo);
  const inWeek = (log?.seen ?? []).filter((s) => localDay(Date.parse(`${s.date}T04:00:00Z`)) >= localDay(range.start) && localDay(Date.parse(`${s.date}T04:00:00Z`)) <= localDay(range.until - 1));
  const report = buildWeekReport({
    now, timeZone: TZ, weeksAgo, visits, firstVisit,
    refused: [...(log?.refused ?? []).map((r) => ({ reason: r.reason, at: new Date(r.at) })), ...w.refused.filter((r) => r.placeId === placeId).map((r) => ({ reason: r.reason, at: new Date(r.at) }))],
    rewardsUsed: [...(log?.used ?? []).map((r) => ({ title: r.title, costCents: r.costCents, at: new Date(r.at) })), ...w.bizRedemptions.filter((r) => r.placeId === placeId).map((r) => ({ title: r.reward, costCents: costOf(r.reward), at: new Date(r.at) }))],
    seen: { map: inWeek.reduce((s, d) => s + d.map, 0), opened: inWeek.reduce((s, d) => s + d.opened, 0) },
    openDays: [...new Set(manage.hours.map((h) => h.dayOfWeek))],
  });
  const def = kinDefForBusiness(place.slug);
  const levels = def ? [...(log?.kinLevels ?? []), ...Object.values(w.explorers).flatMap((x) => (x.kins[def.key] ? [x.kins[def.key]!.level] : []))] : [];
  return { report, kin: def ? { name: manage.kinSpecies[0]?.name ?? def.name, artworkKey: `${def.art}-${def.stages.length}`, raising: levels.length, almost: levels.filter((l) => l === def.maxLevel - 1).length } : null };
}
