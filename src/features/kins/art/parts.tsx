/**
 * Shared drawing parts for LIBO Kin artwork (200×200 viewBox).
 * Style: chibi proportions, thick refined outline, soft two-tone shading.
 */
export const OUTLINE = "#291D25";
export const SW = 5;

export const stroke = { stroke: OUTLINE, strokeWidth: SW, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export function Shadow({ rx = 50, cy = 186 }: { rx?: number; cy?: number }) {
  return <ellipse cx="100" cy={cy} rx={rx} ry="8" fill={OUTLINE} opacity="0.12" />;
}

export function Eyes({ x1, x2, y, r = 8.5, look = 0 }: { x1: number; x2: number; y: number; r?: number; look?: number }) {
  return (
    <g>
      {[x1, x2].map((x) => (
        <g key={x}>
          <ellipse cx={x + look} cy={y} rx={r} ry={r * 1.18} fill={OUTLINE} />
          <circle cx={x + look - r * 0.32} cy={y - r * 0.42} r={r * 0.38} fill="#fff" />
          <circle cx={x + look + r * 0.35} cy={y + r * 0.35} r={r * 0.16} fill="#fff" />
        </g>
      ))}
    </g>
  );
}

export function Blush({ x1, x2, y, r = 7 }: { x1: number; x2: number; y: number; r?: number }) {
  return (
    <g fill="#FF8FA3" opacity="0.55">
      <ellipse cx={x1} cy={y} rx={r} ry={r * 0.62} />
      <ellipse cx={x2} cy={y} rx={r} ry={r * 0.62} />
    </g>
  );
}

export function Smile({ x = 100, y, w = 10, open = false }: { x?: number; y: number; w?: number; open?: boolean }) {
  return open ? (
    <path d={`M${x - w} ${y} Q${x} ${y + w * 1.3} ${x + w} ${y} Z`} fill="#8A2E3B" {...stroke} strokeWidth={3.5} />
  ) : (
    <path d={`M${x - w} ${y} Q${x} ${y + w} ${x + w} ${y}`} fill="none" {...stroke} strokeWidth={3.5} />
  );
}

export function Sparkle({ x, y, s = 1, color = "#FFC857" }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 -10 C1.5 -2.5 2.5 -1.5 10 0 C2.5 1.5 1.5 2.5 0 10 C-1.5 2.5 -2.5 1.5 -10 0 C-2.5 -1.5 -1.5 -2.5 0 -10Z"
      fill={color}
      stroke={OUTLINE}
      strokeWidth={2}
      strokeLinejoin="round"
    />
  );
}

export function Crown({ x = 100, y, w = 44, color = "#FFC857" }: { x?: number; y: number; w?: number; color?: string }) {
  const h = w * 0.62;
  const l = x - w / 2;
  return (
    <g>
      <path d={`M${l} ${y} L${l + w * 0.08} ${y - h} L${l + w * 0.3} ${y - h * 0.5} L${x} ${y - h * 1.12} L${l + w * 0.7} ${y - h * 0.5} L${l + w * 0.92} ${y - h} L${l + w} ${y} Z`} fill={color} {...stroke} strokeWidth={4} />
      <circle cx={x} cy={y - h * 0.32} r={w * 0.08} fill="#FF6B4A" stroke={OUTLINE} strokeWidth={2.5} />
      <rect x={l} y={y - 4} width={w} height={7} rx={3} fill="#E0A63A" stroke={OUTLINE} strokeWidth={3} />
    </g>
  );
}

export function Glow({ color, r = 86, cy = 110 }: { color: string; r?: number; cy?: number }) {
  const id = `glow-${color.replace(/[^a-z0-9]/gi, "")}-${r}`;
  return (
    <>
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor={color} stopOpacity="0.55" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="100" cy={cy} r={r} fill={`url(#${id})`} />
    </>
  );
}

/** Stage scale: early forms are smaller, final forms fill the frame. */
export const stageScale = (stage: number, stages = 3) => 0.8 + ((Math.min(stage, stages) - 1) / Math.max(1, stages - 1)) * 0.22;

export function Scaled({ stage, stages = 3, children }: { stage: number; stages?: number; children: React.ReactNode }) {
  const s = stageScale(stage, stages);
  return <g transform={`translate(100 ${186 - 186 * s + 0}) scale(${s}) translate(-100 0)`}>{children}</g>;
}
