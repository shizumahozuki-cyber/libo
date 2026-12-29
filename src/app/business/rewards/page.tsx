"use client";
import { useState } from "react";
import { Gift } from "lucide-react";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { useManage } from "@/features/business/useManage";
import { useBizMutation, api } from "@/features/business/useBizMutation";
import type { ManageDTO } from "@/features/business/types";
import { Card, SectionHeader } from "@/components/ui/Card";
import { Field, TextArea, Select } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";

export default function RewardsAdmin() {
  return <NeedsBusiness>{(b) => <Loader id={b.id} />}</NeedsBusiness>;
}
function Loader({ id }: { id: string }) {
  const m = useManage(id);
  return m.data ? <Inner b={m.data} /> : <Skeleton className="h-96" />;
}

function Inner({ b }: { b: ManageDTO }) {
  const kin = b.kinSpecies[0];
  const [f, setF] = useState({ title: "", description: "", terms: "One per explorer. Not combinable with other promos.", type: kin ? "kin_level" : "visits", n: kin ? kin.maxLevel : 3, inventory: "100", validityDays: "30" });
  const create = useBizMutation(b.id, () => api(`/api/businesses/${b.id}/rewards`, {
    body: { title: f.title, description: f.description, terms: f.terms, requirement: f.type === "kin_level" ? { type: "kin_level", level: f.n } : { type: "visits", count: f.n }, inventory: f.inventory ? Number(f.inventory) : null, validityDays: f.validityDays ? Number(f.validityDays) : null, expiresAt: null },
  }), "Reward created");
  const toggle = useBizMutation(b.id, (v: { id: string; isActive: boolean }) => api(`/api/businesses/${b.id}/rewards/${v.id}`, { method: "PATCH", body: { isActive: v.isActive } }), "Reward updated");
  return (
    <div className="space-y-6">
      <h1 className="t-display">Rewards</h1>
      <div className="space-y-3">
        {b.rewards.map((r) => (
          <Card key={r.id} className="flex flex-wrap items-center gap-3 p-4">
            <span className="flex size-11 items-center justify-center rounded-xl bg-orange-soft text-coral"><Gift className="size-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{r.title} {!r.isActive && <Pill tone="dark">Paused</Pill>} {r.resetsKin && <Pill tone="teal">Kin journey</Pill>}</p>
              <p className="t-caption">{r.requirement.type === "kin_level" ? `Kin level ${r.requirement.level}` : `${r.requirement.count} visits`} · {r.redeemedCount}{r.inventory ? ` / ${r.inventory}` : ""} redeemed</p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => toggle.mutate({ id: r.id, isActive: !r.isActive })}>{r.isActive ? "Pause" : "Activate"}</Button>
          </Card>
        ))}
        {!b.rewards.length && <p className="t-caption">No rewards yet — create your first below.</p>}
      </div>
      <Card className="space-y-4 p-5">
        <SectionHeader title="Create a reward" subtitle="Rewards unlock automatically when explorers meet the requirement. Redemption is verified by your staff." />
        <Field label="Title" value={f.title} placeholder="Free Medium Coffee" maxLength={60} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <TextArea label="Description" value={f.description} maxLength={300} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Requirement" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value, n: e.target.value === "kin_level" ? (kin?.maxLevel ?? 10) : 3 })}>
            {kin && <option value="kin_level">Kin level</option>}<option value="visits">Number of visits</option>
          </Select>
          <Field label={f.type === "kin_level" ? "Kin level" : "Visits"} type="number" min={1} max={f.type === "kin_level" ? kin?.maxLevel : 100} value={f.n} onChange={(e) => setF({ ...f, n: Number(e.target.value) })} hint={f.type === "kin_level" && kin && f.n >= kin.maxLevel ? "Max-level rewards reset the Kin so explorers can earn it again." : undefined} />
          <Field label="Redemption limit (total)" type="number" min={1} value={f.inventory} onChange={(e) => setF({ ...f, inventory: e.target.value })} hint="Leave empty for unlimited" />
          <Field label="Valid for (days after unlock)" type="number" min={1} value={f.validityDays} onChange={(e) => setF({ ...f, validityDays: e.target.value })} />
        </div>
        <TextArea label="Terms" value={f.terms} maxLength={500} onChange={(e) => setF({ ...f, terms: e.target.value })} />
        <Button onClick={() => create.mutate(undefined)} loading={create.isPending} disabled={f.title.length < 3 || f.description.length < 5}>Create reward</Button>
      </Card>
    </div>
  );
}
