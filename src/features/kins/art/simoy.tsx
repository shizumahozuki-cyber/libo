import { Blush, Eyes, Glow, OUTLINE, Scaled, Smile, Sparkle, stroke } from "./parts";

const SKY = "#7CC9E6";
const DEEP = "#4FA9CE";
const PAPER = "#FFF4E2";
const CORAL = "#FF7A5C";
const SUN = "#FFC857";
const BODY = "M100 24 Q107 24 112 30 L156 78 Q162 85 157 93 L108 157 Q100 167 92 157 L43 93 Q38 85 44 78 L88 30 Q93 24 100 24Z";

const Ribbon = ({ d, color, w = 7 }: { d: string; color: string; w?: number }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={OUTLINE} strokeWidth={w + 6} />
    <path d={d} stroke={color} strokeWidth={w} />
  </g>
);
const Bow = ({ x, y, r = 0, color, s = 1 }: { x: number; y: number; r?: number; color: string; s?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <path d="M0 0 L-13 -8 Q-16 0 -13 8Z M0 0 L13 -8 Q16 0 13 8Z" fill={color} {...stroke} strokeWidth={3.5} />
    <circle r="3.6" fill={PAPER} {...stroke} strokeWidth={3} />
  </g>
);
/** A guryon's wide wing, woven like a banig. */
const Wing = ({ flip }: { flip?: boolean }) => (
  <g transform={flip ? "translate(200 0) scale(-1 1)" : undefined}>
    <path d="M66 58 Q34 26 4 34 Q14 50 10 64 Q22 70 20 84 Q34 86 36 100 Q50 102 62 92Z" fill="url(#simoy-banig)" {...stroke} />
    <path d="M66 58 Q34 26 4 34 M64 72 Q40 56 10 64 M62 84 Q44 78 20 84" fill="none" stroke={OUTLINE} strokeOpacity=".35" strokeWidth={2.5} strokeLinecap="round" />
  </g>
);

/* ───────────────────────── Simoy — the amihan's kite ───────────────────────── */
export function Simoy({ stage }: { stage: number }) {
  return (
    <>
      <defs>
        <clipPath id="simoy-body"><path d={BODY} /></clipPath>
        <pattern id="simoy-banig" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="16" height="16" fill={PAPER} /><rect width="8" height="8" fill={CORAL} /><rect x="8" y="8" width="8" height="8" fill={SKY} /><rect x="2.5" y="10.5" width="3" height="3" fill={SUN} /><rect x="10.5" y="2.5" width="3" height="3" fill={SUN} />
        </pattern>
      </defs>
      {/* It never quite lands. */}
      <ellipse cx="100" cy="193" rx={stage === 1 ? 24 : 32} ry="5" fill={OUTLINE} opacity="0.1" />
      {stage >= 3 && <Glow color={SKY} r={98} cy={90} />}
      {stage >= 2 && (
        <g fill="none" stroke={DEEP} strokeOpacity=".55" strokeWidth={4.5} strokeLinecap="round">
          <path d="M10 146 q12 -9 24 -1 t24 -1" />
          <path d="M150 170 q10 -8 20 -1 t18 -1" />
        </g>
      )}
      <g transform={stage >= 3 ? "translate(5 9.5) scale(.95)" : undefined}><Scaled stage={stage}>
        {/* tails first, so they hang from behind */}
        {stage === 1 ? (
          <>
            <path d="M100 158 q-12 9 -2 18 q8 7 -4 14" fill="none" {...stroke} strokeWidth={4} />
            <Bow x={95} y={173} r={-20} color={SUN} s={0.72} />
          </>
        ) : (
          <>
            <Ribbon d={stage >= 3 ? "M96 156 q-20 8 -12 20 q7 10 -14 14" : "M96 156 q-16 8 -10 19 q6 9 -10 13"} color={CORAL} />
            <Ribbon d={stage >= 3 ? "M104 156 q20 6 14 19 q-6 11 16 13" : "M104 156 q16 6 11 17 q-5 10 11 13"} color={SUN} />
          </>
        )}
        {stage >= 3 && <><Wing /><Wing flip /></>}
        {stage === 2 && <><Ribbon d="M46 86 q-20 4 -18 20 q2 13 -14 17" color={SUN} /><Ribbon d="M154 86 q20 4 18 20 q-2 13 14 17" color={CORAL} /></>}
        {/* paper on a bamboo cross */}
        <g clipPath="url(#simoy-body)">
          <rect x="30" y="20" width="140" height="150" fill={SKY} />
          <path d="M100 10 L170 10 V86 H100Z" fill={DEEP} fillOpacity=".55" />
          <path d="M30 86 H100 V180 H30Z" fill={CORAL} />
          <path d="M100 86 H170 V180 H100Z" fill={SUN} />
          <path d="M100 20 V170 M36 86 Q100 70 164 86" fill="none" stroke="#A8703F" strokeWidth={4} />
        </g>
        <path d={BODY} fill="none" {...stroke} />
        {stage === 1 && <><Bow x={42} y={88} r={78} color={CORAL} s={0.6} /><Bow x={158} y={88} r={102} color={SUN} s={0.6} /></>}
        {/* sun-ray crest */}
        {stage >= 3 && (
          <g fill={SUN} {...stroke} strokeWidth={3.5}>
            <path d="M80 34 L70 12 L88 24Z" /><path d="M120 34 L130 12 L112 24Z" /><path d="M88 28 L100 2 L112 28 Q100 20 88 28Z" />
          </g>
        )}
        {/* face */}
        <ellipse cx="100" cy="94" rx={36} ry={29} fill={PAPER} {...stroke} strokeWidth={4} />
        <Eyes x1={86} x2={114} y={90} r={stage === 1 ? 8 : 7.2} look={stage === 2 ? 1.5 : 0} />
        {stage >= 2 && <path d={stage >= 3 ? "M77 76 q8 -5 15 -1 M108 75 q8 -4 15 1" : "M78 78 q7 -6 14 -3 M109 74 q8 -2 13 4"} fill="none" stroke={OUTLINE} strokeWidth={3.5} strokeLinecap="round" />}
        <Smile y={101} w={stage === 1 ? 6 : 8} open={stage >= 2} />
        <Blush x1={74} x2={126} y={102} r={5.5} />
      </Scaled></g>
      {stage >= 3 && <><Sparkle x={26} y={128} s={0.8} /><Sparkle x={178} y={128} s={1} color="#fff" /></>}
    </>
  );
}
