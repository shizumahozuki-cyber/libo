import { cn } from "@/lib/cn";

interface Kite { left: string; top: string; size: number; a: string; b: string; wait: number }
const FLOCKS: Record<"sky" | "corner" | "edge", Kite[]> = {
  /** A whole sky, clear of the middle and of the back button. */
  sky: [
    { left: "24%", top: "14%", size: 28, a: "#FF7A5C", b: "#FFC857", wait: 0 },
    { left: "80%", top: "20%", size: 34, a: "#8B6CFF", b: "#FF9F6E", wait: -6 },
    { left: "7%", top: "52%", size: 24, a: "#FFC857", b: "#43B7A5", wait: -3 },
    { left: "88%", top: "62%", size: 20, a: "#FF7A5C", b: "#FFF4E2", wait: -1.5 },
  ],
  /** Beside text: only the top right corner. */
  corner: [
    { left: "58%", top: "8%", size: 22, a: "#FF7A5C", b: "#FFC857", wait: 0 },
    { left: "88%", top: "6%", size: 17, a: "#FFC857", b: "#43B7A5", wait: -4 },
  ],
  /** Beside a long title. */
  edge: [{ left: "87%", top: "7%", size: 20, a: "#FF7A5C", b: "#FFC857", wait: -2 }],
};

/** Kites in the amihan. Decoration only, and still for anyone who prefers less motion. */
export function Kites({ className, flock = "sky" }: { className?: string; flock?: keyof typeof FLOCKS }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)} aria-hidden>
      {FLOCKS[flock].map((k) => (
        <svg key={k.left} viewBox="0 0 40 84" width={k.size} className="animate-kite absolute" style={{ left: k.left, top: k.top, animationDelay: `${k.wait}s` }}>
          <path d="M20 2 L38 24 L20 52 L2 24Z" fill={k.a} stroke="#291D25" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M20 2 L38 24 H2Z" fill={k.b} stroke="#291D25" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M20 52 q-9 8 0 15 t-3 15" fill="none" stroke="#291D25" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      ))}
    </div>
  );
}
