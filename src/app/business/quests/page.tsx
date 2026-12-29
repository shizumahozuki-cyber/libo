"use client";
import { useState } from "react";
import { ScrollText } from "lucide-react";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { useManage } from "@/features/business/useManage";
import { useBizMutation, api } from "@/features/business/useBizMutation";
import type { ManageDTO } from "@/features/business/types";
import { Card, SectionHeader } from "@/components/ui/Card";
import { Field, TextArea, Select } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

export default function QuestsAdmin() {
  return <NeedsBusiness>{(b) => <Loader id={b.id} />}</NeedsBusiness>;
}
function Loader({ id }: { id: string }) {
  const m = useManage(id);
  return m.data ? <Inner b={m.data} /> : <Skeleton className="h-96" />;
}
function Inner({ b }: { b: ManageDTO }) {
  const [f, setF] = useState({ title: "", description: "", visits: 3, rewardXp: 250, rewardId: "", endsAt: "" });
  const create = useBizMutation(b.id, () => api(`/api/businesses/${b.id}/quests`, { body: { title: f.title, description: f.description, visits: f.visits, rewardXp: f.rewardXp, rewardId: f.rewardId || null, endsAt: f.endsAt ? new Date(`${f.endsAt}T23:59:00+08:00`).toISOString() : null } }), "Quest created");
  return (
    <div className="space-y-6">
      <h1 className="t-display">Quests</h1>
      <div className="space-y-3">
        {b.quests.map((q) => (
          <Card key={q.id} className="flex items-center gap-3 p-4">
            <span className="flex size-11 items-center justify-center rounded-xl bg-purple-soft text-purple"><ScrollText className="size-5" /></span>
            <div className="flex-1"><p className="font-semibold">{q.title}</p><p className="t-caption">{q.description}{q.endsAt ? ` · ends ${new Date(q.endsAt).toLocaleDateString("en-PH")}` : ""}</p></div>
            <span className="font-display font-bold text-[#8a5d00]">+{q.reward.xp ?? 0} XP</span>
          </Card>
        ))}
      </div>
      <Card className="space-y-4 p-5">
        <SectionHeader title="Create a quest" subtitle="e.g. “Visit us 3 times this month” — progress counts verified, XP-earning visits only." />
        <Field label="Title" value={f.title} maxLength={60} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <TextArea label="Description" value={f.description} maxLength={300} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Visits required" type="number" min={1} max={30} value={f.visits} onChange={(e) => setF({ ...f, visits: Number(e.target.value) })} />
          <Field label="XP reward" type="number" min={0} max={1000} value={f.rewardXp} onChange={(e) => setF({ ...f, rewardXp: Number(e.target.value) })} />
          <Select label="Also grant reward (optional)" value={f.rewardId} onChange={(e) => setF({ ...f, rewardId: e.target.value })}><option value="">None</option>{b.rewards.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</Select>
          <Field label="Ends on (optional)" type="date" value={f.endsAt} onChange={(e) => setF({ ...f, endsAt: e.target.value })} />
        </div>
        <Button onClick={() => create.mutate(undefined)} loading={create.isPending} disabled={f.title.length < 3 || f.description.length < 5}>Create quest</Button>
      </Card>
    </div>
  );
}
