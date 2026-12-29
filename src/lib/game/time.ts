/** Timezone-aware calendar helpers (default Asia/Manila). Pure; no Date mutation. */

function parts(date: Date, timeZone: string) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const map: Record<string, string> = {};
  for (const p of fmt.formatToParts(date)) map[p.type] = p.value;
  return map;
}

/** "YYYY-MM-DD" in the given zone. */
export function localDateKey(date: Date, timeZone: string): string {
  const p = parts(date, timeZone);
  return `${p.year}-${p.month}-${p.day}`;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** 0 = Sunday … 6 = Saturday, in the given zone. */
export function localDayOfWeek(date: Date, timeZone: string): number {
  return WEEKDAYS.indexOf(parts(date, timeZone).weekday ?? "Sun");
}

/** Minutes since local midnight. */
export function localMinuteOfDay(date: Date, timeZone: string): number {
  const p = parts(date, timeZone);
  return Number(p.hour) * 60 + Number(p.minute);
}

/** Whole days between two "YYYY-MM-DD" keys (b - a). */
export function daysBetween(a: string, b: string): number {
  const ta = Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10));
  const tb = Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10));
  return Math.round((tb - ta) / 86_400_000);
}

/** ISO-8601 week key, e.g. "2026-W48". */
export function isoWeekKey(date: Date, timeZone: string): string {
  const key = localDateKey(date, timeZone);
  const d = new Date(Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10)));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - yearStart) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function monthKey(date: Date, timeZone: string): string {
  return localDateKey(date, timeZone).slice(0, 7);
}

/** UTC instant of local midnight for the given date in a fixed-offset zone. Manila has no DST. */
export function startOfLocalDay(date: Date, timeZone: string): Date {
  const key = localDateKey(date, timeZone);
  const minutes = localMinuteOfDay(date, timeZone);
  const approx = new Date(date.getTime() - minutes * 60_000 - date.getUTCSeconds() * 1000 - date.getUTCMilliseconds());
  // Guard: ensure we landed on the same local date at 00:00.
  return localDateKey(approx, timeZone) === key ? approx : new Date(approx.getTime() + 60_000);
}
