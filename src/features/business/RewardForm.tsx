"use client";
import { useId } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { KinArt } from "@/features/kins/art/KinArt";
import { visitsToKinLevel } from "@/lib/game/kin";
import { useT, type T } from "@/i18n";
import { cn } from "@/lib/cn";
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
  coffee: ["Free coffee", "Free pastry", "Free size upgrade", "10% off"],
  food: ["Free dessert", "Free drink", "Free extra rice", "10% off"],
  nightlife: ["Free snack", "Free mocktail", "10% off"],
  fitness: ["Free session", "Bring a friend for free", "10% off"],
};
const OTHER = ["Small free gift", "10% off", "₱50 off"];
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
        <div className="grid grid-cols-4 gap-2">
          {[20, 50, 100, null].map((n) => (
            <button type="button" key={String(n)} aria-pressed={d.limit === n} onClick={() => set({ limit: n })} className={cn("min-h-12 rounded-2xl text-[15px] font-semibold", d.limit === n ? "bg-dark text-cream" : "bg-white shadow-soft")}>{n ?? t("No limit")}</button>
          ))}
        </div>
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

function Choice({ on, onClick, art, title, about, extra }: { on: boolean; onClick: () => void; art?: React.ReactNode; title: string; about: string; extra?: React.ReactNode }) {
  return (
    <div className={cn("flex min-h-18 items-center gap-3 rounded-2xl border-2 bg-white py-2.5 pl-3 pr-3.5", on ? "border-orange" : "border-transparent shadow-soft")}>
      <button type="button" aria-pressed={on} onClick={onClick} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 text-left">
        <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full border-2", on ? "border-orange bg-orange text-dark" : "border-ink/25")}>{on && <Check className="size-4" strokeWidth={3.4} aria-hidden />}</span>
        {art}
        <span className="min-w-0 flex-1"><span className="block font-semibold leading-snug">{title}</span><span className="t-caption block">{about}</span></span>
      </button>
      {extra}
    </div>
  );
}

function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (n: number) => void; label: string }) {
  const t = useT();
  const b = "flex size-11 items-center justify-center rounded-full bg-cream disabled:opacity-35";
  return (
    <span role="group" aria-label={label} className="flex shrink-0 items-center gap-1.5">
      <button type="button" className={b} aria-label={t("Fewer")} disabled={value <= min} onClick={() => onChange(value - 1)}><Minus className="size-5" aria-hidden /></button>
      <output className="w-8 text-center font-display text-2xl font-semibold tabular-nums">{value}</output>
      <button type="button" className={b} aria-label={t("More")} disabled={value >= max} onClick={() => onChange(value + 1)}><Plus className="size-5" aria-hidden /></button>
    </span>
  );
}

function Money({ label, value, onChange, example }: { label: string; value: string; onChange: (v: string) => void; example: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <span className="relative block">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-xl font-semibold text-ink-soft" aria-hidden>₱</span>
        <input id={id} value={value} inputMode="decimal" placeholder={example} onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, "").slice(0, 8))} className="h-14 w-full rounded-2xl border-2 border-line bg-white pl-9 pr-3 font-display text-2xl font-semibold tabular-nums outline-none placeholder:text-ink-faint/50 focus:border-orange" />
      </span>
    </div>
  );
}
