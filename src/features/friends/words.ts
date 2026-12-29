import type { T } from "@/i18n";

/** "yesterday", "on Saturday", "on December 12". A visit is never shown on the day itself. */
export function visitDay(day: string, t: T, locale: string, now = Date.now()): string {
  const at = Date.parse(`${day}T12:00:00+08:00`);
  const today = Math.floor((now + 8 * 3_600_000) / 86_400_000);
  const ago = today - Math.floor((at + 8 * 3_600_000) / 86_400_000);
  if (ago <= 1) return t("yesterday");
  const d = new Date(at);
  if (ago < 7) return t("last {day}", { day: d.toLocaleDateString(locale, { weekday: "long", timeZone: "Asia/Manila" }) });
  return t("on {day}", { day: d.toLocaleDateString(locale, { month: "long", day: "numeric", timeZone: "Asia/Manila" }) });
}
