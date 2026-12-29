"use client";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowRight, Camera, Clock, Eye, Gift, MapPin, Printer, ScanLine } from "lucide-react";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { useManage } from "@/features/business/useManage";
import { useReport } from "@/features/business/useReport";
import { RewardMeter } from "@/features/business/RewardMeter";
import type { ManageDTO } from "@/features/business/types";
import { KinArt } from "@/features/kins/art/KinArt";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/Toast";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/cn";
import { useMeta } from "@/hooks/queries";
import { useBizMutation } from "@/features/business/useBizMutation";
import { Kites } from "@/features/season/Kites";
import { seasonSky } from "@/features/season/SeasonBanner";
import { useLang, useSay, useT } from "@/i18n";

export default function Home() {
  return <NeedsBusiness>{(b) => <Inner id={b.id} />}</NeedsBusiness>;
}

/** The owner's front page: one big thing to do, three numbers that matter, what's being given away. */
function Inner({ id }: { id: string }) {
  const t = useT();
  const { lang } = useLang();
  const m = useManage(id);
  const week = useReport(id, 0);
  const recent = useQuery({ queryKey: ["biz-redemptions", id], queryFn: () => api<{ items: { id: string; reward: string; explorer: string; at: string }[] }>(`/api/businesses/${id}/redemptions`) });
  const b = m.data;
  const r = week.data?.report;
  const kin = week.data?.kin;
  const active = b?.rewards.filter((x) => x.isActive) ?? [];
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div>
        <h1 className="t-display">{b?.name ?? <Skeleton className="h-10 w-64" />}</h1>
        {b && <Status b={b} />}
      </div>

      <Link href="/business/redeem" className="flex min-h-24 items-center gap-4 rounded-card bg-orange p-5 text-dark shadow-press transition-transform active:translate-y-[3px] active:shadow-none">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-dark text-yellow"><ScanLine className="size-8" aria-hidden /></span>
        <span className="min-w-0"><span className="block font-display text-2xl font-semibold leading-tight">{t("Scan a reward")}</span><span className="block text-sm font-medium">{t("When a customer shows you their code")}</span></span>
      </Link>

      <Card className="p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="t-subheading">{t("This week so far")}</h2>
          <Link href="/business/report" className="-my-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-orange-ink">{t("See your week")} <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        {r ? (
          <dl className="mt-3 grid grid-cols-[auto_auto_auto] gap-4">
            {([[t("visits"), r.visits], [t("new faces"), r.newFaces], [t("came back"), r.cameBack]] as const).map(([label, n]) => (
              <div key={label} className="flex flex-col-reverse"><dt className="text-sm font-medium text-ink-soft">{label}</dt><dd className="font-display text-4xl font-semibold tabular-nums">{n}</dd></div>
            ))}
          </dl>
        ) : <Skeleton className="mt-3 h-16" />}
      </Card>

      {kin && (
        <Card className="flex items-center gap-4 overflow-hidden p-4">
          <KinArt artworkKey={kin.artworkKey ?? "bigbrew-1"} size={104} className="-my-2 shrink-0" />
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold leading-snug">{t(kin.raising === 1 ? "{n} person is raising {kin}" : "{n} people are raising {kin}", { n: kin.raising, kin: kin.name })}</p>
            <p className="t-caption mt-1">{kin.almost > 0 ? t(kin.almost === 1 ? "{n} is one visit away from the last form. Expect them soon." : "{n} are one visit away from the last form. Expect them soon.", { n: kin.almost }) : t("Each visit helps it grow, so they have a reason to come back.")}</p>
          </div>
        </Card>
      )}

      {b && (
        <Card className="p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="t-subheading">{t("What you're giving")}</h2>
            <Link href="/business/rewards" className="-my-3 inline-flex min-h-11 items-center text-sm font-semibold text-orange-ink">{t("Change")}</Link>
          </div>
          {active.length ? <div className="mt-3 space-y-4">{active.map((x) => <RewardMeter key={x.id} reward={x} />)}</div> : (
            <p className="t-body mt-2 text-ink-soft">{t("Nothing yet. A small reward gives people a reason to choose you.")}</p>
          )}
        </Card>
      )}

      {b && <Setup b={b} />}

      {b && <SeasonCard b={b} />}

      <Card className="p-5">
        <h2 className="t-subheading">{t("Latest rewards used")}</h2>
        {recent.data?.items.length ? (
          <ul className="mt-2 divide-y divide-line">
            {recent.data.items.slice(0, 5).map((x) => (
              <li key={x.id} className="flex items-center gap-3 py-2.5 text-[15px]"><Gift className="size-5 shrink-0 text-coral" aria-hidden /><span className="min-w-0 flex-1"><b className="font-semibold">{x.explorer}</b> · {x.reward}</span><span className="shrink-0 text-sm text-ink-soft">{timeAgo(x.at, Date.now(), lang)}</span></li>
            ))}
          </ul>
        ) : <p className="t-body mt-2 text-ink-soft">{t("When you scan the first one, it shows up here.")}</p>}
      </Card>
    </div>
  );
}

