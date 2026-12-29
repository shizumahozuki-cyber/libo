import "server-only";
import type { Quest } from "@prisma/client";
import {
  applyQuestEvent,
  describeRequirement,
  levelForXp,
  periodKeyFor,
  questRatio,
  questRequirementsSchema,
  questRewardSchema,
  requirementTarget,
  type GameConfig,
  type QuestEvent,
  readQuestProgress,
  type QuestTypeName,
} from "@/lib/game";
import { db, type Tx } from "../db";
import { toJson } from "../json";
import { AppError, Errors } from "../errors";
import { getGameConfig } from "./config.service";
import { notify } from "./notification.service";
import { grantRewardInTx, evaluateRewardUnlocksInTx, type UnlockedReward } from "./reward.service";
import { awardBadgeBySlugInTx } from "./badge.service";

function activeQuestWhere(now: Date) {
  return {
    isActive: true,
    AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gte: now } }] }],
  };
}

export interface QuestCompletion {
  questId: string;
  title: string;
}

/** Advance every active quest with a verified event. Runs inside the check-in transaction. */
export async function applyQuestEventInTx(tx: Tx, userId: string, event: QuestEvent, now: Date, cfg: GameConfig) {
  const quests = await tx.quest.findMany({ where: activeQuestWhere(now) });
  const completed: QuestCompletion[] = [];
  const progressed: { questId: string; title: string; ratio: number }[] = [];

  for (const q of quests) {
    const reqs = questRequirementsSchema.safeParse(q.requirements);
    if (!reqs.success) continue;
    const periodKey = periodKeyFor(q.type as QuestTypeName, now, cfg.streak.timezone);
    const existing = await tx.questProgress.findUnique({ where: { userId_questId_periodKey: { userId, questId: q.id, periodKey } } });
    if (existing && existing.status !== "IN_PROGRESS") continue;
    const before = readQuestProgress(existing?.progress);
    const r = applyQuestEvent(reqs.data, before, event);
    if (!r.changed) continue;
    await tx.questProgress.upsert({
      where: { userId_questId_periodKey: { userId, questId: q.id, periodKey } },
      create: { userId, questId: q.id, periodKey, progress: toJson(r.state), status: r.completed ? "COMPLETED" : "IN_PROGRESS", completedAt: r.completed ? now : null },
      update: { progress: toJson(r.state), status: r.completed ? "COMPLETED" : "IN_PROGRESS", completedAt: r.completed ? now : null },
    });
    if (r.completed) completed.push({ questId: q.id, title: q.title });
    else progressed.push({ questId: q.id, title: q.title, ratio: questRatio(reqs.data, r.state) });
  }

  if (completed.length)
    await notify(
      completed.map((c) => ({ userId, type: "QUEST_COMPLETED" as const, title: "Quest complete!", body: `${c.title}: your prize is waiting.`, href: "/quests" })),
      tx,
    );
  return { completed, progressed };
}

export interface QuestView {
  id: string;
  slug: string;
  title: string;
  description: string;
  type: Quest["type"];
  business: { id: string; name: string; slug: string } | null;
  endsAt: string | null;
  periodKey: string;
  status: "IN_PROGRESS" | "COMPLETED" | "CLAIMED";
  ratio: number;
  requirements: { label: string; current: number; target: number }[];
  reward: { xp: number; label: string | null; rewardTitle: string | null; kinName: string | null; kinArt: string | null };
  season: string | null;
}

