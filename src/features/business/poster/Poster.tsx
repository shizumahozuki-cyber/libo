"use client";
import { forwardRef } from "react";
import { KinArt } from "@/features/kins/art/KinArt";
import type { T } from "@/i18n";
import { FONT, fit } from "./fit";

export interface PosterData {
  place: string;
  kin: { name: string; baby: string; grown: string } | null;
  reward: { title: string; visits: number } | null;
  /** Inner drawing of the QR code (a path on a `qrSize` grid). */
  qr: { path: string; size: number };
}

const DARK = "#291D25", ORANGE = "#FF7A24", CREAM = "#FFF7E8", DEEP = "#E0600C";
const W = 2100, H = 2970; // tenths of a millimetre: exactly A4

function Lines({ x, y, text, size, lines, anchor = "start", weight = 600, fill = DARK, leading = 1.1 }: { x: number; y: number; text?: string; size: number; lines?: string[]; anchor?: "start" | "middle"; weight?: number; fill?: string; leading?: number }) {
  return (
    <text x={x} y={y} fontFamily={FONT} fontWeight={weight} fontSize={size} textAnchor={anchor} fill={fill}>
      {(lines ?? [text!]).map((l, i) => <tspan key={i} x={x} dy={i ? size * leading : 0}>{l}</tspan>)}
    </text>
  );
}

/** Room for the words in the speech bubble. Any taller and it would hang in front of the Kin's face. */
const SPEECH = { shout: 390, why: 132 };

/**
 * The counter poster: the café's own little shop front, with the baby Kin asking to be raised.
 * One SVG for the screen, the printer and the picture export, so they can never differ.
 */
