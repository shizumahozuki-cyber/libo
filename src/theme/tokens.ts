/**
 * JS access to design tokens. Values reference the CSS variables defined in
 * app/globals.css (@theme), which remain the single source of truth.
 */
import { msg } from "@/i18n/translate";
import type { RarityDTO } from "@/types/dto";

export const color = {
  orange: "var(--color-orange)",
  coral: "var(--color-coral)",
  cream: "var(--color-cream)",
  dark: "var(--color-dark)",
  teal: "var(--color-teal)",
  yellow: "var(--color-yellow)",
  purple: "var(--color-purple)",
  ink: "var(--color-ink)",
  inkSoft: "var(--color-ink-soft)",
  line: "var(--color-line)",
} as const;

export const rarity: Record<RarityDTO, { label: string; color: string; soft: string; glow: boolean }> = {
  COMMON: { label: msg("Common"), color: "var(--color-rarity-common)", soft: "#f4eee4", glow: false },
  UNCOMMON: { label: msg("Uncommon"), color: "var(--color-rarity-uncommon)", soft: "var(--color-teal-soft)", glow: false },
  RARE: { label: msg("Rare"), color: "var(--color-rarity-rare)", soft: "#e1edff", glow: true },
  EPIC: { label: msg("Epic"), color: "var(--color-rarity-epic)", soft: "var(--color-purple-soft)", glow: true },
  LEGENDARY: { label: msg("Legendary"), color: "var(--color-rarity-legendary)", soft: "var(--color-yellow-soft)", glow: true },
  LIMITED: { label: msg("Limited"), color: "var(--color-rarity-limited)", soft: "#ffe4dc", glow: true },
};

export const motion = {
  spring: { type: "spring" as const, stiffness: 420, damping: 30 },
  gentle: { type: "spring" as const, stiffness: 200, damping: 24 },
  fast: { duration: 0.18 },
};

/**
 * Chart colours as literal hex. SVG presentation attributes (stroke, fill, stopColor)
 * cannot resolve CSS var(), so charts read these. Keep in sync with --color-chart-* in globals.css.
 * Pair validated with the dataviz palette validator (lightness, chroma, CVD, contrast: all pass on white).
 */
export const chart = {
  series1: "#e0600c",
  series2: "#7a5af0",
  grid: "#efe3d1",
  axis: "#6e5d66",
  cursor: "#a3949b",
} as const;

/**
 * The LIBO map: a warm toy town. Literal hex because the map is drawn on a canvas, which cannot read CSS var().
 * Land and town blocks stay in the cream family, main roads carry the brand orange, nature and sea lean teal.
 */
export const mapColor = {
  sea: "#bfe8e2",
  shallows: "#dcf5f0",
  land: "#fff3dc",
  away: "#f7eddb",
  town: "#ffe9ca",
  civic: "#fde3c4",
  park: "#d8ebc6",
  wood: "#cbe3c0",
  mangrove: "#bfdfc6",
  farm: "#f3efcb",
  fishpond: "#cfece4",
  beach: "#ffe19b",
  water: "#a9ded6",
  roadMain: "#ffa95c",
  roadMainEdge: "#ee8636",
  roadMid: "#ffd9a6",
  roadMidEdge: "#eebc82",
  roadSmall: "#fffdf8",
  roadSmallEdge: "#efd7b1",
  path: "#e3c595",
  buildings: ["#fbdcb4", "#f8d0a4", "#ffe6c8"],
  label: "#291d25",
  labelSoft: "#7a5a4c",
  labelSea: "#2b7a70",
  halo: "#fff7e8",
} as const;
