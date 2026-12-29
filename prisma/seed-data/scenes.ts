/**
 * DEMO ONLY — procedurally generated illustrations used as placeholder business
 * photography. Real businesses upload photos through the media pipeline.
 * Output is SVG, rasterised to WebP by the seed (same path as real uploads).
 */

export interface ScenePalette {
  wallA: string;
  wallB: string;
  accent: string;
  accent2: string;
  wood: string;
  dark: string;
  glow: string;
}

export type SceneProp = "cups" | "bowls" | "bottles" | "books" | "plants" | "weights" | "stalls" | "arches" | "comics" | "pottery" | "arcade" | "dessert";
export type SceneKind = "cover" | "interior" | "exterior" | "menu";

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const W = 1200;
const H = 800;

function skyline(r: () => number, y: number, color: string, opacity: number) {
  let x = -20;
  let out = "";
  while (x < W) {
    const w = 40 + r() * 90;
    const h = 60 + r() * 220;
    out += `<rect x="${x.toFixed(0)}" y="${(y - h).toFixed(0)}" width="${w.toFixed(0)}" height="${(h + 400).toFixed(0)}" rx="6" fill="${color}" opacity="${opacity}"/>`;
    x += w + 6;
  }
  return out;
}

function plant(x: number, y: number, s: number, p: ScenePalette) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="-26" cy="-70" rx="18" ry="46" transform="rotate(-28 -26 -70)" fill="#3E9C7E"/>
    <ellipse cx="26" cy="-74" rx="18" ry="48" transform="rotate(26 26 -74)" fill="#43B7A5"/>
    <ellipse cx="0" cy="-92" rx="17" ry="54" fill="#2F8A6C"/>
    <path d="M-34 -14 h68 l-8 54 h-52z" fill="${p.accent}"/>
    <rect x="-38" y="-22" width="76" height="14" rx="6" fill="${p.accent2}"/>
  </g>`;
}

function pendant(x: number, len: number, p: ScenePalette) {
  return `<g><line x1="${x}" y1="0" x2="${x}" y2="${len}" stroke="${p.dark}" stroke-width="4"/>
    <circle cx="${x}" cy="${len + 34}" r="70" fill="${p.glow}" opacity="0.18"/>
    <path d="M${x - 44} ${len + 36} a44 40 0 0 1 88 0z" fill="${p.accent}"/>
    <ellipse cx="${x}" cy="${len + 38}" rx="20" ry="8" fill="${p.glow}"/></g>`;
}

function propRow(prop: SceneProp, x0: number, y: number, r: () => number, p: ScenePalette, count = 6) {
  let out = "";
  const colors = [p.accent, p.accent2, "#FFC857", "#43B7A5", "#8B6CFF", "#FF6B4A"];
  for (let i = 0; i < count; i++) {
    const x = x0 + i * 74;
    const c = colors[Math.floor(r() * colors.length)]!;
    switch (prop) {
      case "cups":
        out += `<g transform="translate(${x} ${y})"><path d="M-22 -40 h44 l-6 40 h-32z" fill="${c}"/><path d="M22 -32 q16 4 6 20" stroke="${c}" stroke-width="6" fill="none"/><rect x="-24" y="-46" width="48" height="8" rx="4" fill="#FFF7E8"/></g>`;
        break;
      case "bowls":
        out += `<g transform="translate(${x} ${y})"><path d="M-30 -24 a30 24 0 0 0 60 0z" fill="${c}"/><ellipse cx="0" cy="-24" rx="30" ry="7" fill="#FFF7E8"/><path d="M-8 -36 q6 -12 0 -22 M8 -36 q6 -12 0 -22" stroke="#fff" stroke-width="4" fill="none" opacity="0.7"/></g>`;
        break;
      case "bottles":
        out += `<g transform="translate(${x} ${y})"><rect x="-12" y="-70" width="24" height="70" rx="8" fill="${c}"/><rect x="-5" y="-92" width="10" height="26" rx="3" fill="${c}"/><rect x="-12" y="-46" width="24" height="16" fill="#FFF7E8" opacity="0.8"/></g>`;
        break;
      case "books":
        for (let b = 0; b < 4; b++) out += `<rect x="${x - 30 + b * 15}" y="${y - 60 - r() * 18}" width="13" height="${60 + r() * 18}" rx="2" fill="${colors[(i + b) % colors.length]}"/>`;
        break;
      case "plants":
        out += plant(x, y + 10, 0.45, p);
        break;
      case "weights":
        out += `<g transform="translate(${x} ${y})"><rect x="-28" y="-14" width="56" height="8" rx="4" fill="${p.dark}"/><rect x="-34" y="-30" width="12" height="40" rx="4" fill="${c}"/><rect x="22" y="-30" width="12" height="40" rx="4" fill="${c}"/></g>`;
        break;
      case "stalls":
        out += `<g transform="translate(${x} ${y})"><circle cx="-14" cy="-14" r="14" fill="${c}"/><circle cx="12" cy="-16" r="12" fill="#FFC857"/><circle cx="0" cy="-34" r="12" fill="#43B7A5"/></g>`;
        break;
      case "arches":
        out += `<g transform="translate(${x} ${y})"><path d="M-26 0 v-46 a26 26 0 0 1 52 0 v46z" fill="${p.wood}" opacity="0.9"/><path d="M-14 0 v-40 a14 14 0 0 1 28 0 v40z" fill="${p.dark}" opacity="0.5"/></g>`;
        break;
      case "comics":
        out += `<g transform="translate(${x} ${y})"><rect x="-24" y="-66" width="48" height="66" rx="3" fill="${c}"/><circle cx="0" cy="-38" r="12" fill="#FFF7E8"/><rect x="-18" y="-60" width="36" height="8" fill="#FFF7E8" opacity="0.7"/></g>`;
        break;
      case "pottery":
        out += `<g transform="translate(${x} ${y})"><path d="M-16 -60 q-22 30 0 60 h32 q22 -30 0 -60z" fill="${c}"/><ellipse cx="0" cy="-60" rx="16" ry="5" fill="${p.dark}" opacity="0.4"/></g>`;
        break;
      case "arcade":
        out += `<g transform="translate(${x} ${y})"><rect x="-26" y="-90" width="52" height="90" rx="8" fill="${c}"/><rect x="-18" y="-80" width="36" height="28" rx="4" fill="#291D25"/><rect x="-14" y="-76" width="28" height="20" rx="2" fill="${p.glow}" opacity="0.8"/><circle cx="-8" cy="-36" r="5" fill="#FFF7E8"/><circle cx="8" cy="-36" r="5" fill="#FFC857"/></g>`;
        break;
      case "dessert":
        out += `<g transform="translate(${x} ${y})"><path d="M-22 -40 h44 l-10 40 h-24z" fill="#FFF7E8" opacity="0.85"/><circle cx="0" cy="-46" r="18" fill="${c}"/><circle cx="-8" cy="-58" r="8" fill="#8B6CFF"/><circle cx="8" cy="-56" r="6" fill="#FF6B4A"/></g>`;
        break;
    }
  }
  return out;
}

function interior(p: ScenePalette, prop: SceneProp, r: () => number) {
  return `
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.wallA}"/><stop offset="1" stop-color="${p.wallB}"/></linearGradient>
    <linearGradient id="win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD9A8"/><stop offset="1" stop-color="#FF9F6B"/></linearGradient>
    <radialGradient id="vig" cx="0.5" cy="0.45" r="0.75"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.28"/></radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#wall)"/>
  <g transform="translate(${120 + r() * 120} 120)">
    <rect width="420" height="300" rx="24" fill="url(#win)"/>
    <clipPath id="wc"><rect width="420" height="300" rx="24"/></clipPath>
    <g clip-path="url(#wc)"><circle cx="${300 + r() * 60}" cy="90" r="46" fill="#FFF3D6" opacity="0.9"/>${skyline(r, 300, p.dark, 0.35)}</g>
    <rect x="204" width="12" height="300" fill="${p.wood}"/><rect y="144" width="420" height="12" fill="${p.wood}"/>
    <rect x="-8" y="-8" width="436" height="316" rx="28" fill="none" stroke="${p.wood}" stroke-width="16"/>
  </g>
  <g>${pendant(700, 90, p)}${pendant(880, 140, p)}${pendant(1060, 70, p)}</g>
  <rect x="640" y="250" width="500" height="18" rx="9" fill="${p.wood}"/>
  ${propRow(prop, 680, 250, r, p, 6)}
  <rect x="0" y="560" width="${W}" height="240" fill="${p.wood}"/>
  <rect x="0" y="560" width="${W}" height="16" fill="${p.dark}" opacity="0.25"/>
  <rect x="80" y="470" width="1040" height="110" rx="22" fill="${p.accent}"/>
  <rect x="80" y="470" width="1040" height="26" rx="13" fill="${p.accent2}"/>
  ${propRow(prop, 180, 470, r, p, 4)}
  ${plant(1080, 470, 1.1, p)}
  ${plant(70, 560, 0.9, p)}
  <rect width="${W}" height="${H}" fill="url(#vig)"/>`;
}

function exterior(p: ScenePalette, prop: SceneProp, r: () => number) {
  const stripes = Array.from({ length: 12 }, (_, i) => `<path d="M${260 + i * 57} 250 h57 v40 a28.5 22 0 0 1 -57 0z" fill="${i % 2 ? p.accent : "#FFF7E8"}"/>`).join("");
  const lights = Array.from({ length: 18 }, (_, i) => {
    const x = 60 + i * 64;
    const y = 120 + Math.sin(i / 2.8) * 26;
    return `<circle cx="${x}" cy="${y}" r="8" fill="${p.glow}"/><circle cx="${x}" cy="${y}" r="20" fill="${p.glow}" opacity="0.2"/>`;
  }).join("");
  return `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B2A4A"/><stop offset="0.55" stop-color="#FF7A24"/><stop offset="1" stop-color="#FFC857"/></linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  <circle cx="${200 + r() * 800}" cy="380" r="90" fill="#FFF3D6" opacity="0.7"/>
  ${skyline(r, 520, "#291D25", 0.45)}
  <path d="M40 110 Q 600 200 1160 110" stroke="${p.dark}" stroke-width="3" fill="none"/>${lights}
  <rect x="240" y="230" width="720" height="440" rx="18" fill="${p.wallB}"/>
  <rect x="240" y="230" width="720" height="40" fill="${p.dark}" opacity="0.6"/>
  ${stripes}
  <rect x="300" y="340" width="260" height="220" rx="16" fill="${p.glow}" opacity="0.85"/>
  <rect x="640" y="330" width="150" height="340" rx="14" fill="${p.wood}"/>
  <rect x="660" y="350" width="110" height="160" rx="10" fill="${p.glow}" opacity="0.7"/>
  ${propRow(prop, 330, 540, r, p, 3)}
  <rect x="0" y="670" width="${W}" height="130" fill="#5A4650"/>
  <rect x="0" y="670" width="${W}" height="12" fill="#291D25" opacity="0.4"/>
  ${plant(220, 680, 1, p)}${plant(990, 680, 1.15, p)}`;
}

