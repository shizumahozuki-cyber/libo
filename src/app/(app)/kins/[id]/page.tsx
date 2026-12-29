"use client";
import Link from "next/link";
import { use } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Gift, MapPin, Star, Trophy } from "lucide-react";
import { useKin, useMeta } from "@/hooks/queries";
import { KinHome } from "@/features/kins/care/KinHome";
import { EvolutionRow } from "@/features/kins/KinForms";
import { growthLine } from "@/features/kins/growth";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { toast } from "@/components/ui/Toast";
import { api } from "@/lib/api";
import { useLang, useSay, useT } from "@/i18n";
import { rarity } from "@/theme/tokens";

export default function KinDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const t = useT();
  const say = useSay();
  const { locale } = useLang();
  const { id } = use(params);
  const q = useKin(id);
  const meta = useMeta();
  const qc = useQueryClient();
  const activate = useMutation({
    mutationFn: () => api(`/api/kins/${id}/activate`, { method: "POST" }),
    onSuccess: () => {
      toast.success(t("Coming along!"));
      for (const k of ["kin", "kins", "me"]) void qc.invalidateQueries({ queryKey: [k] });
    },
    onError: (e) => toast.error(say(e.message)),
  });
  if (q.isPending) return <div className="p-4 pt-10"><Skeleton className="h-[30rem]" /></div>;
  if (q.isError || !q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} className="pt-20" />;
  const { species: s, progress: p, evolutionRecord, visits, rewards } = q.data;
  const evo = s.evolutions.find((e) => e.stage === p.stage) ?? s.evolutions[0]!;
  const day = (iso: string) => new Date(iso).toLocaleDateString(locale, { month: "long", day: "numeric", timeZone: "Asia/Manila" });
  return (
    <div className="mx-auto max-w-2xl pb-6 sm:pt-4">
      <KinHome detail={q.data} artworkKey={evo.artworkKey} rug={s.rarity === "COMMON" ? "#FF9F6E" : rarity[s.rarity].color} kite={meta.data?.season?.theme === "amihan"}>
        <div className="absolute inset-x-0 top-0 z-10 flex items-start gap-3 px-4 pt-4">
          <Link href="/kins" aria-label={t("All my Kins")} className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white shadow-soft"><ArrowLeft className="size-5" aria-hidden /></Link>
          <div className="min-w-0 flex-1"><h1 className="t-heading leading-tight">{s.name}</h1><p className="truncate text-sm font-semibold text-ink-soft">{evo.name}</p></div>
        </div>
      </KinHome>

      <div className="space-y-4 px-4 pt-5">
        <Card className="p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold">{t("Level {n} of {max}", { n: p.level, max: s.maxLevel })}</h2>
            {p.cycle > 0 && <span className="shrink-0 text-sm font-semibold text-ink-soft">{t("Journey {n}", { n: p.cycle + 1 })}</span>}
          </div>
          <p className="mt-0.5 font-semibold text-ink-soft">{growthLine(t, s, p, rewards.length > 0)}</p>
          <ProgressBar className="mt-3" value={p.status === "MAXED" ? 1 : p.ratio} tone={p.status === "MAXED" ? "yellow" : "teal"} height={12} label={t("Kin level")} />
          <div className="mt-4"><EvolutionRow evolutions={s.evolutions} stage={p.stage} /></div>
          {s.business ? (
            <Link href={`/place/${s.business.slug}`} className="mt-3 flex min-h-11 items-center justify-center gap-1.5 font-semibold text-orange-ink"><MapPin className="size-4.5" aria-hidden /> {t("Lives at {place}", { place: s.business.name })}</Link>
          ) : (
            <p className="t-caption mt-3 text-center">{t("Has no home of its own. Take it along and it grows with every visit, anywhere.")}</p>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="t-subheading">{p.isActiveCompanion ? t("{kin} is with you", { kin: s.name }) : t("Take {kin} along?", { kin: s.name })}</h2>
          <p className="mt-1"><b>{s.ability.name}.</b> {say(s.ability.description)}</p>
          {p.isActiveCompanion ? <p className="mt-3 flex items-center gap-1.5 font-semibold text-teal-ink"><Star className="size-5 fill-teal text-teal" aria-hidden /> {t("Works on every visit while it's with you.")}</p> : <Button className="mt-4" variant="secondary" block loading={activate.isPending} onClick={() => activate.mutate()}>{t("Take it along")}</Button>}
        </Card>

        {rewards.length > 0 && (
          <Card className="p-5">
            <h2 className="t-subheading">{t("What it earns you")}</h2>
            <ul className="mt-2">
              {rewards.map((r) => <li key={r.id} className="flex items-center gap-3 border-t border-line py-3 first:border-0"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-coral text-dark"><Gift className="size-5" aria-hidden /></span><div className="min-w-0"><p className="font-semibold leading-snug">{r.title}</p><p className="t-caption">{say(r.requirement)}</p></div></li>)}
            </ul>
          </Card>
        )}

        <Card className="p-5">
          <h2 className="t-subheading">{t("Its story")}</h2>
          <p className="mt-2 leading-relaxed">{say(s.lore)}</p>
          <p className="mt-2 text-ink-soft">{say(s.personality)}</p>
        </Card>

        {(evolutionRecord.length > 0 || s.business) && (
          <Card className="p-5">
            <h2 className="t-subheading">{t("Your journeys together")}</h2>
            {evolutionRecord.length ? (
              <ul className="mt-2">{evolutionRecord.map((r) => <li key={r.cycle} className="flex items-center gap-3 border-t border-line py-3 first:border-0"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-yellow"><Trophy className="size-5" aria-hidden /></span><div><p className="font-semibold">{t("Journey {n} finished", { n: r.cycle })}</p><p className="t-caption">{t(r.visits === 1 ? "{n} visit" : "{n} visits", { n: r.visits })}, {day(r.completedAt)}</p></div></li>)}</ul>
            ) : <p className="mt-2 text-ink-soft">{t("When it's fully grown and you use your reward, it becomes little again. Every finished journey is kept here.")}</p>}
          </Card>
        )}

        {visits.length > 0 && (
          <Card className="p-5">
            <h2 className="t-subheading">{t("Your visits")}</h2>
            <ul className="mt-1">{visits.slice(0, 6).map((v) => <li key={v.id} className="flex items-center justify-between gap-3 border-t border-line py-2.5 first:border-0"><span className="inline-flex min-w-0 items-center gap-2"><Check className="size-4 shrink-0 text-teal-ink" strokeWidth={3} aria-hidden /><span className="truncate">{v.business.name}</span></span><span className="shrink-0 text-sm text-ink-soft">{day(v.at)}</span></li>)}</ul>
          </Card>
        )}
      </div>
    </div>
  );
}
