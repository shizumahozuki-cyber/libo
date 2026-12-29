"use client";
import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/cn";

export function Tabs<T extends string>({ tabs, value, onChange, className, scroll }: { tabs: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; className?: string; scroll?: boolean }) {
  const id = useId();
  return (
    <div role="tablist" className={cn("flex gap-1 rounded-2xl bg-ink/5 p-1", scroll && "scrollbar-none overflow-x-auto", className)}>
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={cn("relative flex h-10 min-w-fit flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors", active ? "text-ink" : "text-ink-soft hover:text-ink")}
          >
            {active && <motion.span layoutId={`tab-${id}`} className="absolute inset-0 rounded-xl bg-white shadow-soft" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span className="relative">{t.label}</span>
            {t.count !== undefined && <span className="relative rounded-full bg-ink/8 px-1.5 text-[11px]">{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
