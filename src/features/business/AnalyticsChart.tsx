"use client";
import { chart } from "@/theme/tokens";
import type { Analytics } from "./types";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useLang, useT } from "@/i18n";

/** Check-ins and how many of them were new faces (same unit, one axis). Colours: validated chart tokens. */
export function AnalyticsChart({ series: days, height = 240 }: { series: Analytics["series"]; height?: number }) {
  const t = useT();
  // Today isn't over: until someone comes in, leave it out, or every line would seem to crash to zero.
  const series = days.at(-1)?.checkins === 0 ? days.slice(0, -1) : days;
  const { locale } = useLang();
  const fmt = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString(locale, { month: "short", day: "numeric" });
  return (
    <div>
      <div className="mb-2 flex gap-4 text-xs font-semibold text-ink-soft" aria-hidden>
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-[var(--color-chart-1)]" /> {t("Check-ins")}</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-[var(--color-chart-2)]" /> {t("New faces")}</span>
      </div>
      <div style={{ height }} role="img" aria-label={t("Check-ins and new faces per day, over {n} days", { n: series.length })}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="fill1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={chart.series1} stopOpacity={0.22} /><stop offset="1" stopColor={chart.series1} stopOpacity={0} /></linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={chart.grid} />
            <XAxis dataKey="date" tickFormatter={fmt} tick={{ fontSize: 11, fill: chart.axis }} axisLine={false} tickLine={false} minTickGap={24} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: chart.axis }} axisLine={false} tickLine={false} />
            <Tooltip
              cursor={{ stroke: chart.cursor, strokeDasharray: "3 3" }}
              contentStyle={{ borderRadius: 14, border: "none", boxShadow: "var(--shadow-lift)", fontSize: 13 }}
              labelFormatter={(l) => fmt(String(l))}
              formatter={(v, name) => [v, t(name === "checkins" ? "Check-ins" : "New faces")]}
            />
            <Area type="monotoneX" dataKey="checkins" stroke={chart.series1} strokeWidth={2} fill="url(#fill1)" activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }} animationDuration={600} />
            <Area type="monotoneX" dataKey="fresh" stroke={chart.series2} strokeWidth={2} fill="none" activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }} animationDuration={600} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