function menu(p: ScenePalette, prop: SceneProp, r: () => number) {
  const items = Array.from({ length: 7 }, (_, i) => {
    const x = 160 + (i % 4) * 290 + r() * 40;
    const y = 200 + Math.floor(i / 4) * 360 + r() * 40;
    const c = [p.accent, p.accent2, "#FFC857", "#43B7A5"][i % 4];
    return `<g transform="translate(${x} ${y})"><circle r="118" fill="#000" opacity="0.12" cx="8" cy="10"/><circle r="118" fill="#FFF7E8"/><circle r="84" fill="${c}"/><circle r="40" cx="${-20 + r() * 40}" cy="${-20 + r() * 40}" fill="#FFF7E8" opacity="0.35"/></g>`;
  }).join("");
  return `
  <rect width="${W}" height="${H}" fill="${p.wood}"/>
  ${Array.from({ length: 9 }, (_, i) => `<rect y="${i * 92}" width="${W}" height="3" fill="#000" opacity="0.08"/>`).join("")}
  ${items}
  <g transform="translate(980 640)">${propRow(prop, 0, 0, r, p, 2)}</g>`;
}

export function sceneSvg(kind: SceneKind, p: ScenePalette, prop: SceneProp, seed: number): string {
  const r = rng(seed);
  const body = kind === "exterior" ? exterior(p, prop, r) : kind === "menu" ? menu(p, prop, r) : interior(p, prop, r);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}</svg>`;
}

/** Simple emblem logo: initials-free geometric mark in the business accent. */
export function logoSvg(p: ScenePalette, seed: number): string {
  const r = rng(seed);
  const petals = Array.from({ length: 6 }, (_, i) => `<ellipse cx="256" cy="150" rx="44" ry="92" fill="${i % 2 ? p.accent : p.accent2}" transform="rotate(${i * 60 + r() * 10} 256 256)" opacity="0.92"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" rx="120" fill="${p.wallA}"/>${petals}<circle cx="256" cy="256" r="62" fill="${p.dark}"/><circle cx="256" cy="256" r="26" fill="${p.glow}"/></svg>`;
}
