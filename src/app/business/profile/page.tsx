"use client";
import { useMemo, useRef, useState } from "react";
import { Camera, Copy, ImagePlus, X } from "lucide-react";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { useManage } from "@/features/business/useManage";
import { useBizMutation, api } from "@/features/business/useBizMutation";
import { Pills } from "@/features/business/inputs";
import type { ManageDTO } from "@/features/business/types";
import { Card } from "@/components/ui/Card";
import { Field, TextArea } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { toast } from "@/components/ui/Toast";
import { DAY_NAMES } from "@/lib/game/hours";
import { msg, useT } from "@/i18n";
import { cn } from "@/lib/cn";

export default function ProfilePage() {
  return <NeedsBusiness>{(b) => <Loader id={b.id} />}</NeedsBusiness>;
}
function Loader({ id }: { id: string }) {
  const m = useManage(id);
  return m.data ? <Editor key={id} b={m.data} /> : <Skeleton className="h-96" />;
}

const toTime = (min: number) => `${String(Math.floor((min % 1440) / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const fromTime = (s: string) => { const [h, m] = s.split(":").map(Number); return (h ?? 0) * 60 + (m ?? 0); };
/** Monday first, the way opening hours are written on a door. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const GOOD_TO_KNOW = [msg("wifi"), msg("aircon"), msg("parking"), msg("pet friendly"), msg("study spot"), msg("by the sea"), msg("takes GCash"), msg("good for groups")];

function Editor({ b }: { b: ManageDTO }) {
  const t = useT();
  const start = useMemo(() => ({
    name: b.name, tagline: b.tagline ?? "", description: b.description, phone: b.phone ?? "", website: b.website ?? "", facebook: b.socialLinks.facebook ?? "", instagram: b.socialLinks.instagram ?? "", tags: b.tags, priceLevel: b.priceLevel,
    hours: DAY_NAMES.map((_, d) => { const h = b.hours.find((x) => x.dayOfWeek === d); return { open: Boolean(h), from: toTime(h?.openMin ?? 480), to: toTime(h?.closeMin ?? 1260) }; }),
  }), [b]);
  const [draft, setDraft] = useState<typeof start | null>(null);
  const f = draft ?? start;
  const set = (p: Partial<typeof start>) => setDraft({ ...f, ...p });
  const setDay = (d: number, p: Partial<(typeof start)["hours"][number]>) => set({ hours: f.hours.map((h, i) => (i === d ? { ...h, ...p } : h)) });
  const changed = draft !== null && JSON.stringify(draft) !== JSON.stringify(start);
  const save = useBizMutation(b.id, async () => {
    await api(`/api/businesses/${b.id}`, {
      method: "PATCH",
      body: {
        name: f.name, tagline: f.tagline.trim() || null, description: f.description, phone: f.phone.trim() || null, website: f.website.trim(), priceLevel: f.priceLevel, tags: f.tags.slice(0, 12),
        socialLinks: { ...b.socialLinks, instagram: f.instagram.trim(), facebook: f.facebook.trim() },
        hours: f.hours.flatMap((h, d) => { if (!h.open) return []; const o = fromTime(h.from); let c = fromTime(h.to); if (c <= o) c += 1440; return [{ dayOfWeek: d, openMin: o, closeMin: c }]; }),
      },
    });
  }, t("Saved"));
  const firstOpen = WEEK.find((d) => f.hours[d]!.open);
  const tags = [...GOOD_TO_KNOW, ...f.tags.filter((x) => !GOOD_TO_KNOW.includes(x))];

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="t-display">{t("Photos and details")}</h1>
      <p className="t-body mt-1 text-ink-soft">{t("This is what people see before they decide to come.")}</p>
      <div className="mt-5 space-y-4">
        <Photos b={b} />

        <Card className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="t-subheading">{t("Opening hours")}</h2>
            {firstOpen !== undefined && <button type="button" onClick={() => set({ hours: f.hours.map(() => ({ ...f.hours[firstOpen]! })) })} className="-my-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-orange-ink"><Copy className="size-4" aria-hidden /> {t("Same every day")}</button>}
          </div>
          <div className="mt-2">
            {WEEK.map((d) => {
              const h = f.hours[d]!;
              const day = t(DAY_NAMES[d]!);
              return (
                <div key={d} className="flex min-h-14 items-center gap-2 border-t border-line first:border-0">
                  <span className="w-11 shrink-0 font-semibold">{day.slice(0, 3)}</span>
                  {h.open ? (
                    <span className="flex min-w-0 flex-1 items-center gap-1.5">
                      <Time label={t("{day} opens", { day })} value={h.from} onChange={(from) => setDay(d, { from })} />
                      <span aria-hidden>–</span>
                      <Time label={t("{day} closes", { day })} value={h.to} onChange={(to) => setDay(d, { to })} />
                    </span>
                  ) : <span className="flex-1 text-ink-soft">{t("Closed")}</span>}
                  <button type="button" role="switch" aria-checked={h.open} aria-label={t("Open on {day}", { day })} onClick={() => setDay(d, { open: !h.open })} className="-mr-1 flex h-11 w-14 shrink-0 items-center justify-center">
                    <span className={cn("relative h-7 w-12 rounded-full transition-colors", h.open ? "bg-teal" : "bg-ink/20")}><span className={cn("absolute left-1 top-1 size-5 rounded-full bg-white shadow transition-transform", h.open && "translate-x-5")} /></span>
                  </button>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="space-y-5 p-5">
          <h2 className="t-subheading">{t("About your place")}</h2>
          <Field label={t("Name of your place")} value={f.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} />
          <Field label={t("In one line")} value={f.tagline} maxLength={80} placeholder={t("Slow mornings, strong barako")} onChange={(e) => set({ tagline: e.target.value })} hint={t("Shown under your name on the map")} />
          <TextArea label={t("What should people know?")} rows={4} value={f.description} maxLength={1000} onChange={(e) => set({ description: e.target.value })} />
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">{t("Good to know")}</legend>
            <div className="flex flex-wrap gap-2">
              {tags.map((x) => {
                const on = f.tags.includes(x);
                return <button type="button" key={x} aria-pressed={on} onClick={() => set({ tags: on ? f.tags.filter((y) => y !== x) : [...f.tags, x] })} className={cn("min-h-11 rounded-chip px-4 text-[15px] font-semibold", on ? "bg-dark text-cream" : "bg-cream")}>{t(x)}</button>;
              })}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">{t("How pricey is it?")}</legend>
            <div className="rounded-2xl bg-cream p-2"><Pills label={t("How pricey is it?")} value={f.priceLevel} onChange={(priceLevel) => set({ priceLevel })} options={[1, 2, 3, 4].map((n) => ({ value: n, label: "₱".repeat(n) }))} /></div>
          </fieldset>
        </Card>

        <Card className="space-y-5 p-5">
          <h2 className="t-subheading">{t("How to reach you")}</h2>
          <Field label={t("Phone")} type="tel" value={f.phone} maxLength={20} placeholder="0917 555 0123" onChange={(e) => set({ phone: e.target.value })} />
          <Field label="Facebook" value={f.facebook} maxLength={120} placeholder="facebook.com/yourplace" onChange={(e) => set({ facebook: e.target.value })} />
          <Field label="Instagram" value={f.instagram} maxLength={120} placeholder="@yourplace" onChange={(e) => set({ instagram: e.target.value })} />
          <Field label={t("Website")} type="url" value={f.website} placeholder="https://" onChange={(e) => set({ website: e.target.value })} />
        </Card>

        <Card className="p-5">
          <h2 className="t-subheading">{t("Where you are")}</h2>
          <p className="mt-2">{b.locations[0]?.address}</p>
          <p className="t-caption mt-1">{t("People can check in within {n} metres of your pin.", { n: b.locations[0]?.radiusM ?? 80 })} {t("Moving? Tell LIBO and we'll move the pin. We check every move, so nobody can fake visits.")}</p>
        </Card>
      </div>

      {changed && (
        <div className="sticky bottom-24 z-10 mt-5 rounded-card bg-white p-3 shadow-lift lg:bottom-6">
          <Button size="lg" block onClick={() => save.mutate(undefined, { onSuccess: () => setDraft(null) })} loading={save.isPending} disabled={f.name.trim().length < 2 || f.description.trim().length < 20}>{t("Save changes")}</Button>
          {f.description.trim().length < 20 && <p className="t-caption mt-2 text-center">{t("Tell people a little more about your place first.")}</p>}
        </div>
      )}
    </div>
  );
}

const Time = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <input type="time" aria-label={label} value={value} onChange={(e) => e.target.value && onChange(e.target.value)} className="h-11 min-w-0 flex-1 rounded-xl border-2 border-line bg-white px-1.5 text-center text-sm font-semibold tabular-nums outline-none focus:border-orange [&::-webkit-calendar-picker-indicator]:hidden" />
);

function Photos({ b }: { b: ManageDTO }) {
  const t = useT();
  const file = useRef<HTMLInputElement>(null);
  const kind = useRef("GALLERY");
  const upload = useBizMutation(b.id, (f: File) => {
    const form = new FormData();
    form.set("file", f);
    form.set("kind", kind.current);
    form.set("alt", kind.current === "MENU" ? `Menu of ${b.name}` : `Photo of ${b.name}`);
    return api(`/api/businesses/${b.id}/media`, { form });
  }, t("Photo added"));
  const del = useBizMutation(b.id, (mediaId: string) => api(`/api/businesses/${b.id}/media?mediaId=${mediaId}`, { method: "DELETE" }), t("Photo removed"));
  const pick = (k: string) => { kind.current = k; file.current?.click(); };
  const cover = b.media.find((m) => m.kind === "COVER");
  const logo = b.media.find((m) => m.kind === "LOGO");
  const groups = [
    { kind: "GALLERY", title: t("More photos"), add: t("Add a photo"), items: b.media.filter((m) => !["COVER", "LOGO", "MENU"].includes(m.kind)) },
    { kind: "MENU", title: t("Your menu"), add: t("Add a menu photo"), items: b.media.filter((m) => m.kind === "MENU") },
  ];
  return (
    <Card className="p-5">
      <input ref={file} type="file" accept="image/*" className="hidden" aria-hidden tabIndex={-1} onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        if (f.size > 8 * 1024 * 1024) toast.error(t("That photo is too big. Choose one under 8 MB."));
        else upload.mutate(f);
      }} />
      <h2 className="t-subheading">{t("Main photo")}</h2>
      <p className="t-caption">{t("The first thing people see. Show the place, not the logo.")}</p>
      <div className="relative mt-3 overflow-hidden rounded-2xl bg-cream-deep">
        {cover ? <img src={cover.url} alt={cover.alt} className="aspect-[16/10] w-full object-cover" /> : <div className="aspect-[16/10]" />}
        <button type="button" onClick={() => pick("COVER")} disabled={upload.isPending} className={cn("absolute inline-flex min-h-11 items-center gap-2 rounded-chip font-semibold shadow-card", cover ? "bottom-3 right-3 bg-white px-4 text-sm" : "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-orange px-5 text-dark")}><Camera className="size-5" aria-hidden /> {cover ? t("Change") : t("Add your main photo")}</button>
      </div>
      {groups.map((g) => (
        <div key={g.kind} className="mt-6">
          <h3 className="mb-2 font-semibold">{g.title}</h3>
          <div className="grid grid-cols-3 gap-2.5">
            {g.items.map((m) => (
              <div key={m.id} className="relative overflow-hidden rounded-2xl bg-cream-deep">
                <img src={m.thumbnailUrl ?? m.url} alt={m.alt} className="aspect-square w-full object-cover" loading="lazy" />
                <button type="button" onClick={() => del.mutate(m.id)} aria-label={t("Remove this photo")} className="absolute right-0 top-0 flex size-11 items-center justify-center"><span className="flex size-7 items-center justify-center rounded-full bg-dark/75 text-white"><X className="size-4" strokeWidth={3} aria-hidden /></span></button>
              </div>
            ))}
            <button type="button" onClick={() => pick(g.kind)} disabled={upload.isPending} className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-2xl bg-cream px-2 text-center text-sm font-semibold text-orange-ink"><ImagePlus className="size-6" aria-hidden /> {g.add}</button>
          </div>
        </div>
      ))}
      <div className="mt-6 flex items-center gap-3 border-t border-line pt-4">
        {logo ? <img src={logo.thumbnailUrl ?? logo.url} alt="" className="size-14 rounded-2xl object-cover" /> : <span className="size-14 rounded-2xl bg-cream" aria-hidden />}
        <div className="flex-1"><h3 className="font-semibold">{t("Logo")}</h3><p className="t-caption">{t("Only if you have one")}</p></div>
        <Button size="sm" variant="secondary" onClick={() => pick("LOGO")}>{logo ? t("Change") : t("Add")}</Button>
      </div>
    </Card>
  );
}
