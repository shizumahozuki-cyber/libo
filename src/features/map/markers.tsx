"use client";
import { renderToStaticMarkup } from "react-dom/server";
import { CalendarDays, Check, Gift, ScrollText } from "lucide-react";
import { KinArt } from "@/features/kins/art/KinArt";
import { CategoryIcon } from "@/components/ui/icons";
import type { BusinessSummaryDTO } from "@/types/dto";
import { RARITY_ORDER } from "@/lib/game/kin";

/**
 * What stands on the map. A place with a Kin shows the Kin itself, standing on a small
 * disc in its rarity colour; every other place is a little shop sign. Secondary signals
 * (event, reward, quest, visited) are corner badges. Styles live in globals.css (.lm-*).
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

/** Who keeps their spot when two markers would overlap. */
export function markerPriority(b: BusinessSummaryDTO): number {
  return (b.kin ? 100 + RARITY_ORDER[b.kin.rarity] * 10 : 0) + (b.hasEvent ? 6 : 0) + (b.rewardTitle ? 5 : 0) + (b.hasQuest ? 2 : 0);
}

const describe = (b: BusinessSummaryDTO) =>
  [`${b.name}, ${b.category.name}`, b.kin && `${b.kin.name} lives here`, b.rewardTitle && "has a reward", b.hasEvent && "has an event", b.visited && "visited"].filter(Boolean).join(", ");

/** Same place, same look → same key, so unchanged markers are never rebuilt. */
export const markerKey = (b: BusinessSummaryDTO) => [b.id, markerKind(b), b.visited, b.kin?.artworkKey, b.hasEvent, Boolean(b.rewardTitle), b.hasQuest].join(":");

function Badge({ b, kind }: { b: BusinessSummaryDTO; kind: MarkerKind }) {
  const p = { size: 12, color: "#fff", strokeWidth: 2.6 };
  if (b.hasEvent && kind !== "event") return <span className="lm-badge bg-orange"><CalendarDays {...p} /></span>;
  if (b.rewardTitle) return <span className="lm-badge bg-coral"><Gift {...p} /></span>;
  if (b.hasQuest) return <span className="lm-badge bg-purple"><ScrollText {...p} /></span>;
  return null;
}

function Look({ b }: { b: BusinessSummaryDTO }) {
  const kind = markerKind(b);
  const seen = b.visited ? <span className="lm-seen bg-teal"><Check size={11} color="#fff" strokeWidth={3.4} /></span> : null;
  if (b.kin) {
    return (
      <span className="lm-body lm-kin" style={{ "--ring": `var(--color-rarity-${b.kin.rarity.toLowerCase()})`, "--wait": `-${(b.id.charCodeAt(b.id.length - 1) % 12) * 0.4}s` } as React.CSSProperties}>
        <span className="lm-disc" />
        {kind === "rare-kin" && <span className="lm-disc lm-pulse" />}
        <span className="lm-art"><KinArt artworkKey={b.kin.artworkKey} size={92} /></span>
        <Badge b={b} kind={kind} />
        {seen}
      </span>
    );
  }
  return (
    <span className="lm-body lm-shop">
      <span className="lm-post" />
      <span className="lm-sign" style={{ background: kind === "event" ? "var(--color-orange)" : b.category.color }}>
        {kind === "event" ? <CalendarDays size={19} strokeWidth={2.4} /> : <CategoryIcon name={b.category.icon} size={19} strokeWidth={2.4} />}
      </span>
      <Badge b={b} kind={kind} />
      {seen}
    </span>
  );
}

export function markerElement(b: BusinessSummaryDTO): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "lm";
  el.setAttribute("aria-label", describe(b));
  el.innerHTML = renderToStaticMarkup(<Look b={b} />) + `<span class="lm-more" hidden></span>`;
  const name = document.createElement("span");
  name.className = "lm-name";
  name.textContent = b.name;
  el.append(name);
  return el;
}

export function userElement(): HTMLElement {
  const el = document.createElement("div");
  el.className = "lm-user";
  el.setAttribute("aria-label", "You are here");
  el.setAttribute("role", "img");
  el.innerHTML = `<span class="lm-user-pulse"></span><span class="lm-user-dot"></span>`;
  return el;
}
