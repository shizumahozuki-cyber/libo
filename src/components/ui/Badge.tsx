"use client";
import { cn } from "@/lib/cn";
import { rarity as rarityTokens } from "@/theme/tokens";
import type { RarityDTO } from "@/types/dto";
import { useT } from "@/i18n";

export function Pill({ className, tone = "cream", children, icon }: { className?: string; tone?: "cream" | "orange" | "teal" | "purple" | "yellow" | "dark" | "white"; children: React.ReactNode; icon?: React.ReactNode }) {
  const tones = {
    cream: "bg-cream-deep text-ink",
    orange: "bg-orange-soft text-orange-ink",
    teal: "bg-teal-soft text-teal-ink",
    purple: "bg-purple-soft text-purple-ink",
    yellow: "bg-yellow-soft text-[#8a5d00]",
    dark: "bg-dark text-cream",
    white: "bg-white/90 text-ink backdrop-blur",
  };
  return <span className={cn("t-badge inline-flex items-center gap-1 rounded-chip px-2.5 py-1", tones[tone], className)}>{icon}{children}</span>;
}

export function RarityBadge({ rarity, className }: { rarity: RarityDTO; className?: string }) {
  const t = useT();
  const look = rarityTokens[rarity];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-chip px-2.5 py-1 text-[13px] font-semibold leading-none", className)} style={{ background: look.soft, color: `color-mix(in srgb, ${look.color} 42%, #291d25)` }}>
      <span className="size-2 rounded-full" style={{ background: look.color }} aria-hidden />
      {t(look.label)}
    </span>
  );
}
