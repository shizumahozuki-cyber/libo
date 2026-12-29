"use client";
import { useState } from "react";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { useManage } from "@/features/business/useManage";
import { useBizMutation, api } from "@/features/business/useBizMutation";
import type { ManageDTO } from "@/features/business/types";
import { KIN_TEMPLATES } from "@/lib/kin-templates";
import { KinArt } from "@/features/kins/art/KinArt";
import { Card, SectionHeader } from "@/components/ui/Card";
import { Field, TextArea } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { RarityBadge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import type { RarityDTO } from "@/types/dto";
import { cn } from "@/lib/cn";

export default function KinPage() {
  return <NeedsBusiness>{(b) => <Loader id={b.id} />}</NeedsBusiness>;
}
function Loader({ id }: { id: string }) {
  const m = useManage(id);
  return m.data ? <Editor b={m.data} /> : <Skeleton className="h-96" />;
}

/** MVP Kin creator: pick a pre-balanced template and personalise it. Rarity is set by LIBO. */
function Editor({ b }: { b: ManageDTO }) {
  const current = b.kinSpecies[0];
  const [key, setKey] = useState(current?.templateKey ?? "brew");
  const t = KIN_TEMPLATES.find((x) => x.key === key) ?? KIN_TEMPLATES[0]!;
  const [name, setName] = useState(current?.name ?? t.defaultName);
  const [personality, setPersonality] = useState(current?.personality ?? t.personality);
  const [lore, setLore] = useState(current?.lore ?? `Lives at ${b.name} and greets every explorer who walks in.`);
  const locked = Boolean(current && current._count.userKins > 0);
  const save = useBizMutation(b.id, () => api(`/api/businesses/${b.id}/kin`, { method: "PUT", body: { templateKey: key, name, personality, lore } }), "Kin saved");
  return (
    <div className="space-y-6">
      <div><h1 className="t-display">Your Kin</h1><p className="t-body text-ink-soft">The collectible companion explorers meet at {b.name}.</p></div>
      {current && <Card className="flex items-center gap-4 p-4"><KinArt artworkKey={current.evolutions.at(-1)?.artworkKey ?? "bigbrew-1"} size={90} /><div><p className="font-display text-xl font-semibold">{current.name}</p><RarityBadge rarity={current.rarity as RarityDTO} /><p className="t-caption mt-1">{current._count.userKins} explorers collected · max level {current.maxLevel}</p></div></Card>}
      <Card className="p-5">
        <SectionHeader title="Template" subtitle={locked ? "Locked: explorers already collected your Kin. You can still rename it." : "Each template has balanced abilities and three evolution stages."} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {KIN_TEMPLATES.map((x) => (
            <button key={x.key} disabled={locked && x.key !== current?.templateKey} aria-pressed={key === x.key} onClick={() => { setKey(x.key); if (!current) { setName(x.defaultName); setPersonality(x.personality); } }} className={cn("rounded-2xl border-2 bg-white p-2 text-center disabled:opacity-40", key === x.key ? "border-orange bg-orange-soft" : "border-line")}>
              <KinArt artworkKey={`${x.art}-2`} size={80} className="mx-auto" />
              <p className="text-sm font-semibold">{x.label}</p>
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-2xl bg-cream p-3"><p className="font-semibold">{t.ability.name}</p><p className="t-caption">{t.ability.description}</p></div>
        <div className="mt-4 flex gap-2 overflow-x-auto">{t.stages.map((s, i) => <div key={s.name} className="min-w-28 flex-1 rounded-2xl bg-cream p-2 text-center"><KinArt artworkKey={`${t.art}-${i + 1}`} size={64} className="mx-auto" /><p className="text-xs font-semibold">{s.name}</p><p className="text-[11px] text-ink-soft">Lv {s.minLevel}</p></div>)}</div>
      </Card>
      <Card className="space-y-4 p-5">
        <Field label="Kin name" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} />
        <TextArea label="Personality" value={personality} maxLength={200} onChange={(e) => setPersonality(e.target.value)} />
        <TextArea label="Lore" value={lore} maxLength={500} onChange={(e) => setLore(e.target.value)} />
        <p className="t-caption">Custom artwork and ability tuning are on the roadmap. Rarity is assigned by LIBO campaigns.</p>
        <Button onClick={() => save.mutate(undefined)} loading={save.isPending}>{current ? "Save Kin" : "Create Kin"}</Button>
      </Card>
    </div>
  );
}
