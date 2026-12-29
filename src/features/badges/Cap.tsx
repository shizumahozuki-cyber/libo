import { BadgeIcon } from "@/components/ui/icons";

const TIER = ["#FF7A24", "#43B7A5", "#8B6CFF", "#FFC857"];
const TEETH = 20;
/** The crimped edge of a bottle cap. */
const EDGE = Array.from({ length: TEETH * 2 }, (_, i) => {
  const a = (i / (TEETH * 2)) * Math.PI * 2;
  const r = i % 2 ? 43.5 : 48;
  return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
}).join(" L");

/** Badges are tansan: bottle caps, the first thing most of us ever collected. */
export function Cap({ icon, tier, earned, size = 76 }: { icon: string; tier: number; earned: boolean; size?: number }) {
  const color = TIER[(tier - 1) % TIER.length]!;
  return (
    <span className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
        {earned && <path d={`M${EDGE}Z`} transform="translate(0 4)" fill="#291D25" opacity=".16" />}
        <path d={`M${EDGE}Z`} fill={earned ? color : "#F0E4D2"} stroke={earned ? "#291D25" : "#D8C8B2"} strokeWidth="3.4" strokeLinejoin="round" />
        <circle cx="50" cy="50" r="33" fill={earned ? "#FFF7E8" : "#F7EEDF"} stroke={earned ? "#291D25" : "#D8C8B2"} strokeWidth="2.6" />
        {earned && <path d="M26 38 A28 28 0 0 1 44 23" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />}
      </svg>
      <BadgeIcon name={icon} className={earned ? "relative text-dark" : "relative text-[#B5A48E]"} style={{ width: size * 0.36, height: size * 0.36 }} strokeWidth={2.3} />
    </span>
  );
}
