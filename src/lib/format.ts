import { localeOf, type Lang } from "@/i18n/translate";

export const formatXp = (n: number) => `${n.toLocaleString("en-PH")} XP`;
export const formatPeso = (cents: number) => `₱${(cents / 100).toLocaleString("en-PH", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export function timeAgo(iso: string, now = Date.now(), lang: Lang = "en"): string {
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  const fil = lang === "fil";
  if (s < 60) return fil ? "ngayon lang" : "just now";
  if (s < 3600) return `${Math.floor(s / 60)}${fil ? " minuto na" : "m ago"}`;
  if (s < 86400) return `${Math.floor(s / 3600)}${fil ? " oras na" : "h ago"}`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}${fil ? " araw na" : "d ago"}`;
  return new Date(iso).toLocaleDateString(localeOf(lang), { month: "short", day: "numeric" });
}

export function timeUntil(iso: string, now = Date.now(), lang: Lang = "en"): string {
  const s = Math.max(0, (new Date(iso).getTime() - now) / 1000);
  const fil = lang === "fil";
  if (s < 60) return `${Math.ceil(s)}s`;
  if (s < 3600) return `${Math.ceil(s / 60)} min`;
  if (s < 86400) return `${Math.ceil(s / 3600)}${fil ? " oras" : "h"}`;
  const d = Math.ceil(s / 86400);
  return fil ? `${d} araw` : `${d} day${d === 1 ? "" : "s"}`;
}

export const formatEventDate = (iso: string, lang: Lang = "en") =>
  new Date(iso).toLocaleString(localeOf(lang), { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" });

export const priceLevel = (n: number) => "₱".repeat(Math.max(1, Math.min(4, n)));

/** A friendly first guess at someone's name, which they can change right away: "lia.santos92@…" → "Lia". */
export function nameFromEmail(email: string): string {
  const word = email.split("@")[0]!.split(/[^\p{L}]+/u).find((w) => w.length > 1);
  return word ? word[0]!.toUpperCase() + word.slice(1, 30) : "Explorer";
}
