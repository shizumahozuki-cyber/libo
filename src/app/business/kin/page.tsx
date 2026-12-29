"use client";
import { useState } from "react";
import { Lock } from "lucide-react";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { KinForms, KinPicker } from "@/features/business/KinPicker";
import { useManage } from "@/features/business/useManage";
import { useBizMutation, api } from "@/features/business/useBizMutation";
import type { ManageDTO } from "@/features/business/types";
import { Card } from "@/components/ui/Card";
import { Field, TextArea } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { KIN_TEMPLATES } from "@/lib/kin-templates";
import { useT } from "@/i18n";

export default function KinAdmin() {
  return <NeedsBusiness>{(b) => <Loader id={b.id} />}</NeedsBusiness>;
}
function Loader({ id }: { id: string }) {
  const m = useManage(id);
  return m.data ? <Editor key={id} b={m.data} /> : <Skeleton className="h-96" />;
}

/** The Kin at this place. Owners choose from balanced kinds and make it theirs; LIBO sets the rarity. */
function Editor({ b }: { b: ManageDTO }) {
  const t = useT();
  const mine = b.kinSpecies[0];
  const templates = [...KIN_TEMPLATES].sort((x, y) => Number(y.categories.includes(b.category.slug)) - Number(x.categories.includes(b.category.slug)));
  const [kind, setKind] = useState(templates.find((x) => x.key === mine?.templateKey) ?? templates[0]!);
  const [name, setName] = useState(mine?.name ?? kind.defaultName);
  const [personality, setPersonality] = useState(mine?.personality ?? kind.personality);
  const [lore, setLore] = useState(mine?.lore ?? `Lives at ${b.name} and greets every explorer who walks in.`);
  const raising = mine?._count.userKins ?? 0;
  const save = useBizMutation(b.id, () => api(`/api/businesses/${b.id}/kin`, { method: "PUT", body: { templateKey: kind.key, name: name.trim(), personality: personality.trim(), lore: lore.trim() } }), t("Saved"));
  const art = mine && mine.templateKey === kind.key ? mine.evolutions[0]?.artworkKey.replace(/-\d+$/, "") ?? kind.art : kind.art;
  const stages = mine && mine.templateKey === kind.key ? mine.evolutions : kind.stages;
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="t-display">{t("Your Kin")}</h1>
      <p className="t-body mt-1 text-ink-soft">{t("Customers raise it by visiting you. Each visit helps it grow.")}</p>
      <div className="mt-6"><KinForms art={art} stages={stages} /></div>
      {raising > 0 ? (
        <p className="mt-5 flex items-start gap-2 rounded-2xl bg-white p-4 text-[15px] shadow-soft"><Lock className="mt-0.5 size-5 shrink-0 text-ink-soft" aria-hidden /> <span>{t(raising === 1 ? "{n} person is raising it, so it stays this kind. You can still change its name and story." : "{n} people are raising it, so it stays this kind. You can still change its name and story.", { n: raising })}</span></p>
      ) : (
        <div className="mt-5"><KinPicker templates={templates} value={kind} onChange={(x) => { setKind(x); if (name === kind.defaultName) setName(x.defaultName); if (personality === kind.personality) setPersonality(x.personality); }} /></div>
      )}
      <Card className="mt-5 space-y-5 p-5">
        <Field label={t("Name")} value={name} maxLength={24} onChange={(e) => setName(e.target.value)} />
        <TextArea label={t("What is it like?")} rows={2} value={personality} maxLength={200} onChange={(e) => setPersonality(e.target.value)} />
        <TextArea label={t("Its story")} rows={3} value={lore} maxLength={500} onChange={(e) => setLore(e.target.value)} />
        <Button size="lg" block onClick={() => save.mutate(undefined)} loading={save.isPending} disabled={name.trim().length < 2 || personality.trim().length < 10 || lore.trim().length < 10}>{mine ? t("Save changes") : t("Welcome {kin}", { kin: name.trim() })}</Button>
      </Card>
    </div>
  );
}
