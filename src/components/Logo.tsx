import { cn } from "@/lib/cn";

export function Logo({ className, size = 40 }: { className?: string; size?: number }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden>
        <rect width="512" height="512" rx="120" fill="#FF7A24" />
        <path d="M256 92c-74 0-134 58-134 130 0 96 134 214 134 214s134-118 134-214c0-72-60-130-134-130z" fill="#FFF7E8" stroke="#291D25" strokeWidth="22" strokeLinejoin="round" />
        <circle cx="214" cy="214" r="20" fill="#291D25" /><circle cx="298" cy="214" r="20" fill="#291D25" />
        <path d="M226 262q30 24 60 0" fill="none" stroke="#291D25" strokeWidth="16" strokeLinecap="round" />
      </svg>
      <span className="font-display font-bold tracking-tight text-ink" style={{ fontSize: size * 0.7 }}>LIBO</span>
    </span>
  );
}