/** A season brings people in from other places. Owners are in unless they say no. */
function SeasonCard({ b }: { b: ManageDTO }) {
  const t = useT();
  const say = useSay();
  const { locale } = useLang();
  const season = useMeta().data?.season;
  const join = useBizMutation(b.id, (joinsSeason: boolean) => api(`/api/businesses/${b.id}`, { method: "PATCH", body: { joinsSeason } }), t("Saved"));
  if (!season?.kin) return null;
  const until = new Date(season.endsAt).toLocaleDateString(locale, { month: "long", day: "numeric", timeZone: "Asia/Manila" });
  return (
    <div className={cn("relative isolate flex items-center gap-2 overflow-hidden rounded-card py-4 pl-5 pr-3 shadow-card", seasonSky)}>
      <Kites flock="edge" />
      <div className="min-w-0 flex-1">
        <h2 className="t-subheading">{t("{season}, until {day}", { season: say(season.name), day: until })}</h2>
        <p className="mt-1 text-[15px] leading-snug">{t("People looking for {kin} visit places they've never been. Yours can be one of them.", { kin: season.kin.name })}</p>
        <button type="button" role="switch" aria-checked={b.joinsSeason} disabled={join.isPending} onClick={() => join.mutate(!b.joinsSeason)} className="mt-2 flex min-h-11 items-center gap-2.5 font-semibold">
          <span className={cn("relative h-7 w-12 rounded-full transition-colors", b.joinsSeason ? "bg-teal" : "bg-ink/25")}><span className={cn("absolute left-1 top-1 size-5 rounded-full bg-white shadow transition-transform", b.joinsSeason && "translate-x-5")} /></span>
          {b.joinsSeason ? t("Your place joins in") : t("Not joining")}
        </button>
      </div>
      <KinArt artworkKey={season.kin.artworkKey} size={92} className="shrink-0" />
    </div>
  );
}

function Status({ b }: { b: ManageDTO }) {
  const t = useT();
  const qc = useQueryClient();
  const publish = useMutation({
    mutationFn: () => api(`/api/businesses/${b.id}`, { method: "PATCH", body: { publish: true } }),
    onSuccess: () => { toast.success(t("You're on the map!")); void qc.invalidateQueries({ queryKey: ["manage", b.id] }); void qc.invalidateQueries({ queryKey: ["my-businesses"] }); },
    onError: (e) => toast.error(t(e.message)),
  });
  if (b.status === "VERIFIED" && b.publishedAt)
    return <Link href={`/place/${b.slug}`} className="-mb-1 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-teal-ink"><span className="size-2.5 rounded-full bg-teal" aria-hidden /> {t("On the map. See what customers see")} <ArrowRight className="size-4" aria-hidden /></Link>;
  if (b.status === "VERIFIED")
    return <Card className="mt-3 flex items-center gap-3 p-4"><Eye className="size-6 text-ink-soft" aria-hidden /><p className="flex-1 text-sm font-medium">{t("You're approved. Go on the map when you're ready.")}</p><Button size="sm" variant="teal" loading={publish.isPending} onClick={() => publish.mutate()}>{t("Go live")}</Button></Card>;
  if (b.status === "PENDING")
    return <Card className="mt-3 flex items-start gap-3 bg-yellow-soft p-4 shadow-none"><Clock className="size-6 shrink-0 text-[#7a5200]" aria-hidden /><p className="text-sm"><b>{t("We're checking your details.")}</b> {t("This usually takes 1 to 2 working days. You can set everything else up while you wait.")}</p></Card>;
  return <Card className="mt-3 flex items-start gap-3 bg-danger-soft p-4 shadow-none"><AlertTriangle className="size-6 shrink-0 text-danger" aria-hidden /><p className="text-sm">{b.statusReason ?? t("Your place isn't on the map right now. Contact LIBO and we'll sort it out.")}</p></Card>;
}

/** Only what is still missing; the card disappears once a place is complete. */
function Setup({ b }: { b: ManageDTO }) {
  const t = useT();
  const todo = [
    !b.media.some((x) => x.kind === "COVER") && { href: "/business/profile", icon: Camera, label: t("Add a photo of your place") },
    !b.hours.length && { href: "/business/profile", icon: Clock, label: t("Add your opening hours") },
    !b.kinSpecies.length && { href: "/business/kin", icon: MapPin, label: t("Choose your Kin") },
    { href: "/business/poster", icon: Printer, label: t("Print your counter poster") },
  ].filter((x): x is Exclude<typeof x, false> => Boolean(x));
  return (
    <Card className="px-2 py-3">
      {todo.map(({ href, icon: I, label }) => (
        <Link key={label} href={href} className="flex min-h-13 items-center gap-3 rounded-2xl px-3 font-semibold"><I className="size-5 text-orange-ink" aria-hidden /><span className="flex-1">{label}</span><ArrowRight className="size-4 text-ink-faint" aria-hidden /></Link>
      ))}
    </Card>
  );
}
