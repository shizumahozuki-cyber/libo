"use client";
import L from "leaflet";
import { renderToStaticMarkup } from "react-dom/server";
import { CalendarDays, Check, Gift, ScrollText } from "lucide-react";
import { KinArt } from "@/features/kins/art/KinArt";
import { CategoryIcon } from "@/components/ui/icons";
import type { BusinessSummaryDTO } from "@/types/dto";
import { RARITY_ORDER } from "@/lib/game/kin";

/**
 * Marker visuals. Each place gets exactly one primary marker type, chosen by what
 * matters most to an explorer: Rare Kin > Kin > Event > Reward > Quest > plain pin.
 * Secondary signals (event, reward, quest, visited) appear as corner badges.
 */
export type MarkerKind = "rare-kin" | "event" | "kin" | "reward" | "quest" | "business";

export function markerKind(b: BusinessSummaryDTO): MarkerKind {
  if (b.kin && RARITY_ORDER[b.kin.rarity] >= RARITY_ORDER.RARE) return "rare-kin";
  if (b.kin) return "kin";
  if (b.hasEvent) return "event";
  if (b.rewardTitle) return "reward";
  if (b.hasQuest) return "quest";
  return "business";
}

const RARITY_RING: Record<string, string> = { COMMON: "#8c9a93", UNCOMMON: "#43b7a5", RARE: "#3d8bff", EPIC: "#8b6cff", LEGENDARY: "#ffb020", LIMITED: "#ff6b4a" };
const cache = new Map<string, L.DivIcon>();

function Pin({ b, selected }: { b: BusinessSummaryDTO; selected: boolean }) {
  const kind = markerKind(b);
  const size = selected ? 1.18 : 1;
  const corner =
    b.hasEvent && kind !== "event" ? { bg: "#FF7A24", el: <CalendarDays size={12} color="#fff" strokeWidth={2.6} /> } :
    b.rewardTitle && kind !== "reward" ? { bg: "#FF6B4A", el: <Gift size={12} color="#fff" strokeWidth={2.6} /> } :
    kind === "reward" ? { bg: "#FF6B4A", el: <Gift size={12} color="#fff" strokeWidth={2.6} /> } :
    kind === "quest" || b.hasQuest ? { bg: "#8B6CFF", el: <ScrollText size={12} color="#fff" strokeWidth={2.6} /> } : null;
  const Corner = corner ? (
    <div style={{ position: "absolute", right: -4, top: -4, width: 20, height: 20, borderRadius: 999, background: corner.bg, border: "2px solid #fff", display: "flex", alignItems: "center", justifyContent: "center" }}>{corner.el}</div>
  ) : null;

  if (kind === "kin" || kind === "rare-kin") {
    const ring = RARITY_RING[b.kin!.rarity] ?? "#8c9a93";
    return (
      <div style={{ transform: `scale(${size})`, transformOrigin: "50% 100%", position: "relative", width: 58, height: 66 }}>
        {kind === "rare-kin" && <span className="libo-rare-pulse" style={{ position: "absolute", left: 3, top: 3, width: 52, height: 52, borderRadius: 999, border: `3px solid ${ring}` }} />}
        <div style={{ position: "absolute", left: 3, top: 3, width: 52, height: 52, borderRadius: 999, background: "#fff", boxShadow: `0 0 0 3px ${ring}, 0 6px 14px rgba(41,29,37,.3)`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          <KinArt artworkKey={b.kin!.artworkKey} size={50} />
        </div>
        <div style={{ position: "absolute", left: 23, top: 53, width: 12, height: 12, background: ring, transform: "rotate(45deg)", borderRadius: 2 }} />
        {Corner}
        {b.visited && <Visited />}
      </div>
    );
  }
  const bg = kind === "event" ? "#FF7A24" : b.category.color;
  return (
    <div style={{ transform: `scale(${size})`, transformOrigin: "50% 100%", position: "relative", width: 44, height: 54 }}>
      <div style={{ position: "absolute", left: 2, top: 2, width: 40, height: 40, borderRadius: "50% 50% 50% 8px", transform: "rotate(-45deg)", background: bg, border: "3px solid #fff", boxShadow: "0 6px 14px rgba(41,29,37,.3)" }} />
      <div style={{ position: "absolute", left: 2, top: 2, width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
        {kind === "event" ? <CalendarDays size={18} strokeWidth={2.5} /> : <CategoryIcon name={b.category.icon} size={18} strokeWidth={2.5} />}
      </div>
      {Corner}
      {b.visited && <Visited />}
    </div>
  );
}

function Visited() {
  return (
    <div style={{ position: "absolute", left: -4, top: -4, width: 20, height: 20, borderRadius: 999, background: "#43B7A5", border: "2px solid #fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Check size={12} color="#fff" strokeWidth={3} />
    </div>
  );
}

export function iconFor(b: BusinessSummaryDTO, selected: boolean): L.DivIcon {
  const kind = markerKind(b);
  const key = `${b.id}:${kind}:${b.visited}:${selected}:${b.kin?.artworkKey ?? ""}:${b.hasEvent}:${Boolean(b.rewardTitle)}:${b.hasQuest}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const isKin = kind === "kin" || kind === "rare-kin";
  const icon = L.divIcon({
    className: "libo-marker",
    html: renderToStaticMarkup(<Pin b={b} selected={selected} />),
    iconSize: isKin ? [58, 66] : [44, 54],
    iconAnchor: isKin ? [29, 66] : [22, 52],
  });
  cache.set(key, icon);
  return icon;
}

export const userIcon = () =>
  L.divIcon({
    className: "libo-marker",
    html: `<div style="position:relative;width:26px;height:26px"><span class="libo-user-pulse"></span><span style="position:absolute;inset:4px;border-radius:999px;background:#8B6CFF;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3)"></span></div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
