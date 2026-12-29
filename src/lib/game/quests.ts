import { z } from "zod";
import { isoWeekKey, localDateKey, monthKey } from "./time";

/** A single quest requirement. Quests may combine several (all must be met). */
export const questRequirementSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("visit_business"), businessId: z.string(), count: z.number().int().positive(), label: z.string().optional() }),
  z.object({ type: z.literal("visit_category"), category: z.string(), count: z.number().int().positive(), distinct: z.boolean().default(true), label: z.string().optional() }),
  z.object({ type: z.literal("visit_city"), city: z.string(), count: z.number().int().positive(), label: z.string().optional() }),
  z.object({ type: z.literal("visit_new"), count: z.number().int().positive(), label: z.string().optional() }),
  z.object({ type: z.literal("visit_hidden_gem"), count: z.number().int().positive(), label: z.string().optional() }),
  z.object({ type: z.literal("complete_checkins"), count: z.number().int().positive(), label: z.string().optional() }),
  z.object({ type: z.literal("collect_kin"), count: z.number().int().positive(), label: z.string().optional() }),
  z.object({ type: z.literal("earn_xp"), amount: z.number().int().positive(), label: z.string().optional() }),
  z.object({ type: z.literal("visit_in_season"), count: z.number().int().positive(), label: z.string().optional() }),
  z.object({ type: z.literal("attend_event"), eventId: z.string().optional(), count: z.number().int().positive(), label: z.string().optional() }),
]);
export type QuestRequirement = z.infer<typeof questRequirementSchema>;
export const questRequirementsSchema = z.array(questRequirementSchema).min(1).max(5);

export const questRewardSchema = z.object({
  xp: z.number().int().min(0).max(5000).optional(),
  rewardId: z.string().optional(),
  kinSpeciesId: z.string().optional(),
  badgeSlug: z.string().optional(),
  label: z.string().optional(),
});
export type QuestReward = z.infer<typeof questRewardSchema>;

export type QuestTypeName = "DAILY" | "WEEKLY" | "MONTHLY" | "SPECIAL" | "EVENT" | "BUSINESS" | "CITY";

export function periodKeyFor(type: QuestTypeName, now: Date, tz: string): string {
  switch (type) {
    case "DAILY":
      return localDateKey(now, tz);
    case "WEEKLY":
      return isoWeekKey(now, tz);
    case "MONTHLY":
      return monthKey(now, tz);
    default:
      return "all";
  }
}

/** Something that happened which may advance quests. Only XP-eligible, verified actions are emitted. */
export type QuestEvent =
  | {
      kind: "checkin";
      businessId: string;
      category: string;
      city: string;
      isFirstVisit: boolean;
      isHiddenGem: boolean;
      collectedKin: boolean;
      xp: number;
      eventIds: string[];
      /** The place joins the season that is on right now. */
      inSeason?: boolean;
    }
  | { kind: "xp"; amount: number };

export interface RequirementProgress {
  count: number;
  /** distinct ids seen, for distinct requirements */
  seen?: string[];
}
export type QuestProgressState = Record<string, RequirementProgress>;

export function requirementTarget(r: QuestRequirement): number {
  return r.type === "earn_xp" ? r.amount : r.count;
}

function bumpDistinct(p: RequirementProgress, id: string): RequirementProgress {
  const seen = p.seen ?? [];
  if (seen.includes(id)) return p;
  const next = [...seen, id].slice(-200);
  return { count: next.length, seen: next };
}

function applyOne(r: QuestRequirement, p: RequirementProgress, e: QuestEvent): RequirementProgress {
  const target = requirementTarget(r);
  if (p.count >= target) return p;
  let out = p;
  if (e.kind === "xp") {
    if (r.type === "earn_xp") out = { count: p.count + e.amount };
  } else {
    switch (r.type) {
      case "visit_business":
        if (e.businessId === r.businessId) out = { count: p.count + 1 };
        break;
      case "visit_category":
        if (e.category === r.category) out = r.distinct ? bumpDistinct(p, e.businessId) : { count: p.count + 1 };
        break;
      case "visit_city":
        if (e.city === r.city) out = bumpDistinct(p, e.businessId);
        break;
      case "visit_in_season":
        if (e.inSeason) out = bumpDistinct(p, e.businessId);
        break;
      case "visit_new":
        if (e.isFirstVisit) out = bumpDistinct(p, e.businessId);
        break;
      case "visit_hidden_gem":
        if (e.isHiddenGem) out = bumpDistinct(p, e.businessId);
        break;
      case "complete_checkins":
        out = { count: p.count + 1 };
        break;
      case "collect_kin":
        if (e.collectedKin) out = { count: p.count + 1 };
        break;
      case "earn_xp":
        out = { count: p.count + e.xp };
        break;
      case "attend_event":
        if (e.eventIds.length && (!r.eventId || e.eventIds.includes(r.eventId))) out = { count: p.count + 1 };
        break;
    }
  }
  return { ...out, count: Math.min(out.count, target) };
}

export function applyQuestEvent(requirements: QuestRequirement[], state: QuestProgressState, event: QuestEvent) {
  const next: QuestProgressState = {};
  let changed = false;
  requirements.forEach((r, i) => {
    const key = String(i);
    const before = state[key] ?? { count: 0 };
    const after = applyOne(r, before, event);
    if (after.count !== before.count) changed = true;
    next[key] = after;
  });
  return { state: next, changed, completed: isQuestComplete(requirements, next) };
}

export function isQuestComplete(requirements: QuestRequirement[], state: QuestProgressState): boolean {
  return requirements.every((r, i) => (state[String(i)]?.count ?? 0) >= requirementTarget(r));
}

/** 0..1 overall progress (mean of requirement ratios). */
export function questRatio(requirements: QuestRequirement[], state: QuestProgressState): number {
  if (!requirements.length) return 0;
  const sum = requirements.reduce((s, r, i) => s + Math.min(1, (state[String(i)]?.count ?? 0) / requirementTarget(r)), 0);
  return sum / requirements.length;
}

export function describeRequirement(r: QuestRequirement): string {
  if (r.label) return r.label;
  switch (r.type) {
    case "visit_business": return `Visit ${r.count} time${r.count > 1 ? "s" : ""}`;
    case "visit_category": return `Visit ${r.count} ${r.distinct ? "different " : ""}${r.category} spots`;
    case "visit_city": return `Discover ${r.count} places in ${r.city}`;
    case "visit_in_season": return `Visit ${r.count} different place${r.count > 1 ? "s" : ""}`;
    case "visit_new": return `Discover ${r.count} new place${r.count > 1 ? "s" : ""}`;
    case "visit_hidden_gem": return `Find ${r.count} hidden gem${r.count > 1 ? "s" : ""}`;
    case "complete_checkins": return `Check in ${r.count} time${r.count > 1 ? "s" : ""}`;
    case "collect_kin": return `Collect ${r.count} new Kin`;
    case "earn_xp": return `Earn ${r.amount.toLocaleString()} XP`;
    case "attend_event": return `Attend ${r.count} event${r.count > 1 ? "s" : ""}`;
  }
}

export const questProgressStateSchema = z.record(z.string(), z.object({ count: z.number().int().min(0), seen: z.array(z.string()).optional() }));

/** Read stored progress safely; corrupt data is treated as no progress. */
export function readQuestProgress(json: unknown): QuestProgressState {
  const r = questProgressStateSchema.safeParse(json ?? {});
  return r.success ? r.data : {};
}
