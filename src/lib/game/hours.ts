import { localDayOfWeek, localMinuteOfDay } from "./time";

export interface HoursRow {
  dayOfWeek: number;
  openMin: number;
  /** may exceed 1440 for past-midnight closing */
  closeMin: number;
}

export function isOpenAt(hours: HoursRow[], date: Date, timeZone: string): boolean {
  const dow = localDayOfWeek(date, timeZone);
  const minute = localMinuteOfDay(date, timeZone);
  const prev = (dow + 6) % 7;
  return hours.some(
    (h) =>
      (h.dayOfWeek === dow && minute >= h.openMin && minute < h.closeMin) ||
      // spill-over from yesterday's late close
      (h.dayOfWeek === prev && h.closeMin > 1440 && minute < h.closeMin - 1440),
  );
}

export function formatMinutes(min: number): string {
  const m = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return mm === 0 ? `${h12} ${suffix}` : `${h12}:${String(mm).padStart(2, "0")} ${suffix}`;
}

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
