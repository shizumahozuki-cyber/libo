"use client";
import { useState } from "react";
import { Pause, Play, Plus } from "lucide-react";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { useManage } from "@/features/business/useManage";
import { useBizMutation, api } from "@/features/business/useBizMutation";
import { costOf, emptyReward, RewardForm, spendOf, visitsOf, type RewardDraft } from "@/features/business/RewardForm";
import { CostLine, RewardMeter, visitsFor } from "@/features/business/RewardMeter";
import type { ManageDTO } from "@/features/business/types";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useT } from "@/i18n";

export default function RewardsAdmin() {
  return <NeedsBusiness>{(b) => <Loader id={b.id} />}</NeedsBusiness>;
}
function Loader({ id }: { id: string }) {
  const m = useManage(id);
  return m.data ? <Inner b={m.data} /> : <Skeleton className="h-96" />;
}

function Inner({ b }: { b: ManageDTO }) {
  const t = useT();
  const kin = b.kinSpecies[0];
  const last = kin?.evolutions.at(-1);
  const blank = (): RewardDraft => ({ ...emptyReward(t, b.category.slug, Boolean(kin) && !b.rewards.some((r) => r.resetsKin && r.isActive)), spend: b.avgSpendCents ? String(b.avgSpendCents / 100) : "" });
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(blank);
  const visits = visitsOf(draft, kin?.maxLevel);
  const create = useBizMutation(b.id, async () => {
    const byKin = draft.after === "kin" && kin;
    await api(`/api/businesses/${b.id}/rewards`, {
      body: {
        title: draft.title.trim(),
        description: byKin ? `Raise ${kin.name} to its last form at ${b.name}. That takes about ${visits} visits.` : `Yours after ${visits} visit${visits === 1 ? "" : "s"} to ${b.name}.`,
        terms: "One each time you earn it. Show the code at the counter.",
        requirement: byKin ? { type: "kin_level", level: kin.maxLevel } : { type: "visits", count: visits },
        inventory: draft.limit, costCents: costOf(draft), validityDays: 30, expiresAt: null,
      },
    });
    if (spendOf(draft) && spendOf(draft) !== b.avgSpendCents) await api(`/api/businesses/${b.id}`, { method: "PATCH", body: { avgSpendCents: spendOf(draft) } });
    setOpen(false);
  }, t("Reward added"));
  const toggle = useBizMutation(b.id, (v: { id: string; isActive: boolean }) => api(`/api/businesses/${b.id}/rewards/${v.id}`, { method: "PATCH", body: { isActive: v.isActive } }), t("Saved"));

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="t-display">{t("Rewards")}</h1>
      <p className="t-body mt-1 text-ink-soft">{t("You decide what, how often and how many. Nobody gets one without really coming in.")}</p>
      <div className="mt-5 space-y-4">
        {b.rewards.map((r) => (
          <Card key={r.id} className={r.isActive ? "p-5" : "bg-white/60 p-5"}>
            <RewardMeter reward={r} />
            {r.costCents !== null && b.avgSpendCents !== null && r.isActive && <div className="mt-4"><CostLine visits={visitsFor(r)} costCents={r.costCents} spendCents={b.avgSpendCents} /></div>}
            <Button className="mt-4" size="md" variant="secondary" block loading={toggle.isPending && toggle.variables?.id === r.id} onClick={() => toggle.mutate({ id: r.id, isActive: !r.isActive })} icon={r.isActive ? <Pause className="size-5" aria-hidden /> : <Play className="size-5" aria-hidden />}>
              {r.isActive ? t("Pause this reward") : t("Paused. Start it again")}
            </Button>
          </Card>
        ))}
        {!b.rewards.length && <Card className="p-5"><p className="t-body text-ink-soft">{t("Nothing yet. A small reward gives people a reason to choose you.")}</p></Card>}
        <Button size="lg" block icon={<Plus className="size-5" aria-hidden />} onClick={() => { setDraft(blank()); setOpen(true); }}>{t("Add a reward")}</Button>
      </div>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={t("Add a reward")} className="bg-cream">
        <form className="px-5 pb-6" onSubmit={(e) => { e.preventDefault(); create.mutate(undefined); }}>
          <h2 className="t-heading mb-5">{t("Add a reward")}</h2>
          <RewardForm value={draft} onChange={setDraft} category={b.category.slug} kin={kin && last ? { name: kin.name, artworkKey: last.artworkKey, maxLevel: kin.maxLevel } : null} />
          <Button type="submit" className="mt-7" size="lg" block loading={create.isPending} disabled={draft.title.trim().length < 3}>{t("Add it")}</Button>
        </form>
      </BottomSheet>
    </div>
  );
}
