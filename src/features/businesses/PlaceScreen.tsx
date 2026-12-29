"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, AtSign, CalendarDays, Clock, Flag, Gift, Globe, Heart, Lock, MapPin, Phone, ScrollText, Share2, Star, Timer } from "lucide-react";
import { useBusiness } from "@/hooks/queries";
import { useGeolocation } from "@/features/location/useGeolocation";
import { CheckinSheet } from "@/features/checkins/CheckinSheet";
import { KinArt } from "@/features/kins/art/KinArt";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, SectionHeader } from "@/components/ui/Card";
import { Pill, RarityBadge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { Modal } from "@/components/ui/Modal";
import { CategoryIcon } from "@/components/ui/icons";
import { toast } from "@/components/ui/Toast";
import { api } from "@/lib/api";
import { formatDistance } from "@/lib/game/geo";
import { DAY_NAMES, formatMinutes } from "@/lib/game/hours";
import { formatEventDate, formatPeso, priceLevel, timeAgo, timeUntil } from "@/lib/format";
import { rarity as rarityTokens } from "@/theme/tokens";
import type { BusinessDetailDTO, MediaDTO } from "@/types/dto";
import { ReportDialog } from "@/features/moderation/ReportDialog";
import { cn } from "@/lib/cn";

export function PlaceScreen({ slug }: { slug: string }) {
  const { origin } = useGeolocation();
  const q = useBusiness(slug, origin);
  const router = useRouter();
  if (q.isPending) return <PlaceSkeleton />;
  if (q.isError || !q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} className="pt-24" />;
  return <Place b={q.data} onBack={() => (window.history.length > 1 ? router.back() : router.push("/map"))} />;
}

function Place({ b, onBack }: { b: BusinessDetailDTO; onBack: () => void }) {
  // Arriving from a scan at the counter: open the check-in straight away.
  const from = useSearchParams();
  const [checkinOpen, setCheckinOpen] = useState(from.get("checkin") === "1");
  const [lightbox, setLightbox] = useState<MediaDTO | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: () => api<{ saved: boolean }>(`/api/businesses/${b.id}/save`, { method: "POST" }),
    onSuccess: (r) => {
      toast.success(r.saved ? "Saved to your places" : "Removed from saved");
      void qc.invalidateQueries({ queryKey: ["business", b.slug] });
    },
  });
  const share = async () => {
    const url = `${location.origin}/place/${b.slug}`;
    if (navigator.share) await navigator.share({ title: b.name, text: b.tagline ?? undefined, url }).catch(() => {});
    else {
      await navigator.clipboard?.writeText(url);
      toast.success("Link copied");
    }
  };
  const gallery = b.media.filter((m) => m.kind !== "COVER");
  const cover = b.media.find((m) => m.kind === "COVER");
  const cooldown = b.me?.cooldownEndsAt;
  const today = new Date().toLocaleDateString("en-US", { weekday: "long", timeZone: "Asia/Manila" });

  return (
    <article className="mx-auto max-w-2xl">
      {/* Hero */}
      <div className="relative h-72 overflow-hidden bg-cream-deep sm:mt-4 sm:rounded-sheet">
        {cover && <img src={cover.url} alt={cover.alt} className="size-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-dark/60 via-transparent to-dark/20" />
        <div className="absolute inset-x-0 top-0 flex justify-between p-4 pt-safe">
          <IconButton label="Back" onClick={onBack}><ArrowLeft className="size-5" /></IconButton>
          <div className="flex gap-2">
            <IconButton label="Share" onClick={share}><Share2 className="size-5" /></IconButton>
            <IconButton label={b.me?.saved ? "Remove from saved" : "Save place"} onClick={() => save.mutate()} aria-pressed={b.me?.saved}>
              <Heart className={cn("size-5", b.me?.saved && "fill-coral text-coral")} />
            </IconButton>
          </div>
        </div>
        <div className="absolute bottom-4 left-4 flex gap-1.5">
          {b.isOpenNow ? <Pill tone="teal">Open now</Pill> : <Pill tone="dark">Closed</Pill>}
          {b.isNew && <Pill tone="yellow">New on LIBO</Pill>}
          {b.isHiddenGem && <Pill tone="purple">Hidden gem</Pill>}
        </div>
      </div>

      <div className="relative -mt-6 rounded-t-sheet bg-cream px-4 pt-5 sm:mt-0 sm:bg-transparent">
        {/* Title */}
        <div className="flex items-start gap-3">
          {b.logoUrl && <img src={b.logoUrl} alt="" className="size-14 shrink-0 rounded-2xl shadow-card ring-4 ring-white" />}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold" style={{ color: b.category.color }}>
              <CategoryIcon name={b.category.icon} className="size-4" /> {b.category.name}
              <span className="text-ink-faint">· {b.neighborhood ?? b.city} · {priceLevel(b.priceLevel)}</span>
            </div>
            <h1 className="t-display mt-1 text-[2rem]">{b.name}</h1>
            {b.tagline && <p className="t-body text-ink-soft">{b.tagline}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm font-semibold">
              {b.rating !== null && (
                <span className="inline-flex items-center gap-1"><Star className="size-4 fill-yellow text-yellow" aria-hidden />{b.rating.toFixed(1)} <span className="font-medium text-ink-soft">({b.reviewCount})</span></span>
              )}
              {b.distanceM !== null && <span className="inline-flex items-center gap-1 text-ink-soft"><MapPin className="size-4" aria-hidden />{formatDistance(b.distanceM)}</span>}
              {b.me && b.me.visits > 0 && <span className="text-teal-ink">Visited {b.me.visits}×</span>}
            </div>
          </div>
        </div>

        {/* Check-in CTA */}
        <Card className="mt-5 p-4">
          {cooldown ? (
            <div className="flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-teal-soft text-teal-ink"><Timer className="size-6" aria-hidden /></span>
              <div className="flex-1">
                <p className="font-semibold">Checked in {b.me?.lastCheckInAt ? timeAgo(b.me.lastCheckInAt) : ""}</p>
                <p className="t-caption">Come back in {timeUntil(cooldown)} to check in again.</p>
              </div>
            </div>
          ) : (
            <>
              <Button size="lg" block onClick={() => setCheckinOpen(true)} icon={<MapPin className="size-5" aria-hidden />}>Check in</Button>
              <p className="t-caption mt-2 text-center">Visit in person to earn XP{b.kinSpecies ? ` and grow ${b.kinSpecies.name}` : ""}.</p>
            </>
          )}
        </Card>

        {b.kinSpecies && <KinPanel b={b} />}

        {b.rewards.length > 0 && (
          <section className="mt-7">
            <SectionHeader title="Rewards" subtitle="Unlock these by exploring" />
            <div className="space-y-2.5">
              {b.rewards.map((r) => (
                <Card key={r.id} className="flex items-center gap-3 p-3.5">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-orange-soft text-coral"><Gift className="size-6" aria-hidden /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{r.title}</p>
                    <p className="t-caption">{r.requirement}{r.remaining !== null ? ` · ${r.remaining} left` : ""}</p>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}

        {b.quests.length > 0 && (
          <section className="mt-7">
            <SectionHeader title="Quests here" action={<Link href="/quests" className="text-sm font-semibold text-orange-ink">All quests</Link>} />
            <div className="space-y-2.5">
              {b.quests.map((q) => (
                <Card key={q.id} className="flex items-center gap-3 p-3.5">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-purple-soft text-purple"><ScrollText className="size-6" aria-hidden /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{q.title}</p>
                    <p className="t-caption">{q.description}</p>
                  </div>
                  <span className="font-display text-sm font-bold text-[#8a5d00]">+{q.xp} XP</span>
                </Card>
              ))}
            </div>
          </section>
        )}

        {b.events.length > 0 && (
          <section className="mt-7">
            <SectionHeader title="Upcoming events" />
            <div className="space-y-2.5">
              {b.events.map((e) => (
                <EventRow key={e.id} e={e} />
              ))}
            </div>
          </section>
        )}

        <section className="mt-7">
          <SectionHeader title="About" />
          <p className="t-body text-ink-soft">{b.description}</p>
          {b.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[...b.cuisine, ...b.tags].map((t) => <span key={t} className="rounded-chip bg-white px-3 py-1 text-xs font-semibold text-ink-soft shadow-soft">{t}</span>)}
            </div>
          )}
        </section>

        {gallery.length > 0 && (
          <section className="mt-7">
            <SectionHeader title="Photos" subtitle="Interior, storefront and favourites" />
            <div className="scrollbar-none -mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-2">
              {gallery.map((m) => (
                <button key={m.id} onClick={() => setLightbox(m)} className="h-40 w-60 shrink-0 snap-start overflow-hidden rounded-2xl bg-cream-deep shadow-card" aria-label={`View photo: ${m.alt}`}>
                  <img src={m.thumbnailUrl ?? m.url} alt={m.alt} loading="lazy" className="size-full object-cover" />
                </button>
              ))}
            </div>
          </section>
        )}

        {b.menu.length > 0 && (
          <section className="mt-7">
            <SectionHeader title="Menu" />
            <Card className="divide-y divide-line px-4">
              {b.menu.map((m) => (
                <div key={m.id} className="flex items-start justify-between gap-4 py-3">
                  <div>
                    <p className="font-semibold">{m.name} {m.isSignature && <Pill tone="orange" className="ml-1 align-middle">Signature</Pill>}</p>
                    {m.description && <p className="t-caption">{m.description}</p>}
                  </div>
                  {m.priceCents !== null && <span className="shrink-0 font-semibold">{formatPeso(m.priceCents)}</span>}
                </div>
              ))}
            </Card>
          </section>
        )}

        <section className="mt-7">
          <SectionHeader title="Visit" />
          <Card className="space-y-3 p-4">
            <p className="flex gap-3"><MapPin className="mt-0.5 size-5 shrink-0 text-orange" aria-hidden /> <span>{b.address}</span></p>
            {b.phone && <a href={`tel:${b.phone.replace(/\s/g, "")}`} className="flex gap-3 font-semibold"><Phone className="size-5 text-orange" aria-hidden /> {b.phone}</a>}
            {b.website && <a href={b.website} target="_blank" rel="noopener noreferrer" className="flex gap-3 font-semibold"><Globe className="size-5 text-orange" aria-hidden /> {b.website.replace(/^https?:\/\//, "")}</a>}
            {b.socialLinks.instagram && <p className="flex gap-3 font-semibold"><AtSign className="size-5 text-orange" aria-hidden /> {b.socialLinks.instagram}</p>}
            <div className="flex gap-3">
              <Clock className="mt-0.5 size-5 shrink-0 text-orange" aria-hidden />
              <ul className="flex-1 space-y-1 text-sm">
                {DAY_NAMES.map((d, i) => {
                  const rows = b.hours.filter((h) => h.dayOfWeek === i);
                  return (
                    <li key={d} className={cn("flex justify-between", d === today && "font-bold text-ink")}>
                      <span className={d === today ? "" : "text-ink-soft"}>{d}</span>
                      <span>{rows.length ? rows.map((h) => `${formatMinutes(h.openMin)} – ${formatMinutes(h.closeMin)}`).join(", ") : "Closed"}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Card>
        </section>

        {b.reviews.length > 0 && (
          <section className="mt-7">
            <SectionHeader title="What explorers say" />
            <div className="space-y-2.5">
              {b.reviews.map((r) => (
                <Card key={r.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{r.author}</span>
                    <span className="flex" aria-label={`${r.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }, (_, i) => <Star key={i} className={cn("size-4", i < r.rating ? "fill-yellow text-yellow" : "text-line")} aria-hidden />)}
                    </span>
                  </div>
                  <p className="t-body mt-1.5 text-ink-soft">{r.body}</p>
                  <p className="t-caption mt-1">{timeAgo(r.createdAt)}</p>
                </Card>
              ))}
            </div>
          </section>
        )}

        <div className="py-8 text-center">
          <button onClick={() => setReportOpen(true)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-danger-ink">
            <Flag className="size-4" aria-hidden /> Report incorrect info or a problem
          </button>
        </div>
      </div>

      <CheckinSheet business={b} scannedCode={from.get("code")} open={checkinOpen} onClose={() => setCheckinOpen(false)} />
      <Modal open={Boolean(lightbox)} onClose={() => setLightbox(null)} className="max-w-3xl p-2" title={undefined}>
        {lightbox && <img src={lightbox.url} alt={lightbox.alt} className="w-full rounded-2xl" />}
      </Modal>
      <ReportDialog open={reportOpen} onClose={() => setReportOpen(false)} targetType="BUSINESS" targetId={b.id} />
    </article>
  );
}

function KinPanel({ b }: { b: BusinessDetailDTO }) {
  const s = b.kinSpecies!;
  const mine = b.me?.kin ?? null;
  const t = rarityTokens[s.rarity];
  const current = mine ? (s.evolutions.find((e) => e.stage === mine.stage) ?? s.evolutions[0]!) : s.evolutions[0]!;
  return (
    <section className="mt-7">
      <SectionHeader title={mine ? "Your Kin here" : "Kin of this place"} subtitle={mine ? undefined : "Check in to collect it"} />
      <Card className="overflow-hidden">
        <div className="flex items-center gap-4 p-4" style={{ background: `linear-gradient(135deg, ${t.soft}, #fff 70%)` }}>
          <div className="shrink-0">
            <KinArt artworkKey={current.artworkKey} size={120} float title={current.name} />
          </div>
          <div className="min-w-0 flex-1">
            <RarityBadge rarity={s.rarity} />
            <h3 className="t-heading mt-1.5">{s.name}</h3>
            <p className="t-caption">{mine ? current.name : s.title}</p>
            <p className="mt-2 text-sm font-semibold text-ink">
              {s.ability.name}
              {s.ability.comingSoon && <span className="ml-1 text-xs font-medium text-ink-faint">(coming soon)</span>}
            </p>
            <p className="t-caption">{s.ability.description}</p>
          </div>
        </div>
        {mine && (
          <div className="border-t border-line px-4 py-3">
            <div className="mb-1.5 flex justify-between text-sm font-semibold">
              <span>Level {mine.level}{mine.status === "MAXED" ? " · MAX" : ` / ${s.maxLevel}`}</span>
              <span className="text-ink-soft">{mine.status === "MAXED" ? "Reward unlocked!" : `${mine.xpToNext} bond XP to go`}</span>
            </div>
            <ProgressBar value={mine.ratio} tone={mine.status === "MAXED" ? "yellow" : "teal"} label={`${s.name} level`} />
            {mine.cycle > 0 && <p className="t-caption mt-1.5">Journey #{mine.cycle + 1} · {mine.cycle} completed</p>}
          </div>
        )}
        <div className="flex gap-2 overflow-x-auto border-t border-line p-3 scrollbar-none" aria-label="Evolution path">
          {s.evolutions.map((e) => {
            const reached = mine ? mine.stage >= e.stage : e.stage === 1;
            return (
              <div key={e.stage} className={cn("flex min-w-28 flex-1 flex-col items-center rounded-2xl p-2 text-center", reached ? "bg-cream" : "bg-ink/[0.03]")}>
                <div className="relative">
                  <KinArt artworkKey={e.artworkKey} size={64} silhouette={!reached} />
                  {!reached && <Lock className="absolute inset-0 m-auto size-5 text-ink/30" aria-hidden />}
                </div>
                <p className="mt-1 text-xs font-semibold">{reached ? e.name : "???"}</p>
                <p className="text-[11px] text-ink-soft">Lv {e.minLevel}</p>
              </div>
            );
          })}
        </div>
        {mine && (
          <Link href={`/kins/${mine.id}`} className="block border-t border-line py-3 text-center text-sm font-semibold text-orange-ink">
            View {s.name}
          </Link>
        )}
      </Card>
    </section>
  );
}

export function EventRow({ e }: { e: BusinessDetailDTO["events"][number] }) {
  const qc = useQueryClient();
  const [going, setGoing] = useState(false);
  const join = useMutation({
    mutationFn: () => api<{ going: boolean }>(`/api/events/${e.id}/join`, { method: "POST" }),
    onSuccess: (r) => {
      setGoing(r.going);
      toast.success(r.going ? "You're going! Check in at the event for bonus progress." : "RSVP removed");
      void qc.invalidateQueries({ queryKey: ["explore"] });
    },
    onError: (err) => toast.error(err.message),
  });
  const live = new Date(e.startsAt) <= new Date() && new Date(e.endsAt) >= new Date();
  return (
    <Card className="flex items-center gap-3 p-3.5">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-yellow-soft text-orange-ink"><CalendarDays className="size-6" aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{e.name} {live && <Pill tone="orange" className="ml-1 align-middle">Live</Pill>}</p>
        <p className="t-caption">{formatEventDate(e.startsAt)} · {e.going} going{e.capacity ? ` / ${e.capacity}` : ""}</p>
      </div>
      <Button size="sm" variant={going ? "teal" : "secondary"} onClick={() => join.mutate()} loading={join.isPending}>{going ? "Going" : "RSVP"}</Button>
    </Card>
  );
}

function PlaceSkeleton() {
  return (
    <div className="mx-auto max-w-2xl" aria-busy aria-label="Loading place">
      <Skeleton className="h-72 w-full rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="mt-4 h-24 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    </div>
  );
}
