"use client";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Stamp } from "lucide-react";
import { api } from "@/lib/api";
import { BackLink } from "@/components/BackLink";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";

interface City { slug: string; name: string; visited: number; total: number; available: number; neighborhoods: { slug: string; name: string; visited: number; total: number }[] }

export default function PassportPage() {
  const q = useQuery({ queryKey: ["passport"], queryFn: () => api<{ cities: City[] }>("/api/passport") });
  return (
    <div className="mx-auto max-w-2xl px-4">
      <header className="pb-4 pt-5 pt-safe">
        <BackLink href="/profile" label="Profile" />
        <div className="mt-3 overflow-hidden rounded-card bg-purple p-5 text-white shadow-[0_4px_0_#6a4fe0]">
          <p className="t-badge text-white/80">Republika ng Pilipinas · Explorer</p>
          <h1 className="t-display mt-1">LIBO Passport</h1>
          <p className="mt-1 text-white/85">Collect a stamp for every place you discover. Complete an area to earn badges, Kins and special titles.</p>
        </div>
      </header>
      {q.isPending ? <Skeleton className="h-60" /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : (
        <div className="space-y-3 pb-6">
          {q.data!.cities.map((c) => (
            <Card key={c.slug} className="p-4">
              <div className="flex items-end justify-between">
                <h2 className="font-display text-2xl font-bold uppercase tracking-wide">{c.name}</h2>
                <p className="font-display text-xl font-semibold"><span className="text-purple-ink">{c.visited}</span><span className="text-ink-faint"> / {c.total}</span></p>
              </div>
              <ProgressBar className="mt-2" value={c.visited / Math.max(1, c.total)} tone="purple" label={`${c.name} passport progress`} />
              <p className="t-caption mt-1.5">{c.available} places on LIBO so far — more joining every week.</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {c.neighborhoods.map((n) => (
                  <li key={n.slug} className={`inline-flex items-center gap-1.5 rounded-chip px-3 py-1.5 text-xs font-semibold ${n.visited >= n.total ? "bg-purple text-white" : n.visited ? "bg-purple-soft text-purple-ink" : "bg-cream text-ink-soft"}`}>
                    {n.visited >= n.total ? <Stamp className="size-3.5" aria-hidden /> : <MapPin className="size-3.5" aria-hidden />} {n.name} {n.visited}/{n.total}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