export async function listQuestsForUser(userId: string, now = new Date()): Promise<QuestView[]> {
  const cfg = await getGameConfig();
  const quests = await db.quest.findMany({
    where: activeQuestWhere(now),
    include: { business: { select: { id: true, name: true, slug: true } }, season: { select: { slug: true } } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  const progress = await db.questProgress.findMany({ where: { userId, questId: { in: quests.map((q) => q.id) } } });
  const rewardIds = quests.map((q) => questRewardSchema.safeParse(q.reward)).flatMap((r) => (r.success && r.data.rewardId ? [r.data.rewardId] : []));
  const speciesIds = quests.map((q) => questRewardSchema.safeParse(q.reward)).flatMap((r) => (r.success && r.data.kinSpeciesId ? [r.data.kinSpeciesId] : []));
  const [rewards, species] = await Promise.all([
    db.reward.findMany({ where: { id: { in: rewardIds } }, select: { id: true, title: true } }),
    db.kinSpecies.findMany({ where: { id: { in: speciesIds } }, select: { id: true, name: true, evolutions: { orderBy: { stage: "asc" }, take: 1, select: { artworkKey: true } } } }),
  ]);

  return quests.flatMap((q) => {
    const reqs = questRequirementsSchema.safeParse(q.requirements);
    const reward = questRewardSchema.safeParse(q.reward);
    if (!reqs.success || !reward.success) return [];
    const periodKey = periodKeyFor(q.type as QuestTypeName, now, cfg.streak.timezone);
    const p = progress.find((x) => x.questId === q.id && x.periodKey === periodKey);
    const state = readQuestProgress(p?.progress);
    return [
      {
        id: q.id,
        slug: q.slug,
        title: q.title,
        description: q.description,
        type: q.type,
        business: q.business,
        endsAt: q.endsAt?.toISOString() ?? null,
        periodKey,
        status: p?.status ?? "IN_PROGRESS",
        ratio: p?.status === "CLAIMED" || p?.status === "COMPLETED" ? 1 : questRatio(reqs.data, state),
        requirements: reqs.data.map((r, i) => ({ label: describeRequirement(r), current: state[String(i)]?.count ?? 0, target: requirementTarget(r) })),
        reward: {
          xp: reward.data.xp ?? 0,
          label: reward.data.label ?? null,
          rewardTitle: rewards.find((x) => x.id === reward.data.rewardId)?.title ?? null,
          kinName: species.find((x) => x.id === reward.data.kinSpeciesId)?.name ?? null,
          kinArt: species.find((x) => x.id === reward.data.kinSpeciesId)?.evolutions[0]?.artworkKey ?? null,
        },
        season: q.season?.slug ?? null,
      },
    ];
  });
}

export interface ClaimResult {
  questId: string;
  xp: number;
  totalXp: number;
  levelBefore: number;
  levelAfter: number;
  rewardsUnlocked: UnlockedReward[];
  kinGranted: string | null;
}

/** Claim a completed quest. Idempotent: a second claim fails with ALREADY_CLAIMED. */
export async function claimQuest(userId: string, questId: string, now = new Date()): Promise<ClaimResult> {
  const cfg = await getGameConfig();
  const quest = await db.quest.findUnique({ where: { id: questId } });
  if (!quest) throw Errors.notFound("That quest");
  const reward = questRewardSchema.parse(quest.reward);
  const periodKey = periodKeyFor(quest.type as QuestTypeName, now, cfg.streak.timezone);

  return db.$transaction(async (tx) => {
    const flipped = await tx.questProgress.updateMany({
      where: { userId, questId, periodKey, status: "COMPLETED" },
      data: { status: "CLAIMED", claimedAt: now },
    });
    if (flipped.count !== 1) {
      const p = await tx.questProgress.findUnique({ where: { userId_questId_periodKey: { userId, questId, periodKey } } });
      if (p?.status === "CLAIMED") throw new AppError("ALREADY_CLAIMED", "You already took this quest's prize.", 409);
      throw new AppError("NOT_COMPLETE", "Finish the quest first. You're getting close!", 409);
    }

    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const xp = Math.round((reward.xp ?? 0) * cfg.xp.globalMultiplier);
    let totalXp = user.totalXp;
    const levelBefore = user.level;
    if (xp > 0) {
      await tx.xPTransaction.create({ data: { userId, amount: xp, source: "QUEST", reason: `Quest · ${quest.title}`, questId } });
      totalXp += xp;
    }
    const levelAfter = levelForXp(totalXp, cfg.levels);
    await tx.user.update({ where: { id: userId }, data: { totalXp, level: levelAfter } });

    const rewardsUnlocked: UnlockedReward[] = [];
    if (reward.rewardId) {
      const r = await grantRewardInTx(tx, userId, reward.rewardId, 0, now, `quest:${questId}`);
      if (r) rewardsUnlocked.push(r);
    }
    rewardsUnlocked.push(...(await evaluateRewardUnlocksInTx(tx, userId, now, {})));

    let kinGranted: string | null = null;
    if (reward.kinSpeciesId) {
      const species = await tx.kinSpecies.findUnique({ where: { id: reward.kinSpeciesId } });
      if (species) {
        const existing = await tx.userKin.findUnique({ where: { userId_speciesId: { userId, speciesId: species.id } } });
        if (!existing) {
          await tx.userKin.create({ data: { userId, speciesId: species.id } });
          kinGranted = species.name;
          await notify([{ userId, type: "KIN_COLLECTED", title: `${species.name} joined you!`, body: `It came with your quest: ${quest.title}.`, href: "/kins" }], tx);
        }
      }
    }
    if (reward.badgeSlug) await awardBadgeBySlugInTx(tx, userId, reward.badgeSlug);
    if (levelAfter > levelBefore)
      await notify([{ userId, type: "LEVEL_UP", title: `Level ${levelAfter}!`, body: "You leveled up as an explorer.", href: "/profile" }], tx);

    return { questId, xp, totalXp, levelBefore, levelAfter, rewardsUnlocked, kinGranted };
  });
}