export const Poster = forwardRef<SVGSVGElement, { data: PosterData; t: T; saveInk?: boolean; className?: string }>(function Poster({ data: { place, kin, reward, qr }, t, saveInk = false, className }, ref) {
  const sign = fit(place, { width: 1180, lines: 1, from: 150, to: 62 });
  const shout = fit(t("Raise me!"), { width: 1560, lines: 2, from: 370, to: 120, tall: SPEECH.shout, weight: 700 });
  const why = fit(kin ? t("Every visit helps {kin} grow.", { kin: kin.name }) : t("Check in every time you visit."), { width: 1620, lines: 2, from: 104, to: 50, tall: SPEECH.why });
  const steps = [
    t("Scan this with your phone"),
    t("Check in every time you visit"),
    reward ? (kin ? t("When it's grown, you get:") : t("After {n} visits, you get:", { n: reward.visits })) : t("Watch it grow up"),
  ];
  const stepSize = Math.min(...steps.map((s) => fit(s, { width: 900, lines: 1, from: 80, to: 50 }).size));
  const prize = reward ? fit(reward.title, { width: 1060, lines: 2, from: 132, to: 70, weight: 700 }) : null;
  const shoutBlock = shout.lines.length * shout.size;
  const paper = saveInk ? "#FFFFFF" : ORANGE;
  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={t("Counter poster for {place}", { place })}>
      <defs>
        <pattern id="weave" width="150" height="150" patternUnits="userSpaceOnUse"><path d="M75 6 144 75 75 144 6 75Z" fill="none" stroke={DARK} strokeOpacity=".08" strokeWidth="8" /><path d="M75 42 108 75 75 108 42 75Z" fill={DARK} fillOpacity=".055" /></pattern>
      </defs>
      <rect width={W} height={H} fill={paper} />
      {!saveInk && <rect width={W} height={H} fill="url(#weave)" />}

      {/* the shop's awning and sign */}
      {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${i * 210} 0h210v150a105 78 0 0 1-210 0Z`} fill={i % 2 ? CREAM : DEEP} stroke={saveInk ? DARK : "none"} strokeWidth="5" />)}
      <path d="M690 130v120M1410 130v120" stroke={DARK} strokeWidth="22" strokeLinecap="round" />
      <rect x="400" y="236" width="1300" height="236" rx="66" fill={DARK} />
      <Lines x={1050} y={354 + sign.size * 0.34} lines={sign.lines} size={sign.size} anchor="middle" fill={CREAM} />

      {/* the counter: how it works */}
      <path d={`M0 1905q1050-120 2100 0V${H}H0Z`} fill={saveInk ? "#FFFFFF" : CREAM} stroke={saveInk ? DARK : "none"} strokeWidth="8" />
      {kin && <svg x="460" y="842" width="1180" height="1180" viewBox="0 0 200 200" overflow="visible"><KinArt artworkKey={kin.baby} size={200} /></svg>}

      {/* the Kin does the talking */}
      <path d={`M250 560H1850a130 130 0 0 1 130 130V${760 + shoutBlock}a130 130 0 0 1-130 130H1190l-96 128-24-128H250a130 130 0 0 1-130-130V690a130 130 0 0 1 130-130Z`} fill={saveInk ? "#FFFFFF" : CREAM} stroke={DARK} strokeWidth="16" strokeLinejoin="round" />
      <Lines x={1050} y={630 + shout.size * 0.86} lines={shout.lines} size={shout.size} weight={700} anchor="middle" leading={1} />
      <Lines x={1050} y={700 + shoutBlock + why.size * (why.lines.length > 1 ? 0.35 : 0.75)} lines={why.lines} size={why.size} weight={500} anchor="middle" leading={1.08} />

      <rect x="150" y="2040" width="700" height="700" rx="72" fill="#fff" stroke={DARK} strokeWidth="14" />
      <svg x="195" y="2085" width="610" height="610" viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges"><path d={qr.path} stroke={DARK} strokeWidth="1" fill="none" /></svg>
      {steps.map((s, i) => {
        const y = 2112 + i * 148;
        return (
          <g key={i}>
            <circle cx="970" cy={y} r="50" fill={ORANGE} stroke={DARK} strokeWidth="8" />
            <Lines x={970} y={y + 23} text={String(i + 1)} size={64} weight={700} anchor="middle" />
            <Lines x={1052} y={y + stepSize * 0.34} text={s} size={stepSize} weight={500} />
          </g>
        );
      })}
      {prize && (
        <g>
          <path d="M962 2512H1912a38 38 0 0 1 38 38v26a30 30 0 0 0 0 60v66a38 38 0 0 1-38 38H962a38 38 0 0 1-38-38v-66a30 30 0 0 0 0-60v-26a38 38 0 0 1 38-38Z" fill={saveInk ? "#fff" : "#FFC857"} stroke={DARK} strokeWidth="12" strokeLinejoin="round" />
          <Lines x={1437} y={prize.lines.length > 1 ? 2626 - prize.size * 0.12 : 2626 + prize.size * 0.35} lines={prize.lines} size={prize.lines.length > 1 ? Math.min(prize.size, 98) : prize.size} weight={700} anchor="middle" leading={1.02} />
        </g>
      )}
      <g transform="translate(150 2806) scale(.2)"><rect width="512" height="512" rx="120" fill={ORANGE} /><path d="M256 92c-74 0-134 58-134 130 0 96 134 214 134 214s134-118 134-214c0-72-60-130-134-130z" fill={CREAM} stroke={DARK} strokeWidth="22" strokeLinejoin="round" /><circle cx="214" cy="214" r="20" fill={DARK} /><circle cx="298" cy="214" r="20" fill={DARK} /><path d="M226 262q30 24 60 0" fill="none" stroke={DARK} strokeWidth="16" strokeLinecap="round" /></g>
      <Lines x={276} y={2884} text="LIBO" size={84} weight={700} />
      <Lines x={492} y={2882} lines={fit(t("Free for you. Good for local shops."), { width: 1430, lines: 1, from: 62, to: 44 }).lines} size={fit(t("Free for you. Good for local shops."), { width: 1430, lines: 1, from: 62, to: 44 }).size} weight={500} fill="#6E5D66" />
    </svg>
  );
});
