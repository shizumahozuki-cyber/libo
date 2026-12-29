"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BackLink } from "@/components/BackLink";
import { Card } from "@/components/ui/Card";
import { CategoryIcon } from "@/components/ui/icons";
import { ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { useLang, useT } from "@/i18n";
import { api } from "@/lib/api";

interface Town { slug: string; name: string; total: number; stamps: { slug: string; name: string; icon: string; color: string; day: string }[] }

/** Every place leaves a stamp, pressed a little crooked like the real thing. */
export default function PassportPage() {
  const t = useT();
  const { locale } = useLang();
  const q = useQuery({ queryKey: ["passport"], queryFn: () => api<{ cities: Town[] }>("/api/passport") });
  const towns = q.data?.cities ?? [];
  const n = towns.reduce((s, c) => s + c.stamps.length, 0);
  const max = towns.reduce((s, c) => s + c.total, 0);
  const day = (d: string) => new Date(`${d}T12:00:00+08:00`).toLocaleDateString(locale, { month: "short", day: "numeric" });
  return (
    <div className="mx-auto max-w-2xl px-4 pb-6">
      <header className="pb-5 pt-5 pt-safe">
        <BackLink href="/profile" label={t("Profile")} />
        <h1 className="t-display mt-1">{t("LIBO Passport")}</h1>
        <p className="mt-1.5 text-ink-soft">{q.data ? t("{n} of {max} places stamped", { n, max }) : "\u00a0"}</p>
      </header>
      {q.isPending ? <Skeleton className="h-60" /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : (
        <div className="space-y-4">
          {towns.map((c) => {
            const missing = c.total - c.stamps.length;
            return (
              <Card key={c.slug} className="p-5">
                <div className="flex items-baseline justify-between"><h2 className="t-heading">{c.name}</h2><p className="font-semibold tabular-nums text-ink-soft">{t("{n} of {max}", { n: c.stamps.length, max: c.total })}</p></div>
                <ul className="mt-4 grid grid-cols-3 gap-x-2 gap-y-5 sm:grid-cols-5">
                  {c.stamps.map((s, i) => (
                    <li key={s.slug}>
                      <Link href={`/place/${s.slug}`} className="flex flex-col items-center text-center">
                        <span className="flex size-22 flex-col items-center justify-center rounded-full border-[3px] outline-2 -outline-offset-[8px] outline-dashed" style={{ color: s.color, borderColor: s.color, outlineColor: s.color, background: `color-mix(in srgb, ${s.color} 9%, white)`, transform: `rotate(${((i * 37 + c.slug.length * 11) % 23) - 11}deg)` }}><CategoryIcon name={s.icon} className="size-7" /><span className="mt-0.5 text-xs font-bold" style={{ color: `color-mix(in srgb, ${s.color} 58%, #291d25)` }}>{day(s.day)}</span></span>
                        <span className="mt-2 text-sm font-semibold leading-tight">{s.name}</span>
                      </Link>
                    </li>
                  ))}
                  {Array.from({ length: Math.min(missing, c.stamps.length ? 3 : 1) }, (_, i) => <li key={i} className="flex flex-col items-center" aria-hidden><span className="flex size-22 items-center justify-center rounded-full border-[3px] border-dashed border-ink/15 font-display text-2xl font-semibold text-ink/25">?</span></li>)}
                </ul>
                {missing > 0 && <p className="mt-4 text-[15px] text-ink-soft">{t(missing === 1 ? "{n} more place to find in {town}." : "{n} more places to find in {town}.", { n: missing, town: c.name })}</p>}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
