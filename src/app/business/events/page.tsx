"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { useManage } from "@/features/business/useManage";
import { useBizMutation, api } from "@/features/business/useBizMutation";
import type { ManageDTO } from "@/features/business/types";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Card } from "@/components/ui/Card";
import { Field, TextArea } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useLang, useT } from "@/i18n";
import { cn } from "@/lib/cn";

export default function EventsAdmin() {
  return <NeedsBusiness>{(b) => <Loader id={b.id} />}</NeedsBusiness>;
}
function Loader({ id }: { id: string }) {
  const m = useManage(id);
  return m.data ? <Inner b={m.data} /> : <Skeleton className="h-96" />;
}

const TZ = "Asia/Manila";
/** A day and a clock time in Manila. An event that ends "at 1 AM" ends the next day. */
const at = (day: string, time: string, nextDay = false) => new Date(new Date(`${day}T${time}:00+08:00`).getTime() + (nextDay ? 86_400_000 : 0)).toISOString();

function Inner({ b }: { b: ManageDTO }) {
  const t = useT();
  const { locale } = useLang();
  const today = new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10);
  const blank = { name: "", day: "", from: "18:00", to: "21:00", capacity: "", description: "" };
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(blank);
  const create = useBizMutation(b.id, async () => {
    const about = f.description.trim();
    await api(`/api/businesses/${b.id}/events`, { body: { name: f.name.trim(), description: about.length >= 10 ? about : `Join us for ${f.name.trim()} at ${b.name}.`, startsAt: at(f.day, f.from), endsAt: at(f.day, f.to, f.to <= f.from), capacity: f.capacity ? Number(f.capacity) : null } });
    setOpen(false);
  }, t("Event added"));
  const events = [...b.events].sort((x, y) => x.startsAt.localeCompare(y.startsAt));
  const soon = events.filter((e) => new Date(e.endsAt).getTime() > Date.now());
  const past = events.filter((e) => new Date(e.endsAt).getTime() <= Date.now()).reverse();
  const row = (e: ManageDTO["events"][number], over = false) => {
    const d = new Date(e.startsAt);
    return (
      <Card key={e.id} className={cn("flex items-center gap-4 p-4", over && "bg-white/60 shadow-none")}>
        <span className={cn("flex w-14 shrink-0 flex-col items-center rounded-2xl py-2", over ? "bg-ink/5 text-ink-soft" : "bg-yellow-soft")}><span className="text-xs font-semibold">{d.toLocaleDateString(locale, { month: "short", timeZone: TZ })}</span><span className="font-display text-2xl font-semibold leading-none">{d.toLocaleDateString("en-PH", { day: "numeric", timeZone: TZ })}</span></span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-snug">{e.name}</p>
          <p className="t-caption">{d.toLocaleDateString(locale, { weekday: "long", timeZone: TZ })}, {d.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", timeZone: TZ })}</p>
          <p className="t-caption">{e.capacity ? t("{n} of {max} going", { n: e._count.participations, max: e.capacity }) : t("{n} going", { n: e._count.participations })}</p>
        </div>
      </Card>
    );
  };
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="t-display">{t("Events")}</h1>
      <p className="t-body mt-1 text-ink-soft">{t("Live music, a tasting, a market day. People nearby see it in LIBO.")}</p>
      <div className="mt-5 space-y-3">
        {soon.map((e) => row(e))}
        {!soon.length && <Card className="p-5"><p className="t-body text-ink-soft">{t("Nothing planned. Even a quiet Tuesday can use an open mic.")}</p></Card>}
        <Button size="lg" block icon={<Plus className="size-5" aria-hidden />} onClick={() => { setF(blank); setOpen(true); }}>{t("Add an event")}</Button>
      </div>
      {past.length > 0 && <section className="mt-8"><h2 className="t-subheading mb-3">{t("Past events")}</h2><div className="space-y-3">{past.slice(0, 5).map((e) => row(e, true))}</div></section>}
      <BottomSheet open={open} onClose={() => setOpen(false)} title={t("Add an event")} className="bg-cream">
        <form className="space-y-5 px-5 pb-6" onSubmit={(e) => { e.preventDefault(); create.mutate(undefined); }}>
          <h2 className="t-heading">{t("Add an event")}</h2>
          <Field label={t("What's happening?")} value={f.name} maxLength={80} placeholder={t("Acoustic night")} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <Field label={t("Which day?")} type="date" min={today} value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("Starts")} type="time" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} />
            <Field label={t("Ends")} type="time" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} />
          </div>
          <Field label={t("How many people fit? (optional)")} type="number" inputMode="numeric" min={1} value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value })} />
          <TextArea label={t("Anything else people should know? (optional)")} rows={2} value={f.description} maxLength={600} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <Button type="submit" size="lg" block loading={create.isPending} disabled={f.name.trim().length < 3 || !f.day || !f.from || !f.to || f.to === f.from}>{t("Add it")}</Button>
        </form>
      </BottomSheet>
    </div>
  );
}
