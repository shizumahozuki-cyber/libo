"use client";
import { useId } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { useT } from "@/i18n";
import { cn } from "@/lib/cn";

/** One answer out of a few, with room for a picture and a second line. */
export function Choice({ on, onClick, art, title, about, extra }: { on: boolean; onClick: () => void; art?: React.ReactNode; title: string; about?: string; extra?: React.ReactNode }) {
  return (
    <div className={cn("flex min-h-18 items-center gap-3 rounded-2xl border-2 bg-white py-2.5 pl-3 pr-3.5", on ? "border-orange" : "border-transparent shadow-soft")}>
      <button type="button" aria-pressed={on} onClick={onClick} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 text-left">
        <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full border-2", on ? "border-orange bg-orange text-dark" : "border-ink/25")}>{on && <Check className="size-4" strokeWidth={3.4} aria-hidden />}</span>
        {art}
        <span className="min-w-0 flex-1"><span className="block font-semibold leading-snug">{title}</span>{about && <span className="t-caption block">{about}</span>}</span>
      </button>
      {extra}
    </div>
  );
}

export function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (n: number) => void; label: string }) {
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

export function Money({ label, value, onChange, example }: { label: string; value: string; onChange: (v: string) => void; example: string }) {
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

/** A row of short answers; one can be on. */
export function Pills<V extends string | number | null>({ options, value, onChange, label }: { options: { value: V; label: string }[]; value: V; onChange: (v: V) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-2">
      {options.map((o) => (
        <button type="button" key={String(o.value)} aria-pressed={value === o.value} onClick={() => onChange(o.value)} className={cn("min-h-12 rounded-2xl px-1 text-[15px] font-semibold leading-tight", value === o.value ? "bg-dark text-cream" : "bg-white shadow-soft")}>{o.label}</button>
      ))}
    </div>
  );
}
