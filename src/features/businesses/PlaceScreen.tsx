"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, AtSign, ChevronDown, Clock, Flag, Gift, Globe, Heart, MapPin, Phone, ScrollText, Share2, Star, ThumbsUp, Timer } from "lucide-react";
import { useBusiness } from "@/hooks/queries";
import { useGeolocation } from "@/features/location/useGeolocation";
import { CheckinSheet } from "@/features/checkins/CheckinSheet";
import { KinArt } from "@/features/kins/art/KinArt";
import { EvolutionRow } from "@/features/kins/KinForms";
import { growthLine } from "@/features/kins/growth";
import { ReportDialog } from "@/features/moderation/ReportDialog";
import { Button, IconButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { Modal } from "@/components/ui/Modal";
import { CategoryIcon } from "@/components/ui/icons";
import { toast } from "@/components/ui/Toast";
import { api } from "@/lib/api";
import { formatDistance } from "@/lib/game/geo";
import { DAY_NAMES, formatMinutes } from "@/lib/game/hours";
import { localDayOfWeek, localMinuteOfDay } from "@/lib/game/time";
import { formatPeso, priceLevel, timeAgo, timeUntil } from "@/lib/format";
import { useLang, useSay, useT } from "@/i18n";
import type { BusinessDetailDTO, MediaDTO } from "@/types/dto";
import { cn } from "@/lib/cn";
import { EventRow } from "./EventRow";

const TZ = "Asia/Manila";

export function PlaceScreen({ slug }: { slug: string }) {
  const { origin } = useGeolocation();
  const q = useBusiness(slug, origin);
  const router = useRouter();
  if (q.isPending) return <PlaceSkeleton />;
  if (q.isError || !q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} className="pt-24" />;
  return <Place b={q.data} onBack={() => (window.history.length > 1 ? router.back() : router.push("/map"))} />;
}

/** When it closes today, or null. A place open past midnight still belongs to the evening before. */
function closesAt(b: BusinessDetailDTO, now = new Date()): string | null {
  const day = localDayOfWeek(now, TZ);
  const min = localMinuteOfDay(now, TZ);
  const row = b.hours.find((h) => (h.dayOfWeek === day && min >= h.openMin && min < h.closeMin) || (h.dayOfWeek === (day + 6) % 7 && min + 1440 < h.closeMin));
  return row ? formatMinutes(row.closeMin) : null;
}

function Place({ b, onBack }: { b: BusinessDetailDTO; onBack: () => void }) {
  const t = useT();
  const say = useSay();
  const { lang } = useLang();
  // Arriving from a scan at the counter: open the check-in straight away.
  const from = useSearchParams();
  const [checkinOpen, setCheckinOpen] = useState(from.get("checkin") === "1");
  const [lightbox, setLightbox] = useState<MediaDTO | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: () => api<{ saved: boolean }>(`/api/businesses/${b.id}/save`, { method: "POST" }),
    onSuccess: (r) => {
      toast.success(r.saved ? t("Saved to your places") : t("Removed from your places"));
      void qc.invalidateQueries({ queryKey: ["business", b.slug] });
    },
    onError: (e) => toast.error(say(e.message)),
  });
  const share = async () => {
    const url = `${location.origin}/place/${b.slug}`;
    if (navigator.share) await navigator.share({ title: b.name, text: b.tagline ?? undefined, url }).catch(() => {});
    else {
      await navigator.clipboard?.writeText(url);
      toast.success(t("Link copied"));
    }
  };
  const gallery = b.media.filter((m) => m.kind !== "COVER");
  const cover = b.media.find((m) => m.kind === "COVER");
  const cooldown = b.me?.cooldownEndsAt;
  const kin = b.kinSpecies;
  const mine = b.me?.kin ?? null;
  const form = kin ? (kin.evolutions.find((e) => e.stage === (mine?.stage ?? 1)) ?? kin.evolutions[0]!) : null;
  const closes = b.isOpenNow ? closesAt(b) : null;
  const good = [...b.cuisine, ...b.tags];

  return (
    <article className="mx-auto max-w-2xl">
      <div className="relative h-72 overflow-hidden sm:mt-4 sm:rounded-t-sheet" style={{ background: `color-mix(in srgb, ${b.category.color} 30%, #fff7e8)` }}>
        {cover ? <img src={cover.url} alt={cover.alt} className="size-full object-cover" /> : <CategoryIcon name={b.category.icon} className="absolute inset-0 m-auto size-24 -translate-y-4 opacity-40" style={{ color: b.category.color }} />}
        <div className="absolute inset-x-0 top-0 flex justify-between p-4 pt-safe">
          <IconButton label={t("Back")} onClick={onBack}><ArrowLeft className="size-5" /></IconButton>
          <div className="flex gap-2">
            <IconButton label={t("Share")} onClick={share}><Share2 className="size-5" /></IconButton>
            <IconButton label={b.me?.saved ? t("Remove from your places") : t("Save this place")} onClick={() => save.mutate()} aria-pressed={b.me?.saved}><Heart className={cn("size-5", b.me?.saved && "fill-coral text-coral")} /></IconButton>
          </div>
        </div>
      </div>

      <div className="relative -mt-7 rounded-t-sheet bg-cream px-4 pt-6">
        {/* The one who lives here, standing at the door. */}
        {kin && form && <KinArt artworkKey={form.artworkKey} size={148} float title={kin.name} className="absolute -top-28 right-3 drop-shadow-[0_3px_0_rgb(255_247_232/.95)]" />}
        <div className="px-1">
          <p className="flex items-center gap-1.5 pr-32 font-semibold" style={{ color: `color-mix(in srgb, ${b.category.color} 72%, #291d25)` }}><CategoryIcon name={b.category.icon} className="size-4.5 shrink-0" /> <span className="truncate">{say(b.category.name)}, {b.neighborhood ?? b.city}</span></p>
          <h1 className="t-display mt-1">{b.name}</h1>
          {b.tagline && <p className="mt-1 text-lg leading-snug text-ink-soft">{b.tagline}</p>}
          <p className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-semibold">
            <span className={b.isOpenNow ? "text-teal-ink" : "text-ink-soft"}>{closes ? t("Open until {time}", { time: closes }) : b.isOpenNow ? t("Open now") : t("Closed now")}</span>
            {b.distanceM !== null && <span className="inline-flex items-center gap-1"><MapPin className="size-4 text-orange-ink" aria-hidden />{formatDistance(b.distanceM)}</span>}
            {b.rating !== null && <span className="inline-flex items-center gap-1"><Star className="size-4 fill-yellow text-yellow" aria-hidden />{b.rating.toFixed(1)} <span className="font-normal text-ink-soft">({b.reviewCount})</span></span>}
            <span aria-label={t("Price level {n} of 4", { n: b.priceLevel })}>{priceLevel(b.priceLevel)}</span>
          </p>
        </div>

        {kin && form && (
          <Card className="mt-5 p-5">
            <h2 className="t-heading">{mine ? t("You're raising {kin}", { kin: kin.name }) : t("{kin} lives here", { kin: kin.name })}</h2>
            <p className="mt-0.5 font-semibold text-ink-soft">{mine ? growthLine(t, kin, mine, b.rewards.some((r) => r.resetsKin)) : t("Check in and it comes along with you. Every visit helps it grow.")}</p>
            {mine && (
              <div className="mt-3 flex items-center gap-3"><ProgressBar className="flex-1" value={mine.status === "MAXED" ? 1 : mine.ratio} tone={mine.status === "MAXED" ? "yellow" : "teal"} height={12} label={t("{name} level progress", { name: kin.name })} /><span className="shrink-0 text-sm font-semibold">{t("Level {n} of {max}", { n: mine.level, max: kin.maxLevel })}{mine.cycle > 0 && `, ${t("journey {n}", { n: mine.cycle + 1 })}`}</span></div>
            )}
            <div className="mt-4"><EvolutionRow evolutions={kin.evolutions} stage={mine?.stage ?? 1} /></div>
            {mine && <Link href={`/kins/${mine.id}`} className="mt-3 block"><Button variant="secondary" block>{t("Look after {kin}", { kin: kin.name })}</Button></Link>}
          </Card>
        )}

        {b.rewards.length > 0 && (
          <Section title={t("What you can earn")}>
            <ul className="space-y-2.5">{b.rewards.map((r) => <li key={r.id} className="flex items-center gap-3 rounded-card bg-yellow p-3.5"><span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/70"><Gift className="size-6" aria-hidden /></span><span className="min-w-0 flex-1"><span className="block font-display text-lg font-semibold leading-tight">{r.title}</span><span className="block text-[15px]">{say(r.requirement)}{r.remaining !== null && r.remaining <= 20 && `, ${t("{n} left", { n: r.remaining })}`}</span></span></li>)}</ul>
          </Section>
        )}

        {b.events.length > 0 && <Section title={t("Coming up")}><div className="space-y-2.5">{b.events.map((e) => <EventRow key={e.id} e={e} />)}</div></Section>}

        {b.quests.length > 0 && (
          <Section title={t("Quests here")}>
            <Link href="/quests" className="block space-y-2.5">{b.quests.map((q) => <Card key={q.id} className="flex items-center gap-3 p-3.5"><span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-purple-soft text-purple-ink"><ScrollText className="size-6" aria-hidden /></span><span className="min-w-0 flex-1"><span className="block font-semibold leading-snug">{say(q.title)}</span><span className="t-caption block">{say(q.description)}</span></span><span className="shrink-0 rounded-chip bg-yellow-soft px-2.5 py-1 font-display font-semibold text-[#7a5200]">{t("+{n} XP", { n: q.xp })}</span></Card>)}</Link>
          </Section>
        )}

        <Section title={t("About")}>
          <p className="leading-relaxed">{say(b.description)}</p>
          {good.length > 0 && <ul className="mt-3 flex flex-wrap gap-1.5">{good.map((x) => <li key={x} className="rounded-chip bg-white px-3 py-1.5 text-sm font-semibold shadow-soft">{say(x)}</li>)}</ul>}
        </Section>

        {gallery.length > 0 && (
          <Section title={t("Photos")}>
            <div className="scrollbar-none -mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-2">{gallery.map((m) => <button key={m.id} onClick={() => setLightbox(m)} className="h-40 w-60 shrink-0 snap-start overflow-hidden rounded-2xl bg-cream-deep shadow-card" aria-label={t("Open photo: {what}", { what: m.alt })}><img src={m.thumbnailUrl ?? m.url} alt="" loading="lazy" className="size-full object-cover" /></button>)}</div>
          </Section>
        )}

        {b.menu.length > 0 && (
          <Section title={t("Menu")}>
            <Card className="px-4 py-1">{b.menu.map((m) => <div key={m.id} className="flex items-start justify-between gap-4 border-t border-line py-3 first:border-0"><div><p className="font-semibold leading-snug">{m.name}{m.isSignature && <span className="ml-2 rounded-chip bg-orange-soft px-2 py-0.5 text-[13px] text-orange-ink">{t("House favourite")}</span>}</p>{m.description && <p className="t-caption">{m.description}</p>}</div>{m.priceCents !== null && <span className="shrink-0 font-semibold tabular-nums">{formatPeso(m.priceCents)}</span>}</div>)}</Card>
          </Section>
        )}

        <Section title={t("Finding it")}>
          <Card className="space-y-1 p-4">
            <p className="flex gap-3 py-1.5"><MapPin className="mt-0.5 size-5 shrink-0 text-orange-ink" aria-hidden /> <span>{b.address}</span></p>
            {b.hours.length > 0 && <Hours b={b} />}
            {b.phone && <a href={`tel:${b.phone.replace(/\s/g, "")}`} className="flex min-h-11 items-center gap-3 font-semibold"><Phone className="size-5 text-orange-ink" aria-hidden /> {b.phone}</a>}
            {b.website && <a href={b.website} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 font-semibold"><Globe className="size-5 text-orange-ink" aria-hidden /> <span className="truncate">{b.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</span></a>}
            {b.socialLinks.facebook && <p className="flex min-h-11 items-center gap-3 font-semibold"><ThumbsUp className="size-5 text-orange-ink" aria-hidden /> <span className="truncate">{b.socialLinks.facebook.replace(/^https?:\/\/(www\.)?/, "")}</span></p>}
            {b.socialLinks.instagram && <p className="flex min-h-11 items-center gap-3 font-semibold"><AtSign className="size-5 text-orange-ink" aria-hidden /> {b.socialLinks.instagram}</p>}
          </Card>
        </Section>

        {b.reviews.length > 0 && (
          <Section title={t("What people say")}>
            <div className="space-y-2.5">{b.reviews.map((r) => <Card key={r.id} className="p-4"><div className="flex items-center justify-between"><span className="font-semibold">{r.author}</span><span className="flex" role="img" aria-label={t("{n} out of 5 stars", { n: r.rating })}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={cn("size-4", i < r.rating ? "fill-yellow text-yellow" : "fill-line text-line")} aria-hidden />)}</span></div><p className="mt-1.5">{r.body}</p><p className="t-caption mt-1">{timeAgo(r.createdAt, undefined, lang)}</p></Card>)}</div>
          </Section>
        )}

        <button type="button" onClick={() => setReportOpen(true)} className="mx-auto mt-6 flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink-soft"><Flag className="size-4" aria-hidden /> {t("Something wrong here? Tell us")}</button>
      </div>

      {/* Always within reach of a thumb. */}
      <div className="sticky bottom-[5.6rem] z-20 px-4 pb-2 pt-4">
        {cooldown ? (
          <div className="flex items-center gap-3 rounded-card bg-white px-4 py-3 shadow-lift"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal-ink"><Timer className="size-6" aria-hidden /></span><p className="leading-snug"><b>{t("Checked in!")}</b><br /><span className="text-[15px] text-ink-soft">{t("You can check in again in {time}.", { time: timeUntil(cooldown, undefined, lang) })}</span></p></div>
        ) : (
          <Button size="lg" block className="shadow-lift" onClick={() => setCheckinOpen(true)} icon={<MapPin className="size-5" aria-hidden />}>{t("Check in")}</Button>
        )}
      </div>

      <CheckinSheet business={b} scannedCode={from.get("code")} open={checkinOpen} onClose={() => setCheckinOpen(false)} />
      <Modal open={Boolean(lightbox)} onClose={() => setLightbox(null)} className="max-w-3xl p-2" title={undefined}>{lightbox && <img src={lightbox.url} alt={lightbox.alt} className="w-full rounded-2xl" />}</Modal>
      <ReportDialog open={reportOpen} onClose={() => setReportOpen(false)} targetType="BUSINESS" targetId={b.id} />
    </article>
  );
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="mt-8"><h2 className="t-heading mb-3 px-1">{title}</h2>{children}</section>;

/** Today first; the rest of the week is one tap away. */
function Hours({ b }: { b: BusinessDetailDTO }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const today = localDayOfWeek(new Date(), TZ);
  const line = (d: number) => {
    const rows = b.hours.filter((h) => h.dayOfWeek === d);
    return rows.length ? rows.map((h) => `${formatMinutes(h.openMin)} – ${formatMinutes(h.closeMin)}`).join(", ") : t("Closed");
  };
  return (
    <div className="flex gap-3">
      <Clock className="mt-3 size-5 shrink-0 text-orange-ink" aria-hidden />
      <div className="flex-1">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center gap-2 text-left"><span className="flex-1"><b>{t("Today")}</b>, {line(today)}</span><ChevronDown className={cn("size-5 text-ink-soft transition-transform", open && "rotate-180")} aria-hidden /></button>
        {open && <ul className="pb-2 text-[15px]">{Array.from({ length: 6 }, (_, i) => (today + 1 + i) % 7).map((d) => <li key={d} className="flex justify-between py-1"><span className="text-ink-soft">{t(DAY_NAMES[d]!)}</span><span>{line(d)}</span></li>)}</ul>}
      </div>
    </div>
  );
}

function PlaceSkeleton() {
  const t = useT();
  return (
    <div className="mx-auto max-w-2xl" aria-busy aria-label={t("Loading")}>
      <Skeleton className="h-72 w-full rounded-none" />
      <div className="space-y-3 p-4"><Skeleton className="h-5 w-32" /><Skeleton className="h-9 w-3/4" /><Skeleton className="h-4 w-1/2" /><Skeleton className="mt-4 h-60 w-full" /></div>
    </div>
  );
}
