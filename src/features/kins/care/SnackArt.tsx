import { memo } from "react";
import type { Snack } from "@/lib/game/care";

const O = "#291D25";
const line = { stroke: O, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/** Local snacks, in the same hand as the Kins (64×64). */
const DRAW: Record<Snack, React.ReactNode> = {
  pandesal: (
    <>
      <path d="M8 40 Q8 18 32 18 Q56 18 56 40 Q56 50 46 50 H18 Q8 50 8 40Z" fill="#E7A55A" {...line} />
      <path d="M12 42 Q12 47 18 47 H46 Q52 47 52 42Z" fill="#F7D9A5" />
      <path d="M22 25 Q32 20 42 25" fill="none" stroke="#FFE3B3" strokeWidth={4} strokeLinecap="round" />
      <g fill="#FFF1D2"><circle cx="20" cy="33" r="1.8" /><circle cx="29" cy="30" r="1.5" /><circle cx="38" cy="32" r="1.8" /><circle cx="46" cy="35" r="1.5" /><circle cx="33" cy="37" r="1.4" /><circle cx="24" cy="39" r="1.3" /></g>
    </>
  ),
  pinya: (
    <>
      <g fill="#4FA96B" {...line} strokeWidth={2.6}><path d="M32 26 Q18 22 16 10 Q28 10 32 24Z" /><path d="M32 26 Q46 22 48 10 Q36 10 32 24Z" /><path d="M32 26 Q24 12 32 3 Q40 12 32 26Z" fill="#66C184" /></g>
      <path d="M32 23 Q51 23 51 41 Q51 60 32 60 Q13 60 13 41 Q13 23 32 23Z" fill="#FFB93C" {...line} />
      <g fill="none" stroke="#D9821F" strokeWidth={2.2} strokeLinecap="round"><path d="M18 34 L38 57 M27 26 L47 50 M46 34 L26 57 M37 26 L17 50" /></g>
      <g fill="#FFF1C9"><circle cx="32" cy="41" r="1.8" /><circle cx="24" cy="42" r="1.4" /><circle cx="40" cy="42" r="1.4" /><circle cx="32" cy="50" r="1.4" /><circle cx="32" cy="32" r="1.4" /></g>
    </>
  ),
  angko: (
    <>
      <ellipse cx="21" cy="26" rx="14" ry="11" fill="#F3E3CC" {...line} />
      <ellipse cx="44" cy="27" rx="14" ry="11" fill="#FFF6E6" {...line} />
      <path d="M14 45 Q14 33 32 33 Q50 33 50 45 Q50 56 32 56 Q14 56 14 45Z" fill="#FFFAEF" {...line} />
      <path d="M36 36 Q40 42 35 46 Q41 49 38 55 Q50 54 50 45 Q50 37 36 36Z" fill="#8A5A36" {...line} strokeWidth={2.4} />
      <circle cx="43" cy="44" r="2" fill="#F1D29A" /><circle cx="44" cy="50" r="1.6" fill="#F1D29A" />
      <g fill="#fff"><circle cx="22" cy="42" r="1.6" /><circle cx="28" cy="48" r="1.4" /><circle cx="17" cy="23" r="1.4" /></g>
    </>
  ),
  pili: (
    <>
      <path d="M12 50 Q2 32 22 12 Q34 30 26 48 Q20 56 12 50Z" fill="#8B5A3A" {...line} />
      <path d="M21 17 Q14 34 15 49 M24 20 Q24 36 20 50" fill="none" stroke="#5E3A25" strokeWidth={2.2} strokeLinecap="round" />
      <path d="M30 54 Q26 34 46 18 Q62 34 52 52 Q42 62 30 54Z" fill="#6D452C" {...line} />
      <path d="M36 50 Q33 36 46 26 Q55 36 49 48 Q43 55 36 50Z" fill="#FBE8C0" {...line} strokeWidth={2.4} />
      <path d="M45 31 Q40 40 41 49" fill="none" stroke="#DDBB82" strokeWidth={2.2} strokeLinecap="round" />
    </>
  ),
  buko: (
    <>
      <path d="M41 26 L49 4 L57 7" fill="none" stroke={O} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" /><path d="M41 26 L49 4 L57 7" fill="none" stroke="#FF7A5C" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 34 Q8 60 32 60 Q56 60 56 34 Q54 20 32 20 Q10 20 8 34Z" fill="#7CC27A" {...line} />
      <path d="M13 42 Q16 55 28 57" fill="none" stroke="#A9DE9F" strokeWidth={3.4} strokeLinecap="round" />
      <ellipse cx="32" cy="29" rx="17" ry="8.5" fill="#FFFDF6" {...line} strokeWidth={2.6} />
      <ellipse cx="32" cy="30.5" rx="11" ry="4.8" fill="#D8F0EC" />
    </>
  ),
};

export const SnackArt = memo(function SnackArt({ snack, size = 48, className, title }: { snack: Snack; size?: number; className?: string; title?: string }) {
  return <svg viewBox="0 0 64 64" width={size} height={size} className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>{DRAW[snack]}</svg>;
});
