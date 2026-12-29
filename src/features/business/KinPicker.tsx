"use client";
import { motion } from "motion/react";
import { KinArt } from "@/features/kins/art/KinArt";
import { visitsToKinLevel } from "@/lib/game/kin";
import type { KinTemplate } from "@/lib/kin-templates";
import { useT } from "@/i18n";
import { cn } from "@/lib/cn";

/** The three forms side by side, from the day it's found to fully grown. */
export function KinForms({ art, stages }: { art: string; stages?: { name: string; minLevel: number }[] }) {
  const t = useT();
  return (
    <ol className="flex items-end justify-center">
      {[1, 2, 3].map((n) => {
        const s = stages?.[n - 1];
        const visits = s ? visitsToKinLevel(s.minLevel) : 0;
        return (
          <li key={`${art}-${n}`} className={cn("text-center", n === 3 ? "-ml-3 w-44" : n === 2 ? "-ml-2 w-32" : "w-24")}>
            <motion.div initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 320, damping: 20, delay: (n - 1) * 0.05 }}><KinArt artworkKey={`${art}-${n}`} size={176} className="h-auto w-full" /></motion.div>
            {s && <p className="mt-1 text-sm font-semibold leading-tight">{s.name}</p>}
            {s && <p className="text-xs text-ink-soft">{n === 1 ? t("first visit") : t("about {n} visits", { n: visits })}</p>}
          </li>
        );
      })}
    </ol>
  );
}

export function KinPicker({ templates, value, onChange }: { templates: KinTemplate[]; value: KinTemplate; onChange: (t: KinTemplate) => void }) {
  const t = useT();
  return (
    <div className="grid grid-cols-5 gap-2">
      {templates.map((x) => (
        <button type="button" key={x.key} aria-pressed={x.key === value.key} aria-label={t(x.label)} onClick={() => onChange(x)} className={cn("aspect-square rounded-2xl bg-white p-1 ring-inset", x.key === value.key ? "ring-[3px] ring-orange" : "shadow-soft")}><KinArt artworkKey={`${x.art}-2`} size={64} className="h-auto w-full" /></button>
      ))}
    </div>
  );
}
