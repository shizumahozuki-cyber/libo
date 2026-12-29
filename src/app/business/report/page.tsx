"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Lightbulb, Share2, ShieldCheck, TrendingUp, Users } from "lucide-react";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { useReport, type ReportDTO } from "@/features/business/useReport";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { toast } from "@/components/ui/Toast";
import { formatPeso } from "@/lib/format";
import type { Idea, RefusedKind, WeekReport } from "@/lib/report";
import { msg, type T, useLang, useT } from "@/i18n";
import { cn } from "@/lib/cn";

const OLDEST = 12;

export default function ReportPage() {
  return <NeedsBusiness>{(b) => <Inner id={b.id} name={b.name} />}</NeedsBusiness>;
}

function Inner({ id, name }: { id: string; name: string }) {
  const t = useT();
  const { locale } = useLang();
  const [ago, setAgo] = useState(0);
  const q = useReport(id, ago);
  const r = q.data?.report;
  const day = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00:00+08:00`).toLocaleDateString(locale, { ...o, timeZone: "Asia/Manila" });
  const range = r ? `${day(r.from, { day: "numeric", month: "short" })} – ${day(r.to, { day: "numeric", month: "short" })}` : "";
  const title = ago === 0 ? t("This week so far") : ago === 1 ? t("Last week") : t("{n} weeks ago", { n: ago });

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="t-display">{t("Your week")}</h1>
      <div className="flex items-center gap-2 rounded-2xl bg-white p-1.5 shadow-soft">
        <button onClick={() => setAgo(ago + 1)} disabled={ago >= OLDEST} aria-label={t("Earlier week")} className="flex size-11 items-center justify-center rounded-xl disabled:opacity-30"><ChevronLeft className="size-6" aria-hidden /></button>
        <p className="flex-1 text-center" aria-live="polite"><span className="block font-display font-semibold">{title}</span><span className="t-caption block">{range || "…"}</span></p>
        <button onClick={() => setAgo(ago - 1)} disabled={ago === 0} aria-label={t("Later week")} className="flex size-11 items-center justify-center rounded-xl disabled:opacity-30"><ChevronRight className="size-6" aria-hidden /></button>
      </div>
      {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : !r ? <Skeleton className="h-96" /> : (
        <div className={cn("space-y-4 transition-opacity", q.isPlaceholderData && "opacity-50")}>
          <Visits r={r} weekday={(d) => day(d, { weekday: "short" })} longDay={(d) => day(d, { weekday: "long" })} />
          <People r={r} />
          <Found r={r} />
          <Given r={r} />
          {r.refused.length > 0 && <Refused r={r} />}
          <NextIdea idea={r.idea} longDay={(n) => day(r.days.find((d) => d.weekday === n)!.date, { weekday: "long" })} />
          <Button variant="secondary" block icon={<Share2 className="size-5" aria-hidden />} onClick={() => share(t, name, range, q.data!)}>{t("Share these numbers")}</Button>
        </div>
      )}
    </div>
  );
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

function Visits({ r, weekday, longDay }: { r: WeekReport; weekday: (d: string) => string; longDay: (d: string) => string }) {
  const t = useT();
  const diff = r.visits - r.visitsBefore;
  const max = Math.max(1, ...r.days.map((d) => d.visits));
  const against = r.complete ? t("than the week before") : t("than this time last week");
  return (
    <Card className="p-5">
      <p className="flex items-baseline gap-2.5"><span className="font-display text-6xl font-semibold leading-none tabular-nums">{r.visits}</span><span className="font-display text-xl font-semibold">{t(plural(r.visits, "visit", "visits"))}</span></p>
      <p className="mt-2 flex items-center gap-1.5 text-[15px] font-medium text-ink-soft">
        {diff > 0 && <TrendingUp className="size-5 text-teal-ink" aria-hidden />}
        {diff === 0 ? t("The same as before.") : diff > 0 ? <span><b className="text-teal-ink">{t("{n} more", { n: diff })}</b> {against}</span> : <span>{t("{n} fewer", { n: -diff })} {against}</span>}
      </p>
      <ol className="mt-5 grid h-40 grid-cols-7 gap-2">
        {r.days.map((d, i) => (
          <li key={d.date} className="flex flex-col items-center justify-end gap-1.5" aria-label={`${longDay(d.date)}: ${d.open ? t(plural(d.visits, "{n} visit", "{n} visits"), { n: d.visits }) : t("closed")}`}>
            <span className="text-sm font-semibold tabular-nums" aria-hidden>{d.visits || ""}</span>
            <span aria-hidden className={cn("w-full rounded-lg transition-[height] duration-500 ease-out", d.visits === 0 ? "bg-line" : i === r.busiest ? "bg-orange" : "bg-[#ffc394]")} style={{ height: d.visits ? `${Math.max(10, (d.visits / max) * 100)}px` : "5px" }} />
            <span className={cn("text-xs font-semibold", i === r.busiest ? "text-ink" : "text-ink-soft")} aria-hidden>{weekday(d.date)}</span>
          </li>
        ))}
      </ol>
      {r.busiest !== null && r.visits > 2 && <p className="mt-3 text-[15px]">{t("Your busiest day was {day}.", { day: longDay(r.days[r.busiest]!.date) })}</p>}
    </Card>
  );
}

function People({ r }: { r: WeekReport }) {
  const t = useT();
  return (
    <>
      <dl className="grid grid-cols-2 gap-4">
        {([[t("new faces"), r.newFaces, t("First time at your place")], [t("came back"), r.cameBack, t("They had been here before")]] as const).map(([label, n, about]) => (
          <Card key={label} className="p-5"><dt className="sr-only">{label}</dt><dd><span className="block font-display text-4xl font-semibold tabular-nums">{n}</span><span className="block font-display text-lg font-semibold">{label}</span><span className="t-caption block">{about}</span></dd></Card>
        ))}
      </dl>
      {r.withFriend > 0 && <Card className="flex items-center gap-4 px-5 py-4"><span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-yellow-soft"><Users className="size-6" aria-hidden /></span><p className="leading-snug"><b className="font-display text-lg font-semibold">{t(plural(r.withFriend, "{n} visit with a friend", "{n} visits with a friend"), { n: r.withFriend })}</b><br /><span className="text-[15px] text-ink-soft">{t("LIBO gives friends a bonus for going together.")}</span></p></Card>}
    </>
  );
}

/** Seen → opened → came. Three bars on one scale, so the owner sees where people drop off. */
function Found({ r }: { r: WeekReport }) {
  const t = useT();
  const steps = [[t("saw you on the map"), r.seenOnMap], [t("opened your page"), r.opened], [t("came in and checked in"), r.people]] as const;
  const max = Math.max(1, ...steps.map((s) => s[1]));
  return (
    <Card className="p-5">
      <h2 className="t-subheading">{t("How people found you")}</h2>
      <ol className="mt-3 space-y-3">
        {steps.map(([label, n], i) => (
          <li key={label}>
            <p className="flex items-baseline gap-2"><span className="font-display text-xl font-semibold tabular-nums">{n.toLocaleString()}</span><span className="text-[15px]">{label}</span></p>
            <span className={cn("mt-1 block h-3 rounded-full", i === 2 ? "bg-orange" : "bg-[#ffc394]")} style={{ width: `${Math.max(n ? 3 : 0, (n / max) * 100)}%` }} aria-hidden />
          </li>
        ))}
      </ol>
      <p className="t-caption mt-3">{t("The first two count views, so one person can be in there more than once.")}</p>
    </Card>
  );
}

function Given({ r }: { r: WeekReport }) {
  const t = useT();
  return (
    <Card className="p-5">
      <h2 className="t-subheading">{t("What you gave")}</h2>
      {r.rewards.length ? (
        <>
          <ul className="mt-2 divide-y divide-line">{r.rewards.map((x) => <li key={x.title} className="flex justify-between gap-3 py-2.5 text-[15px]"><span className="font-medium">{x.count} × {x.title}</span>{x.costCents !== null && <span className="tabular-nums text-ink-soft">{t("about {cost}", { cost: formatPeso(x.count * x.costCents) })}</span>}</li>)}</ul>
          <p className="mt-2 text-[15px]">
            {r.rewardCostCents !== null
              ? <b className="font-semibold">{t(plural(r.visits, "About {cost} for {n} visit.", "About {cost} for {n} visits."), { cost: formatPeso(r.rewardCostCents), n: r.visits })}</b>
              : <Link href="/business/rewards" className="font-semibold text-orange-ink">{t("Tell us what each one costs you and we'll add it up here.")}</Link>}
          </p>
        </>
      ) : <p className="mt-2 text-[15px] text-ink-soft">{t("No rewards were used, so these visits cost you nothing.")}</p>}
    </Card>
  );
}

const WHY: Record<RefusedKind, [string, string]> = {
  far: [msg("{n} wasn't really at your place"), msg("{n} weren't really at your place")],
  again: [msg("{n} tried to count twice too soon"), msg("{n} tried to count twice too soon")],
  code: [msg("{n} used an old code"), msg("{n} used old codes")],
  other: [msg("{n} couldn't be confirmed"), msg("{n} couldn't be confirmed")],
};
function Refused({ r }: { r: WeekReport }) {
  const t = useT();
  const total = r.refused.reduce((s, x) => s + x.count, 0);
  return (
    <Card className="flex gap-4 p-5">
      <ShieldCheck className="size-8 shrink-0 text-teal-ink" aria-hidden />
      <div>
        <h2 className="t-subheading">{t(plural(total, "LIBO turned down {n} check-in", "LIBO turned down {n} check-ins"), { n: total })}</h2>
        <ul className="mt-1 text-[15px] text-ink-soft">{r.refused.map((x) => <li key={x.kind}>{t(plural(x.count, ...WHY[x.kind]), { n: x.count })}</li>)}</ul>
      </div>
    </Card>
  );
}

const IDEAS: Record<Idea["id"], { text: string; action?: [string, string] }> = {
  "first-steps": { text: msg("Put the poster where people order. Most customers join while they wait."), action: [msg("Print the poster"), "/business/poster"] },
  "quiet-day": { text: msg("{day} was your quietest day. A small event could change that."), action: [msg("Add an event"), "/business/events"] },
  "new-faces": { text: msg("Regulars love you, but nobody new came by. A fresh photo helps people pick you on the map."), action: [msg("Change your photo"), "/business/profile"] },
  regulars: { text: msg("Lots of new faces! A reward for the third visit gives them a reason to come back."), action: [msg("Add a reward"), "/business/rewards"] },
  "no-rewards": { text: msg("Nobody has used a reward yet. Ask your staff to mention it at the counter.") },
  steady: { text: msg("A good week. Keep the poster in sight and let your Kin do the talking.") },
};
function NextIdea({ idea, longDay }: { idea: Idea; longDay: (weekday: number) => string }) {
  const t = useT();
  const { text, action } = IDEAS[idea.id];
  return (
    <section className="rounded-card bg-yellow p-5 text-dark">
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><Lightbulb className="size-6" aria-hidden /> {t("One idea for next week")}</h2>
      <p className="mt-1.5 text-[15px] font-medium leading-relaxed">{t(text, idea.day === undefined ? undefined : { day: longDay(idea.day) })}</p>
      {action && <Link href={action[1]} className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-semibold underline decoration-2 underline-offset-4">{t(action[0])} <ArrowRight className="size-4" aria-hidden /></Link>}
    </section>
  );
}

async function share(t: T, name: string, range: string, { report: r }: ReportDTO) {
  const text = [t("{name} on LIBO, {range}", { name, range }), t("{visits} visits, {fresh} new faces, {back} came back", { visits: r.visits, fresh: r.newFaces, back: r.cameBack })].join("\n");
  try {
    if (navigator.share) return await navigator.share({ text });
    await navigator.clipboard.writeText(text);
    toast.success(t("Copied. Paste it anywhere."));
  } catch {
    /* the person closed the share sheet */
  }
}
