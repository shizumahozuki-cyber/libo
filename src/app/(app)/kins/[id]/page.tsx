"use client";
import Link from "next/link";
import { use } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Gift, Lock, MapPin, Star, Trophy } from "lucide-react";
import { useKin } from "@/hooks/queries";
import { KinArt } from "@/features/kins/art/KinArt";
import { Card, SectionHeader } from "@/components/ui/Card";
import { RarityBadge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/Toast";
import { rarity } from "@/theme/tokens";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/cn";

export default function KinDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const q = useKin(id);
  const qc = useQueryClient();
  const activate = useMutation({
    mutationFn: () => api(`/api/kins/${id}/activate`, { method: "POST" }),
    onSuccess: () => {
      toast.success("New exploring buddy set!");
      for (const k of ["kin", "kins", "me"]) void qc.invalidateQueries({ queryKey: [k] });
    },
  });
  if (q.isPending) return <div className="p-4 pt-10"><Skeleton className="h-80" /></div>;
  if (q.isError || !q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} className="pt-20" />;
  const { species: s, progress: p, evolutionRecord, visits, rewards } = q.data;
  const t = rarity[s.rarity];
  const evo = s.evolutions.find((e) => e.stage === p.stage) ?? s.evolutions[0]!;
  const next = s.evolutions.find((e) => e.stage === p.stage + 1);
  return (
    <div className="mx-auto max-w-2xl pb-6">
      <div className="relative overflow-hidden px-4 pb-8 pt-4 pt-safe" style={{ background: `radial-gradient(circle at 50% 60%, ${t.soft} 0%, var(--color-cream) 70%)` }}>
        <Link href="/kins" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-soft"><ArrowLeft className="size-4" /> Collection</Link>
        <div className="mt-2 flex flex-col items-center text-center">
          <div className="relative">
            {t.glow && <div className="absolute inset-8 rounded-full blur-3xl" style={{ background: t.color, opacity: 0.35 }} aria-hidden />}
            <KinArt artworkKey={evo.artworkKey} size={260} float title={`${s.name}, ${evo.name}`} />
          </div>
          <RarityBadge rarity={s.rarity} />
          <h1 className="t-display mt-2">{s.name}</h1>
          <p className="font-display text-lg font-semibold text-ink-soft">{evo.name}</p>
          {s.business && <Link href={`/place/${s.business.slug}`} className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-orange-deep"><MapPin className="size-4" aria-hidden /> {s.business.name}</Link>}
        </div>
      </div>
      <div className="space-y-6 px-4">
        <Card className="-mt-4 p-4">
          <div className="mb-1.5 flex items-baseline justify-between">
            <span className="font-display text-xl font-semibold">Level {p.level}<span className="text-base text-ink-soft"> / {s.maxLevel}</span></span>
            <span className="text-sm font-semibold text-ink-soft">{p.status === "MAXED" ? "Max level!" : `${p.xpToNext} bond XP to next`}</span>
          </div>
          <ProgressBar value={p.ratio} tone={p.status === "MAXED" ? "yellow" : "teal"} height={12} label="Kin level" />
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
            <div className="rounded-2xl bg-cream py-2"><p className="font-display text-lg font-bold">{p.visits}</p><p className="text-[11px] font-semibold text-ink-soft">Visits this journey</p></div>
            <div className="rounded-2xl bg-cream py-2"><p className="font-display text-lg font-bold">{p.xp.toLocaleString()}</p><p className="text-[11px] font-semibold text-ink-soft">Bond XP</p></div>
            <div className="rounded-2xl bg-cream py-2"><p className="font-display text-lg font-bold">{p.cycle}</p><p className="text-[11px] font-semibold text-ink-soft">Journeys done</p></div>
          </div>
          {next && p.status !== "MAXED" && <p className="t-caption mt-3 text-center">Evolves into <b>???</b> at level {next.minLevel}</p>}
          {p.isActiveCompanion ? (
            <p className="mt-3 flex items-center justify-center gap-1.5 text-sm font-semibold text-teal-deep"><Star className="size-4 fill-teal" aria-hidden /> Your exploring buddy</p>
          ) : (
            <Button className="mt-3" variant="secondary" block loading={activate.isPending} onClick={() => activate.mutate()}>Make {s.name} my buddy</Button>
          )}
        </Card>

        <section>
          <SectionHeader title="Ability" />
          <Card className="p-4">
            <p className="font-display text-lg font-semibold">{s.ability.name}{s.ability.comingSoon && <span className="ml-2 text-xs font-medium text-ink-faint">coming soon</span>}</p>
            <p className="t-body text-ink-soft">{s.ability.description}</p>
            <p className="t-caption mt-2">Abilities work while this Kin is your buddy. Bonuses are capped daily to keep things fair.</p>
          </Card>
        </section>

        <section>
          <SectionHeader title="Evolution path" />
          <Card className="p-3">
            <ol className="flex items-stretch gap-2 overflow-x-auto scrollbar-none">
              {s.evolutions.map((e, i) => {
                const reached = p.stage >= e.stage;
                return (
                  <li key={e.stage} className="flex flex-1 items-center gap-2">
                    <div className={cn("flex min-w-24 flex-1 flex-col items-center rounded-2xl p-2 text-center", e.stage === p.stage ? "bg-teal-soft ring-2 ring-teal" : reached ? "bg-cream" : "bg-ink/[0.03]")}>
                      <div className="relative"><KinArt artworkKey={e.artworkKey} size={72} silhouette={!reached} />{!reached && <Lock className="absolute inset-0 m-auto size-5 text-ink/30" aria-hidden />}</div>
                      <p className="mt-1 text-xs font-semibold">{reached ? e.name : "???"}</p>
                      <p className="text-[11px] text-ink-soft">Lv {e.minLevel}</p>
                    </div>
                    {i < s.evolutions.length - 1 && <span className="text-ink-faint" aria-hidden>›</span>}
                  </li>
                );
              })}
            </ol>
          </Card>
        </section>

        <section>
          <SectionHeader title="Lore" />
          <Card className="p-4"><p className="t-body italic text-ink-soft">“{s.lore}”</p><p className="t-caption mt-2">Personality: {s.personality}</p></Card>
        </section>

        {rewards.length > 0 && (
          <section>
            <SectionHeader title="Kin rewards" />
            <div className="space-y-2.5">
              {rewards.map((r) => (
                <Card key={r.id} className="flex items-center gap-3 p-3.5">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-orange-soft text-coral"><Gift className="size-5" aria-hidden /></span>
                  <div className="flex-1"><p className="font-semibold">{r.title}</p><p className="t-caption">{r.requirement}{r.resetsKin ? " · completes the journey" : ""}</p></div>
                </Card>
              ))}
            </div>
          </section>
        )}

        <section>
          <SectionHeader title="Evolution Record" subtitle="Every completed journey with this Kin" />
          <Card className="p-4">
            {evolutionRecord.length ? (
              <ul className="space-y-2">
                {evolutionRecord.map((r) => (
                  <li key={r.cycle} className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-yellow text-dark"><Trophy className="size-5" aria-hidden /></span>
                    <div><p className="font-semibold">Journey #{r.cycle} complete</p><p className="t-caption">{r.visits} visits · {new Date(r.completedAt).toLocaleDateString("en-PH", { dateStyle: "medium" })}</p></div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="t-caption">Reach max level and redeem the Kin reward to complete your first journey. Your Kin then starts again from level 1 — and this record keeps every journey.</p>
            )}
          </Card>
        </section>

        <section>
          <SectionHeader title="Visit history" />
          <Card className="divide-y divide-line px-4">
            {visits.map((v) => (
              <div key={v.id} className="flex items-center justify-between py-3 text-sm">
                <span className="inline-flex items-center gap-2"><Check className="size-4 text-teal" aria-hidden /> {v.business.name}</span>
                <span className="text-ink-soft">{v.kinXp > 0 ? `+${v.kinXp} · ` : ""}{timeAgo(v.at)}</span>
              </div>
            ))}
            {visits.length === 0 && <p className="t-caption py-3">No visits yet.</p>}
          </Card>
        </section>
      </div>
    </div>
  );
}
