"use client";
import { chart } from "@/theme/tokens";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

/** Check-ins vs unique visitors (same unit, one axis). Colours: validated chart tokens. */
export function AnalyticsChart({ series, height = 240 }: { series: { date: string; checkins: number; unique: number }[]; height?: number }) {
  const fmt = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-PH", { month: "short", day: "numeric" });
  return (
    <div>
      <div className="mb-2 flex gap-4 text-xs font-semibold text-ink-soft" aria-hidden>
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-[var(--color-chart-1)]" /> Check-ins</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-[var(--color-chart-2)]" /> Unique visitors</span>
      </div>
      <div style={{ height }} role="img" aria-label={`Daily check-ins and unique visitors over ${series.length} days`}>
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
              formatter={(v, name) => [v, name === "checkins" ? "Check-ins" : "Unique visitors"]}
            />
            <Area type="monotoneX" dataKey="unique" stroke={chart.series2} strokeWidth={2} fill="none" activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }} animationDuration={600} />
            <Area type="monotoneX" dataKey="checkins" stroke={chart.series1} strokeWidth={2} fill="url(#fill1)" activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }} animationDuration={600} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function StatTile({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-card bg-white p-4 shadow-card">
      <p className="text-sm font-semibold text-ink-soft">{label}</p>
      <p className="mt-1 font-display text-3xl font-bold">{typeof value === "number" ? value.toLocaleString() : value}</p>
      {hint && <p className="t-caption mt-0.5">{hint}</p>}
    </div>
  );
}
