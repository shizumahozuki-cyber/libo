import { Blush, Crown, Eyes, Glow, OUTLINE, Scaled, Shadow, Smile, Sparkle, stroke } from "./parts";

/* ───────────────────────── Pawikan — Sea turtle ───────────────────────── */
export function Pawikan({ stage }: { stage: number }) {
  const shell = "#43B7A5";
  const plate = "#2F9483";
  const skin = "#A8DDB0";
  return (
    <>
      <Shadow rx={58} />
      {stage >= 3 && <Glow color="#43B7A5" r={92} />}
      <Scaled stage={stage}>
        {/* flippers */}
        <ellipse cx="46" cy="150" rx="26" ry="12" transform="rotate(28 46 150)" fill={skin} {...stroke} strokeWidth={4} />
        <ellipse cx="154" cy="150" rx="26" ry="12" transform="rotate(-28 154 150)" fill={skin} {...stroke} strokeWidth={4} />
        <ellipse cx="72" cy="178" rx="16" ry="9" fill={skin} {...stroke} strokeWidth={4} />
        <ellipse cx="128" cy="178" rx="16" ry="9" fill={skin} {...stroke} strokeWidth={4} />
        {/* shell */}
        <ellipse cx="100" cy="134" rx="64" ry="48" fill={shell} {...stroke} />
        <path d="M100 96 l18 12 v20 l-18 12 l-18 -12 v-20z" fill={plate} opacity={0.75} />
        <path d="M60 116 l14 6 v18 l-14 8 l-12 -10 4 -16z M140 116 l-14 6 v18 l14 8 l12 -10 -4 -16z" fill={plate} opacity={0.6} />
        <ellipse cx="100" cy="152" rx="40" ry="24" fill="#FFF0C7" {...stroke} strokeWidth={4} />
        <path d="M76 150 h48 M84 162 h32" stroke="#E8D29A" strokeWidth={3} strokeLinecap="round" />
        {/* elder moss + coral */}
        {stage >= 3 && (
          <g>
            <path d="M56 104 q8 -12 18 -4 q6 -10 16 -2" fill="none" stroke="#3E9C5E" strokeWidth={6} strokeLinecap="round" />
            <path d="M134 98 v-18 M134 88 l8 -8 M134 92 l-7 -6" stroke="#FF6B4A" strokeWidth={5} strokeLinecap="round" fill="none" />
          </g>
        )}
        {/* head */}
        <circle cx="100" cy="88" r={stage === 1 ? 30 : 32} fill={skin} {...stroke} />
        {stage === 1 && <path d="M74 74 l8 -10 8 8 8 -10 8 8 8 -10 8 10 q-12 -14 -48 4z" fill="#FFF4E2" {...stroke} strokeWidth={3.5} />}
        <Eyes x1={88} x2={112} y={88} r={6.5} />
        {stage >= 3 && <path d="M80 76 q8 -4 14 0 M106 76 q8 -4 14 0" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" />}
        <Smile y={100} w={6} />
        <Blush x1={78} x2={122} y={98} r={5} />
      </Scaled>
      {stage >= 2 && (
        <g fill="#fff" stroke={OUTLINE} strokeWidth={2.5}>
          <circle cx="164" cy="70" r="7" />
          <circle cx="176" cy="52" r="4.5" />
          <circle cx="36" cy="74" r="5" />
        </g>
      )}
    </>
  );
}

/* ───────────────────────── Butanding — Whale shark ───────────────────────── */
export function Butanding({ stage }: { stage: number }) {
  const top = "#5B8BB8";
  const spot = stage >= 3 ? "#FFE08A" : "#EAF3FF";
  return (
    <>
      <Shadow rx={64} />
      {stage >= 3 && <Glow color="#3D8BFF" r={96} />}
      <Scaled stage={stage}>
        {/* tail + dorsal */}
        <path d="M150 118 q30 -30 26 -54 q-10 26 -34 34z" fill={top} {...stroke} strokeWidth={4} />
        <path d="M86 70 q14 -32 34 -26 q-6 14 -2 30z" fill={top} {...stroke} strokeWidth={4} />
        {/* fins */}
        <path d="M42 140 q-22 10 -24 28 q22 2 36 -14z" fill={top} {...stroke} strokeWidth={4} />
        <path d="M158 140 q22 10 24 28 q-22 2 -36 -14z" fill={top} {...stroke} strokeWidth={4} />
        {/* body */}
        <path d="M24 122 Q28 66 100 66 Q172 66 176 122 Q172 172 100 174 Q28 172 24 122z" fill={top} {...stroke} />
        <path d="M30 132 Q60 172 100 172 Q140 172 170 132 Q140 148 100 148 Q60 148 30 132z" fill="#F4F8FF" />
        {/* spots */}
        {[
          [62, 88, 5], [84, 80, 4], [110, 78, 5], [136, 86, 4], [154, 104, 4], [46, 106, 4], [126, 100, 3.5], [74, 102, 3.5], [100, 92, 3],
          ...(stage >= 2 ? [[146, 120, 3.5], [56, 124, 3.5], [92, 70, 3]] : []),
        ].map(([x, y, r]) =>
          stage >= 3 ? <Sparkle key={`${x}${y}`} x={x!} y={y!} s={r! / 7} color={spot} /> : <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={spot} />,
        )}
        <Eyes x1={64} x2={136} y={118} r={7.5} />
        {/* wide smile */}
        <path d="M56 136 Q100 160 144 136" fill="none" {...stroke} strokeWidth={4} />
        <Blush x1={50} x2={150} y={132} r={6} />
      </Scaled>
      {stage >= 2 && (
        <g fill="#fff" stroke={OUTLINE} strokeWidth={2.5} opacity={0.95}>
          <circle cx="40" cy="50" r="6" />
          <circle cx="54" cy="34" r="3.5" />
          <circle cx="164" cy="44" r="4.5" />
        </g>
      )}
    </>
  );
}

/* ───────────────────────── Sarimanok — Legendary bird (4 stages) ───────────────────────── */
export function Sarimanok({ stage }: { stage: number }) {
  const gold = stage >= 4;
  const body = stage === 1 ? "#FFE08A" : gold ? "#FFD25A" : "#FFF7E8";
  const tail = gold ? ["#FFB020", "#FFC857", "#FFE08A", "#E0A63A"] : ["#D9468F", "#43B7A5", "#FFC857", "#8B6CFF"];
  return (
    <>
      <Shadow rx={50} />
      {stage >= 3 && <Glow color={gold ? "#FFC857" : "#D9468F"} r={96} />}
      <Scaled stage={stage} stages={4}>
        {/* swirl tail feathers fan out behind the body */}
        {(stage >= 3
          ? [
              "M118 122 C130 94 124 64 104 46 C108 70 106 88 98 102 Z",
              "M124 130 C152 110 158 78 142 54 C141 76 133 92 118 102 Z",
              "M126 140 C162 136 180 110 172 80 C164 100 152 110 134 114 Z",
              "M128 150 C172 158 192 132 188 104 C178 126 162 136 140 138 Z",
            ]
          : stage === 2
            ? ["M124 130 C150 112 154 84 140 64 C140 82 132 94 118 104 Z", "M126 142 C158 138 172 116 166 92 C158 110 148 118 132 120 Z"]
            : ["M126 132 C146 122 150 104 140 90 C138 104 132 112 122 116 Z"]
        ).map((d, i) => (
          <g key={d}>
            <path d={d} fill={stage === 1 ? "#D9468F" : tail[i % tail.length]} {...stroke} strokeWidth={4} />
            {stage >= 3 && <path d={d.split(" ").slice(0, 4).join(" ")} fill="none" stroke="#fff" strokeWidth={2} opacity={0.5} />}
          </g>
        ))}
        {/* legs */}
        <path d="M88 166 v14 M80 182 l8 -2 8 2 M112 166 v14 M104 182 l8 -2 8 2" fill="none" stroke="#E0600C" strokeWidth={5} strokeLinecap="round" />
        {/* body */}
        <ellipse cx="100" cy="132" rx="44" ry="38" fill={body} {...stroke} />
        {/* okir wing swirls */}
        <path d="M70 128 q-10 22 14 32 q14 -10 6 -28" fill={stage === 1 ? "#FFC857" : gold ? "#E0A63A" : "#43B7A5"} {...stroke} strokeWidth={4} />
        {stage >= 2 && <path d="M80 140 q4 -8 10 -2 q4 6 -4 8" fill="none" stroke={OUTLINE} strokeWidth={2.5} strokeLinecap="round" />}
        {/* head */}
        <circle cx="100" cy="86" r="30" fill={body} {...stroke} />
        {/* comb */}
        <path d="M84 62 q-2 -16 10 -14 q2 -14 14 -6 q10 -8 14 6 q-12 2 -10 14z" fill="#E5484D" {...stroke} strokeWidth={4} />
        <Eyes x1={90} x2={112} y={84} r={6} />
        {/* beak + wattle */}
        <path d="M98 94 l18 4 l-18 6z" fill="#FFC857" {...stroke} strokeWidth={3.5} />
        <path d="M104 106 q4 12 -4 14 q-6 -4 -2 -12z" fill="#E5484D" stroke={OUTLINE} strokeWidth={3} />
        <Blush x1={80} x2={120} y={98} r={5} />
        {/* fish in beak (legend) */}
        {stage >= 3 && (
          <g transform="translate(124 98) rotate(-12)">
            <ellipse cx="10" cy="0" rx="14" ry="7" fill="#3D8BFF" {...stroke} strokeWidth={3} />
            <path d="M22 0 l10 -8 v16z" fill="#3D8BFF" stroke={OUTLINE} strokeWidth={3} strokeLinejoin="round" />
            <circle cx="4" cy="-1" r="2" fill="#fff" />
          </g>
        )}
        {gold && <Crown x={100} y={52} w={40} />}
      </Scaled>
      {stage >= 3 && (
        <>
          <Sparkle x={34} y={58} />
          <Sparkle x={40} y={150} s={0.7} color="#fff" />
          <Sparkle x={170} y={40} s={0.9} color={gold ? "#FFE08A" : "#D9468F"} />
        </>
      )}
    </>
  );
}

/* ───────────────────────── Pilandok — Clever mouse-deer ───────────────────────── */
export function Pilandok({ stage }: { stage: number }) {
  const fur = "#B07A4E";
  const light = "#E8C29A";
  return (
    <>
      <Shadow rx={42} />
      {stage >= 3 && <Glow color="#3D8BFF" r={86} />}
      <Scaled stage={stage}>
        {/* legs */}
        {[78, 92, 108, 122].map((x) => (
          <rect key={x} x={x - 4} y="150" width="8" height="30" rx="4" fill={fur} {...stroke} strokeWidth={3.5} />
        ))}
        {/* body */}
        <ellipse cx="100" cy="148" rx="36" ry="20" fill={fur} {...stroke} />
        {stage >= 2 && <path d="M76 140 q24 8 48 0" fill="none" stroke="#FFF4E2" strokeWidth={4} strokeLinecap="round" />}
        {/* ears */}
        <ellipse cx="62" cy="62" rx={stage >= 2 ? 16 : 13} ry={stage >= 2 ? 30 : 24} transform="rotate(-28 62 62)" fill={fur} {...stroke} />
        <ellipse cx="62" cy="64" rx="7" ry="16" transform="rotate(-28 62 64)" fill="#FF8FA3" opacity={0.7} />
        <ellipse cx="138" cy="62" rx={stage >= 2 ? 16 : 13} ry={stage >= 2 ? 30 : 24} transform="rotate(28 138 62)" fill={fur} {...stroke} />
        <ellipse cx="138" cy="64" rx="7" ry="16" transform="rotate(28 138 64)" fill="#FF8FA3" opacity={0.7} />
        {/* head */}
        <ellipse cx="100" cy="100" rx="40" ry="36" fill={fur} {...stroke} />
        <path d="M74 106 q26 30 52 0 q-6 22 -26 24 q-20 -2 -26 -24z" fill={light} />
        <ellipse cx="100" cy="114" rx="7" ry="5" fill={OUTLINE} />
        <Eyes x1={84} x2={116} y={98} r={7} />
        <Smile y={122} w={6} />
        <Blush x1={72} x2={128} y={110} r={5.5} />
        {stage >= 3 && (
          <g>
            <circle cx="84" cy="98" r="12" fill="none" stroke={OUTLINE} strokeWidth={3.5} />
            <circle cx="116" cy="98" r="12" fill="none" stroke={OUTLINE} strokeWidth={3.5} />
            <path d="M96 98 h8" stroke={OUTLINE} strokeWidth={3.5} />
            <path d="M66 132 q34 18 68 0 l-4 12 q-30 14 -60 0z" fill="#43B7A5" {...stroke} strokeWidth={4} />
            <path d="M120 140 l8 22 l10 -6 l-6 -18z" fill="#43B7A5" {...stroke} strokeWidth={4} />
          </g>
        )}
      </Scaled>
      {stage >= 3 && <Sparkle x={166} y={56} s={0.9} color="#fff" />}
    </>
  );
}
