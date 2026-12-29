import { cn } from "@/lib/cn";

const PALETTE = ["#FF7A24", "#43B7A5", "#8B6CFF", "#FF6B4A", "#FFC857", "#D9468F"];

export function Avatar({ name, src, size = 44, className, ring }: { name: string; src?: string | null; size?: number; className?: string; ring?: boolean }) {
  const initials = name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  const bg = PALETTE[(name.charCodeAt(0) + name.length) % PALETTE.length];
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-display font-semibold text-white", ring && "ring-4 ring-white shadow-soft", className)}
      style={{ width: size, height: size, background: bg, fontSize: size * 0.38 }}
      aria-label={name}
      role="img"
    >
      {src ? <img src={src} alt="" className="size-full object-cover" /> : initials}
    </span>
  );
}
