"use client";
import { useState } from "react";
import { Plus, ScrollText } from "lucide-react";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { useManage } from "@/features/business/useManage";
import { useBizMutation, api } from "@/features/business/useBizMutation";
import { Choice, Pills, Stepper } from "@/features/business/inputs";
import type { ManageDTO } from "@/features/business/types";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useLang, useT } from "@/i18n";

export default function QuestsAdmin() {
  return <NeedsBusiness>{(b) => <Loader id={b.id} />}</NeedsBusiness>;
}
function Loader({ id }: { id: string }) {
  const m = useManage(id);
  return m.data ? <Inner b={m.data} /> : <Skeleton className="h-96" />;
}

type Until = "month" | "fortnight" | "none";
/** The end of the chosen day in Manila, wherever the owner's phone thinks it is. */
function endOf(until: Until, now = new Date()): string | null {
  if (until === "none") return null;
  const local = new Date(now.getTime() + 8 * 3_600_000);
  const day = until === "month" ? Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + 1, 0) : Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + 14);
  return new Date(day + 86_400_000 - 60_000 - 8 * 3_600_000).toISOString();
}
/** LIBO sets the points so every café's quests are worth the same per visit. */
const xpFor = (visits: number) => Math.min(1000, Math.max(100, visits * 80));

function Inner({ b }: { b: ManageDTO }) {
  const t = useT();
  const { locale } = useLang();
  const [open, setOpen] = useState(false);
  const blank = { visits: 3, until: "month" as Until, rewardId: null as string | null, title: null as string | null };
  const [f, setF] = useState(blank);
  const suggested = t("{n} visits to {place}", { n: f.visits, place: b.name }).slice(0, 60);
  const title = f.title ?? suggested;
  const day = (iso: string) => new Date(iso).toLocaleDateString(locale, { month: "short", day: "numeric", timeZone: "Asia/Manila" });
  const create = useBizMutation(b.id, async () => {
    const endsAt = endOf(f.until);
    await api(`/api/businesses/${b.id}/quests`, { body: { title: title.trim(), description: `Visit ${b.name} ${f.visits} times${endsAt ? ` by ${new Date(endsAt).toLocaleDateString("en-PH", { month: "long", day: "numeric", timeZone: "Asia/Manila" })}` : ""}.`, visits: f.visits, rewardXp: xpFor(f.visits), rewardId: f.rewardId, endsAt } });
    setOpen(false);
  }, t("Quest added"));
  const gifts = b.rewards.filter((r) => r.isActive && !r.resetsKin);
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="t-display">{t("Quests")}</h1>
      <p className="t-body mt-1 text-ink-soft">{t("A small challenge gives people a reason to come back soon.")}</p>
      <div className="mt-5 space-y-3">
        {b.quests.map((q) => {
          const over = q.endsAt !== null && new Date(q.endsAt).getTime() < Date.now();
          const n = q.requirements[0]?.count ?? 1;
          return (
            <Card key={q.id} className="flex items-start gap-3 p-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-purple-soft text-purple-ink"><ScrollText className="size-5" aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-snug">{q.title}</p>
                <p className="t-caption mt-0.5">{t(n === 1 ? "{n} visit" : "{n} visits", { n })}{q.endsAt && <> · {over ? t("ended {day}", { day: day(q.endsAt) }) : t("until {day}", { day: day(q.endsAt) })}</>} · {t("gives {n} XP", { n: q.reward.xp ?? 0 })}</p>
              </div>
            </Card>
          );
        })}
        {!b.quests.length && <Card className="p-5"><p className="t-body text-ink-soft">{t("None yet. “Three visits this month” is a good one to start with.")}</p></Card>}
        <Button size="lg" block icon={<Plus className="size-5" aria-hidden />} onClick={() => { setF(blank); setOpen(true); }}>{t("Add a quest")}</Button>
      </div>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={t("Add a quest")} className="bg-cream">
        <form className="space-y-7 px-5 pb-6" onSubmit={(e) => { e.preventDefault(); create.mutate(undefined); }}>
          <h2 className="t-heading">{t("Add a quest")}</h2>
          <div className="flex items-center justify-between rounded-2xl bg-white py-3 pl-4 pr-3 shadow-soft"><span className="font-display text-lg font-semibold">{t("How many visits?")}</span><Stepper value={f.visits} min={2} max={10} onChange={(visits) => setF({ ...f, visits })} label={t("Visits")} /></div>
          <div><p className="mb-2 font-display text-lg font-semibold">{t("By when?")}</p><Pills label={t("By when?")} value={f.until} onChange={(until) => setF({ ...f, until })} options={[{ value: "month", label: t("This month") }, { value: "fortnight", label: t("Two weeks") }, { value: "none", label: t("No end") }]} /></div>
          <div>
            <p className="mb-2 font-display text-lg font-semibold">{t("What do they get?")}</p>
            <div className="space-y-2.5">
              <Choice on={f.rewardId === null} onClick={() => setF({ ...f, rewardId: null })} title={t("{n} XP in LIBO", { n: xpFor(f.visits) })} about={t("Costs you nothing")} />
              {gifts.map((r) => <Choice key={r.id} on={f.rewardId === r.id} onClick={() => setF({ ...f, rewardId: r.id })} title={r.title} about={t("Together with {n} XP", { n: xpFor(f.visits) })} />)}
            </div>
          </div>
          <Field label={t("Name of the quest")} value={title} maxLength={60} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <Button type="submit" size="lg" block loading={create.isPending} disabled={title.trim().length < 3}>{t("Add it")}</Button>
        </form>
      </BottomSheet>
    </div>
  );
}
