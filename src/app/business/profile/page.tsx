"use client";
import { useEffect, useRef, useState } from "react";
import { Trash2, Upload } from "lucide-react";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { useManage } from "@/features/business/useManage";
import { useBizMutation, api } from "@/features/business/useBizMutation";
import type { ManageDTO } from "@/features/business/types";
import { Card, SectionHeader } from "@/components/ui/Card";
import { Field, TextArea, Select } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { DAY_NAMES } from "@/lib/game/hours";

export default function ProfilePage() {
  return <NeedsBusiness>{(b) => <Loader id={b.id} />}</NeedsBusiness>;
}
function Loader({ id }: { id: string }) {
  const m = useManage(id);
  return m.data ? <Editor b={m.data} /> : <Skeleton className="h-96" />;
}

const toTime = (min: number) => `${String(Math.floor((min % 1440) / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const fromTime = (s: string) => { const [h, m] = s.split(":").map(Number); return (h ?? 0) * 60 + (m ?? 0); };

function Editor({ b }: { b: ManageDTO }) {
  const [f, setF] = useState({ name: b.name, tagline: b.tagline ?? "", description: b.description, phone: b.phone ?? "", website: b.website ?? "", instagram: b.socialLinks.instagram ?? "", tags: b.tags.join(", "), priceLevel: b.priceLevel });
  const [hours, setHours] = useState(() => DAY_NAMES.map((_, d) => { const h = b.hours.find((x) => x.dayOfWeek === d); return { open: Boolean(h), from: toTime(h?.openMin ?? 540), to: toTime(h?.closeMin ?? 1260) }; }));
  useEffect(() => setF((x) => ({ ...x, name: b.name })), [b.name]);
  const save = useBizMutation(b.id, () => api(`/api/businesses/${b.id}`, {
    method: "PATCH",
    body: {
      name: f.name, tagline: f.tagline || null, description: f.description, phone: f.phone || null, website: f.website, priceLevel: f.priceLevel,
      socialLinks: { ...b.socialLinks, instagram: f.instagram }, tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 12),
      hours: hours.flatMap((h, d) => { if (!h.open) return []; const o = fromTime(h.from); let c = fromTime(h.to); if (c <= o) c += 1440; return [{ dayOfWeek: d, openMin: o, closeMin: c }]; }),
    },
  }), "Profile saved");
  return (
    <div className="space-y-6">
      <h1 className="t-display">Profile</h1>
      <Card className="space-y-4 p-5">
        <Field label="Business name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Field label="Tagline" value={f.tagline} maxLength={80} onChange={(e) => setF({ ...f, tagline: e.target.value })} hint="One line explorers see on cards" />
        <TextArea label="Description" value={f.description} maxLength={1000} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          <Field label="Website" value={f.website} placeholder="https://" onChange={(e) => setF({ ...f, website: e.target.value })} />
          <Field label="Instagram" value={f.instagram} placeholder="@yourplace" onChange={(e) => setF({ ...f, instagram: e.target.value })} />
          <Select label="Price level" value={f.priceLevel} onChange={(e) => setF({ ...f, priceLevel: Number(e.target.value) })}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{"₱".repeat(n)}</option>)}</Select>
        </div>
        <Field label="Tags" value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} hint="Comma-separated, e.g. specialty coffee, wifi, study spot" />
      </Card>
      <Card className="p-5">
        <SectionHeader title="Opening hours" subtitle="Manila time" />
        <div className="space-y-2">
          {hours.map((h, d) => (
            <div key={d} className="flex flex-wrap items-center gap-3">
              <label className="flex w-36 items-center gap-2 font-semibold"><input type="checkbox" checked={h.open} onChange={(e) => setHours(hours.map((x, i) => (i === d ? { ...x, open: e.target.checked } : x)))} className="size-5 accent-orange" />{DAY_NAMES[d]}</label>
              {h.open ? (
                <>
                  <input type="time" aria-label={`${DAY_NAMES[d]} opens`} value={h.from} onChange={(e) => setHours(hours.map((x, i) => (i === d ? { ...x, from: e.target.value } : x)))} className="h-10 rounded-xl border-2 border-line px-2" />
                  <span>–</span>
                  <input type="time" aria-label={`${DAY_NAMES[d]} closes`} value={h.to} onChange={(e) => setHours(hours.map((x, i) => (i === d ? { ...x, to: e.target.value } : x)))} className="h-10 rounded-xl border-2 border-line px-2" />
                </>
              ) : <span className="text-sm text-ink-soft">Closed</span>}
            </div>
          ))}
        </div>
      </Card>
      <Button size="lg" onClick={() => save.mutate(undefined)} loading={save.isPending}>Save changes</Button>
      <MediaManager b={b} />
      <Card className="p-5"><SectionHeader title="Location" /><p>{b.locations[0]?.address}</p><p className="t-caption">Check-in radius {b.locations[0]?.radiusM} m · contact support to move your pin (prevents check-in abuse).</p></Card>
    </div>
  );
}

const KINDS = [["COVER", "Cover"], ["LOGO", "Logo"], ["INTERIOR", "Interior"], ["EXTERIOR", "Exterior"], ["GALLERY", "Gallery"], ["MENU", "Menu"]] as const;

function MediaManager({ b }: { b: ManageDTO }) {
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("GALLERY");
  const file = useRef<HTMLInputElement>(null);
  const upload = useBizMutation(b.id, (f: File) => { const form = new FormData(); form.set("file", f); form.set("kind", kind); form.set("alt", `${b.name} ${kind.toLowerCase()}`); return api(`/api/businesses/${b.id}/media`, { form }); }, "Photo uploaded");
  const del = useBizMutation(b.id, (mediaId: string) => api(`/api/businesses/${b.id}/media?mediaId=${mediaId}`, { method: "DELETE" }), "Photo removed");
  return (
    <Card className="p-5">
      <SectionHeader title="Photos" subtitle="We compress images and create thumbnails automatically (max 8 MB)." />
      <div className="flex flex-wrap items-end gap-3">
        <Select label="Type" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className="w-44">{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
        <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload.mutate(f); e.target.value = ""; }} />
        <Button variant="secondary" onClick={() => file.current?.click()} loading={upload.isPending} icon={<Upload className="size-4" />}>Upload photo</Button>
      </div>
      <p className="t-caption mt-2">INTEGRATION REQUIRED: video and 360° uploads.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {b.media.map((m) => (
          <div key={m.id} className="group relative overflow-hidden rounded-2xl bg-cream-deep">
            <img src={m.thumbnailUrl ?? m.url} alt={m.alt} className="aspect-[4/3] w-full object-cover" loading="lazy" />
            <span className="t-badge absolute left-2 top-2 rounded-chip bg-white/90 px-2 py-0.5">{m.kind}</span>
            <button onClick={() => del.mutate(m.id)} aria-label={`Delete ${m.alt}`} className="absolute right-2 top-2 inline-flex size-8 items-center justify-center rounded-full bg-white/90 text-danger"><Trash2 className="size-4" /></button>
          </div>
        ))}
      </div>
    </Card>
  );
}
