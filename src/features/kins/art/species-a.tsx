import { Blush, Crown, Eyes, Glow, OUTLINE, Scaled, Shadow, Smile, Sparkle, stroke } from "./parts";

/* ───────────────────────── Bigbrew — Coffee Kin ───────────────────────── */
export function Bigbrew({ stage }: { stage: number }) {
  const cup = "#FFF4E2";
  const cupShade = "#F3DEC0";
  const coffee = "#6B3F24";
  const sleeve = "#C98A5B";
  return (
    <>
      <Shadow rx={stage >= 3 ? 56 : 48} />
      {stage >= 3 && <Glow color="#FFC857" r={92} />}
      <Scaled stage={stage}>
        {/* steam */}
        <g fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" opacity={0.9}>
          <path d="M84 42 q-8 -10 0 -20 q8 -10 0 -20" />
          <path d="M118 46 q-8 -10 0 -20 q8 -10 0 -20" />
        </g>
        {/* handle */}
        <path d="M140 104 q30 -2 28 26 q-2 26 -34 22" fill="none" stroke={OUTLINE} strokeWidth={17} strokeLinecap="round" />
        <path d="M140 104 q30 -2 28 26 q-2 26 -34 22" fill="none" stroke={cup} strokeWidth={7} strokeLinecap="round" />
        {/* feet */}
        <ellipse cx="82" cy="176" rx="13" ry="8" fill={sleeve} {...stroke} strokeWidth={4} />
        <ellipse cx="118" cy="176" rx="13" ry="8" fill={sleeve} {...stroke} strokeWidth={4} />
        {/* body */}
        <path d="M54 82 H146 L134 160 Q132 174 118 174 H82 Q68 174 66 160 Z" fill={cup} {...stroke} />
        <path d="M128 90 L120 168 Q128 166 130 156 L140 88 Z" fill={cupShade} />
        {/* sleeve (stage 1) — replaced by the scarf once evolved */}
        {stage === 1 && <path d="M60 128 H140 L136 152 H64 Z" fill={sleeve} {...stroke} strokeWidth={4} />}
        {/* coffee surface */}
        <ellipse cx="100" cy="82" rx="46" ry="12" fill={coffee} {...stroke} />
        <ellipse cx="100" cy="80" rx="34" ry="6" fill="#8A5634" />
        {stage >= 3 && <path d="M100 86 c-10 -8 -16 -2 -10 4 l10 6 l10 -6 c6 -6 0 -12 -10 -4z" fill="#FFF4E2" />}
        {/* face */}
        {stage === 1 ? (
          <>
            <Eyes x1={84} x2={116} y={104} r={8} />
            <Blush x1={72} x2={128} y={116} />
            <Smile y={114} w={7} />
          </>
        ) : (
          <>
            {/* sunglasses */}
            <g {...stroke} strokeWidth={4}>
              <path d="M68 98 h26 q2 16 -12 16 q-14 0 -14 -16z" fill={OUTLINE} />
              <path d="M106 98 h26 q0 16 -14 16 q-14 0 -12 -16z" fill={OUTLINE} />
              <path d="M94 101 q6 -4 12 0" fill="none" />
            </g>
            <path d="M74 102 l8 0" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.8} />
            <path d="M112 102 l8 0" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.8} />
            {/* curled mustache */}
            <path
              d="M100 118 c-6 -6 -18 -8 -26 -2 c-7 5 -6 14 2 14 c-6 -3 -4 -9 2 -9 c7 0 12 5 22 1 c10 4 15 -1 22 -1 c6 0 8 6 2 9 c8 0 9 -9 2 -14 c-8 -6 -20 -4 -26 2z"
              fill="#3B2620"
              {...stroke}
              strokeWidth={3}
            />
            <Blush x1={66} x2={134} y={118} r={6} />
          </>
        )}
        {/* scarf */}
        {stage >= 2 && (
          <g>
            <path d="M62 140 Q100 154 138 140 L136 154 Q100 168 64 154 Z" fill="#FF7A24" {...stroke} strokeWidth={4} />
            <path d="M124 152 q12 12 8 28 l-14 -3 q3 -11 -4 -22z" fill="#FF7A24" {...stroke} strokeWidth={4} />
            <path d="M128 172 l-12 -3" stroke="#E0600C" strokeWidth={3} />
            {stage >= 3 && <path d="M76 152 q-12 12 -8 28 l14 -3 q-3 -11 4 -22z" fill="#FF7A24" {...stroke} strokeWidth={4} />}
          </g>
        )}
        {/* coffee bean beanie */}
        <g transform={`translate(${stage >= 2 ? 116 : 100} ${stage >= 3 ? 56 : 64}) rotate(${stage >= 2 ? 24 : -14})`}>
          <ellipse cx="0" cy="0" rx={stage >= 2 ? 15 : 12} ry={stage >= 2 ? 20 : 16} fill="#7A4A2B" {...stroke} strokeWidth={4} />
          <path d={stage >= 2 ? "M0 -16 q-7 16 0 32" : "M0 -12 q-6 12 0 24"} fill="none" stroke="#3B2620" strokeWidth={3.5} strokeLinecap="round" />
        </g>
        {stage >= 3 && <Crown x={86} y={66} w={46} />}
      </Scaled>
      {stage >= 3 && (
        <>
          <Sparkle x={34} y={64} s={1.1} />
          <Sparkle x={168} y={52} s={0.8} color="#fff" />
          <Sparkle x={172} y={150} s={0.9} />
        </>
      )}
    </>
  );
}

