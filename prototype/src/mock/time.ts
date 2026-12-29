/**
 * The demo world was captured on one particular day. Without help it would slowly go stale:
 * "tonight's" event would be last month's and Jade's streak would be broken. So every captured
 * date slides forward by whole days, and the demo always opens as if it was set up yesterday.
 */
const DAY = 86_400_000;
const PH_OFFSET = 8 * 3_600_000; // the Philippines has no daylight saving time

export const localDay = (t: number) => Math.floor((t + PH_OFFSET) / DAY);

const MOMENT = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/;
const DATE = /^\d{4}-\d\d-\d\d$/;
/** Real calendar windows (a Christmas Kin is only for Christmas) must not move. */
const FIXED = new Set(["availableFrom", "availableTo"]);

export function slide<T>(value: T, days: number, key = ""): T {
  if (!days || value === null || value === undefined || FIXED.has(key)) return value;
  if (typeof value === "string") {
    if (MOMENT.test(value)) return new Date(Date.parse(value) + days * DAY).toISOString() as T;
    if (DATE.test(value)) return new Date(Date.parse(`${value}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10) as T;
    return value;
  }
  if (Array.isArray(value)) return value.map((v) => slide(v, days, key)) as T;
  if (typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, slide(v, days, k)])) as T;
  return value;
}

/** Moves an event to the first matching weekday from today on, keeping its hours. */
export function onNextWeekday<E extends { startsAt: string; endsAt: string }>(e: E, weekday: number, now = Date.now()): E {
  const start = Date.parse(e.startsAt);
  const today = localDay(now);
  const day = today + ((weekday - (((today + 4) % 7) + 7)) % 7 + 7) % 7; // day 0 was a Thursday
  const moved = start + (day - localDay(start)) * DAY;
  return { ...e, startsAt: new Date(moved).toISOString(), endsAt: new Date(moved + Date.parse(e.endsAt) - start).toISOString() };
}
