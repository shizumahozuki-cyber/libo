"use client";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Gift, Store } from "lucide-react";
import { motion } from "motion/react";
import type { QuestDTO } from "@/hooks/queries";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Button } from "@/components/ui/Button";
import { KinArt } from "@/features/kins/art/KinArt";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/Toast";
import { timeUntil } from "@/lib/format";
import { invalidateGameQueries } from "@/features/checkins/useCheckin";
import { useLang, useSay, useT } from "@/i18n";

interface Claimed { xp: number; levelAfter: number; levelBefore: number; kinGranted: string | null; rewardsUnlocked: { title: string }[] }

/** Collects one or several finished quests, then says everything that came of it in one message. */
export function useClaim() {
  const t = useT();
  const say = useSay();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const out: Claimed[] = [];
      for (const id of ids) out.push(await api<Claimed>(`/api/quests/${id}/claim`, { method: "POST" }));
      return out;
    },
    onSuccess: (list) => {
      const level = list.at(-1)!.levelAfter;
      const news = [t("+{n} XP", { n: list.reduce((s, r) => s + r.xp, 0).toLocaleString("en-PH") }), ...list.map((r) => r.kinGranted && t("{kin} joined you!", { kin: r.kinGranted })), ...list.flatMap((r) => r.rewardsUnlocked).map((x) => t("You can now use: {title}", { title: x.title })), level > list[0]!.levelBefore && t("You're level {n} now!", { n: level })];
      toast.success(news.filter(Boolean).join(" "));
    },
    onError: (e) => toast.error(say(e.message)),
    onSettled: () => invalidateGameQueries(qc),
  });
}

export function QuestCard({ q }: { q: QuestDTO }) {
  const t = useT();
  const say = useSay();
  const { lang } = useLang();
  const claim = useClaim();
  const done = q.status !== "IN_PROGRESS";
  const when = { DAILY: t("Today"), WEEKLY: t("This week"), MONTHLY: t("This month") }[q.type] ?? (q.endsAt && !done ? t("{time} left", { time: timeUntil(q.endsAt, undefined, lang) }) : null);
  const xp = <span className="rounded-chip bg-yellow-soft px-2.5 py-1 font-display text-[15px] font-semibold text-[#7a5200]">{t("+{n} XP", { n: q.reward.xp })}</span>;
  if (q.status === "COMPLETED")
    return (
      <motion.article layout="position" className="flex items-center gap-3 rounded-card bg-white p-4 shadow-card ring-[3px] ring-teal">
        {q.reward.kinArt && <KinArt artworkKey={q.reward.kinArt} size={64} title={q.reward.kinName ?? undefined} className="shrink-0" />}
        <div className="min-w-0 flex-1"><h3 className="font-display text-lg font-semibold leading-tight">{say(q.title)}</h3><p className="mb-2 mt-0.5 text-[15px] leading-snug text-ink-soft">{say(q.description)}</p>{xp}</div>
        <Button variant="teal" size="sm" loading={claim.isPending} onClick={() => claim.mutate([q.id])}>{q.reward.kinName ? t("Meet {kin}", { kin: q.reward.kinName }) : t("Take it")}</Button>
      </motion.article>
    );
  return (
    <motion.article layout="position" className="rounded-card bg-white p-4 shadow-card">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg font-semibold leading-tight">{say(q.title)}</h3>
          <p className="mt-0.5 text-[15px] leading-snug text-ink-soft">{say(q.description)}</p>
          {(when || q.business) && (
            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 text-sm font-semibold">
              {when && <span className="text-ink-soft">{when}</span>}
              {q.business && <Link href={`/place/${q.business.slug}`} className="-my-2 inline-flex min-h-11 items-center gap-1.5 text-orange-ink"><Store className="size-4" aria-hidden /> {q.business.name}</Link>}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-center gap-0.5">
          {q.reward.kinArt ? <KinArt artworkKey={q.reward.kinArt} size={58} silhouette={!done} title={done ? (q.reward.kinName ?? undefined) : t("A new Kin")} /> : q.reward.rewardTitle ? <span className="flex size-11 items-center justify-center rounded-xl bg-coral text-dark"><Gift className="size-5" aria-label={q.reward.rewardTitle} /></span> : null}
          {xp}
        </div>
      </div>
      {done ? (
        <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-ink"><Check className="size-4" strokeWidth={3} aria-hidden /> {t("Done")}</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {q.requirements.map((r) => (
            <li key={r.label} className="flex items-center gap-3">
              <ProgressBar className="flex-1" value={r.current / r.target} height={10} label={say(r.label)} />
              <span className="shrink-0 text-sm font-semibold tabular-nums">{t("{n} of {max}", { n: Math.min(r.current, r.target).toLocaleString("en-PH"), max: r.target.toLocaleString("en-PH") })}</span>
            </li>
          ))}
        </ul>
      )}
    </motion.article>
  );
}
