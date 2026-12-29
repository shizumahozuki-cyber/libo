/**
 * Tiny drawings of real places in town (the First Rizal Monument, a church, a bangka at the pier…)
 * so the map reads as home, not as a generic street plan. Drawn at 2x, 52 px wide on the map.
 */
const line = (w: number) => `stroke="#291D25" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const D = line(2.4);
const THIN = line(1.8);
const shadow = '<ellipse cx="26" cy="49" rx="17" ry="3.2" fill="#291D25" fill-opacity=".16"/>';
const ART: Record<string, string> = {
  monument: `<path d="M12 48h28v-5H12zM15 43h22v-5H15z" fill="#F8E3C1" ${D}/><path d="M18 38 26 8l8 30z" fill="#FFF7E8" ${D}/><path d="M22 23h8M20.500 30h11" ${THIN}/>`,
  civic: `<path d="M7 48h38v-4H7zM10 44V29h32v15z" fill="#FFF7E8" ${D}/><path d="M7 29 26 17l19 12z" fill="#FF7A24" ${D}/><path d="M16 44V31M22.500 44V31M29.500 44V31M36 44V31" ${D}/>`,
  church: `<path d="M11 48V29l15-10 15 10v19z" fill="#FFF7E8" ${D}/><path d="M22 48v-8a4 4 0 0 1 8 0v8z" fill="#E0600C" ${D}/><circle cx="26" cy="30" r="3" fill="#43B7A5" ${THIN}/><path d="M26 19V7M22 11h8" ${D}/>`,
  plaza: `<path d="M26 48V32" ${line(4)}/><path d="M26 8c9 0 15 6 15 13s-6 12-15 12-15-5-15-12S17 8 26 8Z" fill="#43B7A5" ${D}/><path d="M19 17c2-3 5-4 7-4" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.400" stroke-linecap="round"/>`,
  beach: `<path d="M27 48 24 19" ${line(3)}/><path d="M5 27C7 14 17 8 26 10s16 9 16 18c-4-3-8-3-11 0-3-4-8-5-12-2-4-3-9-3-14 1Z" fill="#FF7A24" ${D}/><path d="M19 26c-1-7 1-12 5-16M31 28c0-8-2-13-7-18" fill="none" ${THIN}/>`,
  port: `<path d="M4 38h44c-3 7-9 9-14 9H18C13 47 7 45 4 38Z" fill="#FF6B4A" ${D}/><path d="M26 38V10" ${D}/><path d="M29 13c8 5 12 12 13 21H29z" fill="#FFC857" ${D}/><path d="M23 18c-5 4-8 9-9 16h9z" fill="#FFF7E8" ${D}/>`,
};

export const landmarkImages = () => Object.entries(ART).map(([k, art]) => ({ id: `landmark-${k}`, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="104" height="104" viewBox="0 0 52 52">${shadow}${art}</svg>` }));