/* ───────────────────────── Askal — Street-smart pup ───────────────────────── */
export function Askal({ stage }: { stage: number }) {
  const fur = "#D9A066";
  const dark = "#A86F3C";
  return (
    <>
      <Shadow rx={46} />
      {stage >= 3 && <Glow color="#43B7A5" r={88} />}
      <Scaled stage={stage}>
        {/* tail */}
        <path d="M134 150 q30 -6 26 -40" fill="none" stroke={OUTLINE} strokeWidth={16} strokeLinecap="round" />
        <path d="M134 150 q30 -6 26 -40" fill="none" stroke={fur} strokeWidth={7} strokeLinecap="round" />
        {/* body */}
        <ellipse cx="100" cy="156" rx="38" ry="26" fill={fur} {...stroke} />
        <ellipse cx="100" cy="164" rx="20" ry="14" fill="#FFF4E2" />
        <ellipse cx="80" cy="178" rx="12" ry="8" fill={fur} {...stroke} strokeWidth={4} />
        <ellipse cx="120" cy="178" rx="12" ry="8" fill={fur} {...stroke} strokeWidth={4} />
        {/* ears */}
        <path d="M58 72 q-22 6 -18 44 q14 6 26 -14z" fill={dark} {...stroke} />
        <path d="M142 72 q22 6 18 44 q-14 6 -26 -14z" fill={dark} {...stroke} />
        {/* head */}
        <ellipse cx="100" cy="98" rx="50" ry="46" fill={fur} {...stroke} />
        <path d="M72 70 q12 -10 24 2 q-4 16 -20 18 q-10 -6 -4 -20z" fill={dark} opacity={0.85} />
        {/* muzzle */}
        <ellipse cx="100" cy="120" rx="26" ry="19" fill="#FFF4E2" {...stroke} strokeWidth={4} />
        <path d="M92 108 h16 q0 9 -8 11 q-8 -2 -8 -11z" fill={OUTLINE} />
        <path d="M100 119 v6 M100 125 q-7 6 -12 0 M100 125 q7 6 12 0" fill="none" {...stroke} strokeWidth={3} />
        {stage >= 2 && <path d="M96 129 q4 10 8 0z" fill="#FF8FA3" stroke={OUTLINE} strokeWidth={2.5} />}
        <Eyes x1={82} x2={118} y={94} r={7.5} />
        <Blush x1={66} x2={134} y={110} />
        {/* bandana */}
        {stage >= 2 && (
          <g>
            <path d="M66 134 Q100 150 134 134 L100 168 Z" fill="#FF6B4A" {...stroke} strokeWidth={4} />
            <circle cx="92" cy="146" r="2.5" fill="#fff" />
            <circle cx="108" cy="146" r="2.5" fill="#fff" />
            <circle cx="100" cy="156" r="2.5" fill="#fff" />
          </g>
        )}
        {/* guard cap */}
        {stage >= 3 && (
          <g>
            <path d="M58 64 q42 -38 84 0 z" fill="#2F9483" {...stroke} strokeWidth={4} />
            <path d="M54 66 h92 q-2 8 -10 8 h-72 q-8 0 -10 -8z" fill="#43B7A5" {...stroke} strokeWidth={4} />
            <path d="M100 38 l3.5 7 7.5 1 -5.5 5 1.5 7.5 -7 -3.5 -7 3.5 1.5 -7.5 -5.5 -5 7.5 -1z" fill="#FFC857" stroke={OUTLINE} strokeWidth={2} />
          </g>
        )}
      </Scaled>
      {stage >= 3 && <Sparkle x={36} y={70} />}
    </>
  );
}

