"use client";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";

export function ProgressBar({ value, className, tone = "orange", label, height = 10, animateFrom }: { value: number; className?: string; tone?: "orange" | "teal" | "purple" | "yellow"; label?: string; height?: number; animateFrom?: number }) {
  const reduce = useReducedMotion();
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  const tones = { orange: "from-orange to-coral", teal: "from-teal to-[#5fd0bd]", purple: "from-purple to-[#b49cff]", yellow: "from-yellow to-orange" };
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={cn("relative w-full overflow-hidden rounded-chip bg-ink/8", className)}
      style={{ height }}
    >
      <motion.div
        className={cn("absolute inset-y-0 left-0 rounded-chip bg-gradient-to-r", tones[tone])}
        initial={reduce ? false : { width: `${Math.round((animateFrom ?? 0) * 100)}%` }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: reduce ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="absolute inset-x-1 top-[2px] h-[30%] rounded-chip bg-white/35" />
      </motion.div>
    </div>
  );
}

export function XPBar({ level, ratio, xpToNext, title, compact }: { level: number; ratio: number; xpToNext: number; title?: string; compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex size-11 shrink-0 items-center justify-center rounded-2xl bg-dark font-display text-lg font-semibold text-yellow shadow-press-dark" aria-label={`Level ${level}`}>
        {level}
      </div>
      <div className="min-w-0 flex-1">
        {!compact && (
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <span className="t-badge text-ink-soft">{title ?? "Explorer"}</span>
            <span className="text-xs font-semibold text-ink-soft">{xpToNext > 0 ? `${xpToNext.toLocaleString()} XP to Lv ${level + 1}` : "Max level"}</span>
          </div>
        )}
        <ProgressBar value={ratio} label="Explorer level progress" />
      </div>
    </div>
  );
}
