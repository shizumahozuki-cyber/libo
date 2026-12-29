"use client";
import { useId } from "react";
import { KinArt } from "@/features/kins/art/KinArt";
import { visitsToKinLevel } from "@/lib/game/kin";
import { msg, useT, type T } from "@/i18n";
import { cn } from "@/lib/cn";
import { Choice, Money, Pills, Stepper } from "./inputs";
import { CostLine } from "./RewardMeter";

export interface RewardDraft {
  title: string;
  /** Visits, or "kin" = when the place's Kin is fully grown. */
  after: number | "kin";
  limit: number | null;
  /** Pesos, as typed. */
  cost: string;
  spend: string;
}

const IDEAS: Record<string, string[]> = {
  coffee: [msg("Free coffee"), msg("Free pastry"), msg("Free size upgrade"), msg("10% off")],
  food: [msg("Free dessert"), msg("Free drink"), msg("Free extra rice"), msg("10% off")],
  nightlife: [msg("Free snack"), msg("Free mocktail"), msg("10% off")],
  fitness: [msg("Free session"), msg("Bring a friend for free"), msg("10% off")],
};
const OTHER = [msg("Small free gift"), msg("10% off"), msg("₱50 off")];
export const rewardIdeas = (category: string) => IDEAS[category] ?? OTHER;
export const emptyReward = (t: T, category: string, hasKin: boolean): RewardDraft => ({ title: t(rewardIdeas(category)[0]!), after: hasKin ? "kin" : 5, limit: 50, cost: "", spend: "" });

const peso = (s: string) => Math.round(Number(s.replace(/[^\d.]/g, "")) * 100) || 0;
export const costOf = (d: RewardDraft) => (d.cost.trim() ? peso(d.cost) : null);
export const spendOf = (d: RewardDraft) => (peso(d.spend) >= 100 ? peso(d.spend) : null);
export const visitsOf = (d: Pick<RewardDraft, "after">, maxLevel = 10) => (d.after === "kin" ? visitsToKinLevel(maxLevel) : d.after);

/** What, when, how many, and what it really costs. Used by the setup and by the Rewards page. */
export function RewardForm({ value: d, onChange, category, kin }: { value: RewardDraft; onChange: (d: RewardDraft) => void; category: string; kin: { name: string; artworkKey: string; maxLevel?: number } | null }) {
  const t = useT();
  const id = useId();
  const set = (p: Partial<RewardDraft>) => onChange({ ...d, ...p });
  const visits = visitsOf(d, kin?.maxLevel);
  const own = d.after !== "kin";
  return (
    <div className="space-y-7">
      <div>
        <label htmlFor={`${id}-t`} className="mb-2 block font-display text-lg font-semibold">{t("What do they get?")}</label>
        <div className="mb-3 flex flex-wrap gap-2">
          {rewardIdeas(category).map((x) => {
            const label = t(x);
            const on = d.title === label;
            return <button type="button" key={x} aria-pressed={on} onClick={() => set({ title: label })} className={cn("min-h-11 rounded-chip px-4 text-[15px] font-semibold", on ? "bg-dark text-cream" : "bg-white shadow-soft")}>{label}</button>;
          })}
        </div>
        <input id={`${id}-t`} value={d.title} maxLength={60} onChange={(e) => set({ title: e.target.value })} placeholder={t("Or write your own")} className="h-13 w-full rounded-2xl border-2 border-line bg-white px-4 text-base outline-none focus:border-orange" />
      </div>

      <fieldset>
        <legend className="mb-2 font-display text-lg font-semibold">{t("When do they get it?")}</legend>
        <div className="space-y-2.5">
          {kin && (
            <Choice
              on={!own}
              onClick={() => set({ after: "kin" })}
              art={<KinArt artworkKey={kin.artworkKey} size={56} className="-my-2 shrink-0" />}
              title={t("When {kin} is fully grown", { kin: kin.name })}
              about={t("About {n} visits. Then it starts again, so they keep coming back.", { n: visitsToKinLevel(kin.maxLevel ?? 10) })}
            />
          )}
          <Choice
            on={own}
            onClick={() => own || set({ after: 5 })}
            title={t("After a number of visits")}
            about={t("Good for a quick first reward.")}
            extra={own && <Stepper value={d.after as number} min={1} max={30} onChange={(n) => set({ after: n })} label={t("Visits")} />}
          />
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-1 font-display text-lg font-semibold">{t("How many can you give in total?")}</legend>
        <p className="t-caption mb-2.5">{t("LIBO stops by itself when they're gone. You can also pause it any time.")}</p>
        <Pills label={t("How many can you give in total?")} value={d.limit} onChange={(limit) => set({ limit })} options={[20, 50, 100, null].map((n) => ({ value: n, label: n === null ? t("No limit") : String(n) }))} />
      </fieldset>

      <fieldset>
        <legend className="mb-1 font-display text-lg font-semibold">{t("Can you afford it?")}</legend>
        <p className="t-caption mb-2.5">{t("Only you see this. Skip it if you like.")}</p>
        <div className="grid grid-cols-2 gap-3">
          <Money label={t("It costs you")} value={d.cost} onChange={(cost) => set({ cost })} example="55" />
          <Money label={t("A customer spends")} value={d.spend} onChange={(spend) => set({ spend })} example="150" />
        </div>
        {costOf(d) !== null && spendOf(d) !== null && <div className="mt-3"><CostLine visits={visits} costCents={costOf(d)!} spendCents={spendOf(d)!} /></div>}
      </fieldset>
    </div>
  );
}
