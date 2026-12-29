"use client";
import { cn } from "@/lib/cn";
import { CategoryIcon } from "./icons";

export function Chip({ active, onClick, children, icon, className, color }: { active?: boolean; onClick?: () => void; children: React.ReactNode; icon?: React.ReactNode; className?: string; color?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-chip border-2 px-3.5 text-sm font-semibold transition active:scale-95",
        active ? "border-dark bg-dark text-cream" : "border-transparent bg-white text-ink shadow-soft hover:border-line",
        className,
      )}
      style={active && color ? { background: color, borderColor: color, color: "#fff" } : undefined}
    >
      {icon}
      {children}
    </button>
  );
}

export function CategoryChip({ slug, name, icon, color, active, onClick }: { slug: string; name: string; icon: string; color: string; active?: boolean; onClick?: () => void }) {
  return (
    <Chip active={active} onClick={onClick} color={color} icon={<CategoryIcon name={icon} className="size-4" style={active ? undefined : { color }} />}>
      <span data-slug={slug}>{name}</span>
    </Chip>
  );
}
