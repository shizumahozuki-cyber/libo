"use client";
import { useT } from "@/i18n";
import { formatPeso } from "@/lib/format";
import { rewardMath } from "@/lib/report";
import { visitsToKinLevel } from "@/lib/game/kin";
import type { ManageDTO } from "./types";

type Reward = ManageDTO["rewards"][number];

/** How a customer earns it, counted in visits: the only unit an owner thinks in. */
export const visitsFor = (r: { requirement: Reward["requirement"] }) => (r.requirement.type === "visits" ? (r.requirement.count ?? 1) : visitsToKinLevel(r.requirement.level ?? 10));

/** "6 of 100 given": the owner always sees how much is left to give, so it can never run away. */
export function RewardMeter({ reward: r, children }: { reward: Reward; children?: React.ReactNode }) {
  const t = useT();
  const n = visitsFor(r);
  const limit = r.inventory;
  const share = limit ? Math.min(1, r.redeemedCount / limit) : 0;
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold leading-snug">{r.title}</p>
          <p className="t-caption">{t(n === 1 ? "after {n} visit" : "after {n} visits", { n })}</p>
        </div>
        <p className="shrink-0 text-right text-sm font-semibold tabular-nums">{limit ? t("{n} of {max} given", { n: r.redeemedCount, max: limit }) : t("{n} given", { n: r.redeemedCount })}</p>
      </div>
      {limit && <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-orange-soft" aria-hidden><div className="h-full min-w-2.5 rounded-full bg-orange" style={{ width: `${share * 100}%` }} /></div>}
      {children}
    </div>
  );
}

/** The honest answer to "am I giving away too much?" */
export function CostLine({ visits, spendCents, costCents }: { visits: number; spendCents: number; costCents: number }) {
  const t = useT();
  const { earnedCents, share } = rewardMath({ visits, spendCents, costCents });
  if (!earnedCents) return null;
  const pct = share * 100;
  return (
    <div className="rounded-2xl bg-teal-soft p-4">
      <p className="font-display text-lg font-semibold leading-snug text-teal-ink">{t("You give {cost} after {earned} in sales", { cost: formatPeso(costCents), earned: formatPeso(earnedCents) })}</p>
      <p className="mt-1 text-sm">{t("That's {pct}% back, and only to people who really came {n} times.", { pct: pct < 1 ? pct.toFixed(1) : Math.round(pct * 10) / 10, n: visits })}</p>
    </div>
  );
}