/* ───────────────────────── Maya — City songbird (and Parol variant) ───────────────────────── */
export function Maya({ stage, parol = false }: { stage: number; parol?: boolean }) {
  const cap = parol ? "#E5484D" : "#8A4B2A";
  const body = parol ? "#FFE08A" : "#F6E2C4";
  const wing = parol ? "#FF7A24" : "#9A6440";
  return (
    <>
      <Shadow rx={40} />
      {(stage >= 3 || parol) && <Glow color={parol ? "#FFC857" : "#FF8FA3"} r={90} />}
      {parol && (
        <g transform="translate(100 104)">
          <path d="M0 -84 L20 -28 L80 -26 L32 10 L50 68 L0 34 L-50 68 L-32 10 L-80 -26 L-20 -28 Z" fill="#FFF0C7" stroke={OUTLINE} strokeWidth={4} strokeLinejoin="round" opacity={0.95} />
          <path d="M0 -60 L13 -20 L56 -18 L22 7 L35 47 L0 23 L-35 47 L-22 7 L-56 -18 L-13 -20 Z" fill="#FFC857" opacity={0.7} />
          <path d="M-30 68 q-4 20 4 30 M0 50 q0 24 0 34 M30 68 q4 20 -4 30" fill="none" stroke="#E5484D" strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
      <Scaled stage={stage}>
        {/* tail */}
        <path d="M140 140 l26 -6 l-6 18 z" fill={wing} {...stroke} strokeWidth={4} />
        {/* feet */}
        <path d="M86 172 v10 M80 182 h12 M114 172 v10 M108 182 h12" fill="none" stroke="#E0600C" strokeWidth={5} strokeLinecap="round" />
        {/* body */}
        <circle cx="100" cy="118" r={stage === 1 ? 54 : 50} fill={body} {...stroke} />
        {/* cap */}
        <path d={stage === 1 ? "M48 108 Q52 60 100 62 Q148 60 152 108 Q126 92 100 94 Q74 92 48 108z" : "M52 104 Q54 66 100 66 Q146 66 148 104 Q124 90 100 92 Q76 90 52 104z"} fill={cap} {...stroke} strokeWidth={4} />
        {stage === 1 && <path d="M96 62 q-2 -14 6 -18 M104 62 q4 -12 12 -12" fill="none" stroke={OUTLINE} strokeWidth={4} strokeLinecap="round" />}
        {/* cheek patches */}
        {!parol && stage >= 2 && (
          <g>
            <ellipse cx="66" cy="114" rx="8" ry="7" fill={OUTLINE} />
            <ellipse cx="134" cy="114" rx="8" ry="7" fill={OUTLINE} />
          </g>
        )}
        {/* wings */}
        <path d="M52 120 q-14 18 2 40 q14 -6 16 -26z" fill={wing} {...stroke} strokeWidth={4} />
        <path d="M148 120 q14 18 -2 40 q-14 -6 -16 -26z" fill={wing} {...stroke} strokeWidth={4} />
        {stage >= 2 && (
          <g stroke="#F6E2C4" strokeWidth={2.5} strokeLinecap="round">
            <path d="M54 138 l10 -4 M56 148 l10 -4" />
            <path d="M146 138 l-10 -4 M144 148 l-10 -4" />
          </g>
        )}
        <Eyes x1={84} x2={116} y={106} r={8} />
        {/* beak + bib */}
        {!parol && stage >= 2 && <path d="M90 128 q10 12 20 0 q-10 6 -20 0z" fill={OUTLINE} />}
        <path d="M93 118 L107 118 L100 128 Z" fill="#FFC857" {...stroke} strokeWidth={3} />
        <Blush x1={74} x2={126} y={124} r={6} />
        {stage >= 3 && (
          <g>
            <path d="M78 66 q22 -14 44 0" fill="none" stroke="#3E9C5E" strokeWidth={5} strokeLinecap="round" />
            <ellipse cx="80" cy="64" rx="7" ry="4" fill="#43B7A5" stroke={OUTLINE} strokeWidth={2} transform="rotate(-30 80 64)" />
            <ellipse cx="120" cy="64" rx="7" ry="4" fill="#43B7A5" stroke={OUTLINE} strokeWidth={2} transform="rotate(30 120 64)" />
          </g>
        )}
      </Scaled>
      {stage >= 3 && (
        <g fill={OUTLINE}>
          <path d="M158 60 v-22 l14 -4 v20" fill="none" stroke={OUTLINE} strokeWidth={3.5} strokeLinecap="round" />
          <ellipse cx="155" cy="60" rx="5" ry="4" />
          <ellipse cx="169" cy="56" rx="5" ry="4" />
          <path d="M36 80 v-16 l8 -2" fill="none" stroke={OUTLINE} strokeWidth={3} strokeLinecap="round" />
          <ellipse cx="33" cy="80" rx="4.5" ry="3.5" />
        </g>
      )}
    </>
  );
}

/* ───────────────────────── Butiki — Night-owl gecko → Tuko Lord ───────────────────────── */
export function Butiki({ stage }: { stage: number }) {
  const skin = stage >= 3 ? "#6A86DA" : "#86CF6E";
  const belly = stage >= 3 ? "#C7D3F7" : "#D8F2C4";
  const spot = stage >= 3 ? "#FF7A24" : stage === 2 ? "#B49CFF" : "#5FAE52";
  return (
    <>
      <Shadow rx={52} />
      {stage >= 2 && <Glow color={stage >= 3 ? "#8B6CFF" : "#B49CFF"} r={86} />}
      <Scaled stage={stage}>
        {/* curled tail */}
        <path d="M132 158 q40 4 34 -26 q-4 -20 -22 -14 q-12 6 -2 16" fill="none" stroke={OUTLINE} strokeWidth={18} strokeLinecap="round" />
        <path d="M132 158 q40 4 34 -26 q-4 -20 -22 -14 q-12 6 -2 16" fill="none" stroke={skin} strokeWidth={8} strokeLinecap="round" />
        {/* legs with toe pads */}
        {[
          [58, 150, -30],
          [142, 150, 30],
          [72, 176, -10],
          [128, 176, 10],
        ].map(([x, y, r]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${r})`}>
            <rect x="-7" y="-14" width="14" height="22" rx="7" fill={skin} {...stroke} strokeWidth={4} />
            <circle cx="-7" cy="10" r="5" fill={skin} stroke={OUTLINE} strokeWidth={3} />
            <circle cx="0" cy="12" r="5" fill={skin} stroke={OUTLINE} strokeWidth={3} />
            <circle cx="7" cy="10" r="5" fill={skin} stroke={OUTLINE} strokeWidth={3} />
          </g>
        ))}
        {/* body */}
        <ellipse cx="100" cy="148" rx="40" ry="30" fill={skin} {...stroke} />
        <ellipse cx="100" cy="154" rx="24" ry="18" fill={belly} />
        {/* head */}
        <ellipse cx="100" cy="96" rx="52" ry="42" fill={skin} {...stroke} />
        {[
          [70, 74, 6],
          [126, 70, 5],
          [140, 96, 4],
          [62, 100, 4],
          [92, 66, 4],
        ].map(([x, y, r]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={spot} opacity={0.9} />
        ))}
        {/* big gecko eyes */}
        <circle cx="76" cy="92" r="16" fill="#FFE08A" {...stroke} strokeWidth={4} />
        <circle cx="124" cy="92" r="16" fill="#FFE08A" {...stroke} strokeWidth={4} />
        <ellipse cx="76" cy="93" rx="7" ry="11" fill={OUTLINE} />
        <ellipse cx="124" cy="93" rx="7" ry="11" fill={OUTLINE} />
        <circle cx="72" cy="87" r="3.2" fill="#fff" />
        <circle cx="120" cy="87" r="3.2" fill="#fff" />
        <path d="M80 118 q20 14 40 0" fill="none" {...stroke} strokeWidth={3.5} />
        <Blush x1={62} x2={138} y={114} r={6} />
        {stage >= 3 && (
          <g>
            <path d="M48 92 q0 -50 52 -50 q52 0 52 50" fill="none" stroke={OUTLINE} strokeWidth={7} />
            <rect x="38" y="84" width="18" height="28" rx="8" fill="#FF6B4A" {...stroke} strokeWidth={4} />
            <rect x="144" y="84" width="18" height="28" rx="8" fill="#FF6B4A" {...stroke} strokeWidth={4} />
            <Crown y={58} w={38} />
          </g>
        )}
      </Scaled>
      {stage >= 2 && (
        <>
          <Sparkle x={30} y={60} s={0.8} color="#B49CFF" />
          <Sparkle x={172} y={64} s={0.7} color="#fff" />
        </>
      )}
    </>
  );
}
