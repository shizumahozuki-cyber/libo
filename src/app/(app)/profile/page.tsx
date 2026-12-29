"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bell, BookOpen, ChevronRight, Flame, Settings, Shield, Store, Trophy, UserPlus } from "lucide-react";
import { useCollection, useFriends, useMe } from "@/hooks/queries";
import { Avatar } from "@/components/ui/Avatar";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Card, SectionHeader } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/States";
import { ProgressBar, XPBar } from "@/components/ui/ProgressBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { Cap } from "@/features/badges/Cap";
import { KinArt } from "@/features/kins/art/KinArt";
import { useSettled } from "@/hooks/useSettled";
import { useLang, useSay, useT } from "@/i18n";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/cn";

interface BadgeRow { slug: string; name: string; description: string; icon: string; tier: number; earnedAt: string | null; progress: { current: number; target: number } | null }

export default function ProfilePage() {
  const t = useT();
  const say = useSay();
  const { lang, locale } = useLang();
  const me = useMe();
  const kins = useCollection();
  const friends = useFriends();
  const badges = useQuery({ queryKey: ["badges"], queryFn: () => api<{ badges: BadgeRow[] }>("/api/badges") });
  const activity = useQuery({ queryKey: ["activity"], queryFn: () => api<{ items: { id: string; amount: number; reason: string; createdAt: string }[] }>("/api/activity") });
  const [badge, setBadge] = useState<BadgeRow | null>(null);
  const settled = useSettled();
  if (me.isPending) return <div className="space-y-4 p-4 pt-10"><Skeleton className="h-40" /><Skeleton className="h-32" /></div>;
  if (me.isError || !me.data) return <ErrorState error={me.error} onRetry={() => me.refetch()} className="pt-20" />;
  const m = me.data;
  const owned = kins.data?.entries.filter((e) => e.owned) ?? [];
  const caps = [...(badges.data?.badges ?? [])].sort((a, b) => Number(Boolean(b.earnedAt)) - Number(Boolean(a.earnedAt)));
  const asking = friends.data?.incoming[0];
  return (
    <div className="mx-auto max-w-2xl px-4 pb-6">
      <div className="flex justify-end gap-2 pt-4 pt-safe">
        <Link href="/notifications" className="relative inline-flex size-12 items-center justify-center rounded-2xl bg-white shadow-soft" aria-label={m.unreadNotifications ? t("Notifications, {n} new", { n: m.unreadNotifications }) : t("Notifications")}><Bell className="size-5" aria-hidden />{m.unreadNotifications > 0 && <span className="absolute right-2.5 top-2.5 size-2.5 rounded-full bg-coral ring-2 ring-white" />}</Link>
        <Link href="/settings" className="inline-flex size-12 items-center justify-center rounded-2xl bg-white shadow-soft" aria-label={t("Settings")}><Settings className="size-5" aria-hidden /></Link>
      </div>

      <Card className="relative mt-3 p-5">
        <div className="flex items-start gap-4">
          <Avatar name={m.profile.displayName} src={m.profile.avatarUrl} size={76} />
          <div className="min-w-0 flex-1 pr-20"><h1 className="t-heading truncate">{m.profile.displayName}</h1><p className="truncate text-ink-soft">@{m.profile.username}{m.profile.city ? `, ${m.profile.city.name}` : ""}</p><p className="font-display font-semibold text-orange-ink">{say(m.level.title)}</p></div>
          {m.activeKin && <Link href={`/kins/${m.activeKin.id}`} className="absolute -top-2 right-3" aria-label={t("{kin} is with you", { kin: m.activeKin.name })}><KinArt artworkKey={m.activeKin.artworkKey} size={112} float /></Link>}
        </div>
        {m.profile.bio && <p className="mt-3">{m.profile.bio}</p>}
        <div className="mt-4"><XPBar level={m.level.level} ratio={m.level.ratio} xpToNext={m.level.xpToNext} title={t("{n} XP so far", { n: m.level.totalXp.toLocaleString("en-PH") })} /></div>
        <dl className="mt-5 grid grid-cols-3 text-center">
          {[[m.stats.placesVisited === 1 ? t("place") : t("places"), m.stats.placesVisited], [t("Kins"), m.stats.kinsCollected], [t("days in a row"), m.streak.current]].map(([label, n], i) => (
            <div key={String(label)} className={cn("flex flex-col-reverse", i > 0 && "border-l border-line")}><dt className="text-sm text-ink-soft">{label}</dt><dd className="inline-flex items-center justify-center gap-1 font-display text-3xl font-semibold tabular-nums">{i === 2 && Number(n) > 0 && <Flame className="size-6 fill-orange text-orange" aria-hidden />}{n}</dd></div>
          ))}
        </dl>
      </Card>

      {m.businesses.length > 0 && <Shortcut href="/business" className="mt-3 bg-teal" icon={<Store className="size-6" aria-hidden />} title={m.businesses.length === 1 ? m.businesses[0]!.name : t("My places")} />}
      {["ADMIN", "SUPER_ADMIN", "MODERATOR"].includes(m.role) && <Shortcut href="/admin" className="mt-3 bg-dark text-cream" icon={<Shield className="size-6" aria-hidden />} title={t("LIBO staff")} />}

      <Link href="/friends" className="mt-3 flex min-h-18 items-center gap-3 rounded-card bg-white px-4 py-3 shadow-card">
        {friends.data?.friends.length ? (
          <span className="flex shrink-0 -space-x-3">{friends.data.friends.slice(0, 3).map((f) => <Avatar key={f.id} name={f.displayName} src={f.avatarUrl} size={44} className="ring-3 ring-white" />)}</span>
        ) : <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-yellow"><UserPlus className="size-6" aria-hidden /></span>}
        <span className="min-w-0 flex-1"><span className="block font-display text-lg font-semibold leading-tight">{t("Friends")}</span><span className={cn("block truncate text-[15px]", asking ? "font-semibold text-orange-ink" : "text-ink-soft")}>{asking ? t("{name} wants to be friends", { name: asking.displayName }) : friends.data?.friends.length ? t(friends.data.friends.length === 1 ? "{n} friend" : "{n} friends", { n: friends.data.friends.length }) : t("Go together, earn more")}</span></span>
        <ChevronRight className="size-5 text-ink-faint" aria-hidden />
      </Link>

      <section className="mt-8">
        <SectionHeader title={t("My Kins")} action={<Link href="/kins" className="-my-3 inline-flex min-h-11 items-center font-semibold text-orange-ink">{t("See all")}</Link>} />
        <div className="scrollbar-none -mx-4 flex gap-3 overflow-x-auto px-4 pb-3">
          {owned.map(({ species, owned: o }) => {
            const evo = species.evolutions.find((e) => e.stage === o!.stage) ?? species.evolutions[0]!;
            return <Link key={species.id} href={`/kins/${o!.id}`} className="w-34 shrink-0 rounded-card bg-white px-2.5 pb-3 pt-2 text-center shadow-card"><KinArt artworkKey={evo.artworkKey} size={104} className="mx-auto" /><span className="block truncate font-display text-lg font-semibold">{species.name}</span><span className="block text-sm text-ink-soft">{o!.status === "MAXED" ? t("Grown") : t("Lv {n}", { n: o!.level })}</span></Link>;
          })}
          {kins.isSuccess && owned.length === 0 && <p className="px-1 text-ink-soft">{t("Your first Kin is waiting at a place near you.")}</p>}
        </div>
      </section>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <Shortcut href="/passport" className="bg-purple-soft" icon={<BookOpen className="size-6" aria-hidden />} title={t("Passport")} />
        <Shortcut href="/leaderboard" className="bg-yellow-soft" icon={<Trophy className="size-6" aria-hidden />} title={t("Ranking")} />
      </div>

      {settled && <section className="mt-8">
        <SectionHeader title={t("Badges")} subtitle={badges.data ? t("{n} of {max}", { n: badges.data.badges.filter((b) => b.earnedAt).length, max: badges.data.badges.length }) : undefined} />
        <div className="grid grid-cols-4 gap-x-2 gap-y-4">
          {caps.map((b) => <button type="button" key={b.slug} onClick={() => setBadge(b)} className="flex flex-col items-center text-center"><Cap icon={b.icon} tier={b.tier} earned={Boolean(b.earnedAt)} size={72} /><span className={cn("mt-1.5 text-[13px] font-semibold leading-tight", !b.earnedAt && "text-ink-soft")}>{say(b.name)}</span></button>)}
        </div>
      </section>}

      <section className="mt-8">
        <SectionHeader title={t("Latest XP")} />
        <Card className="px-4 py-1">
          {activity.data?.items.slice(0, 6).map((a) => <div key={a.id} className="flex items-center justify-between gap-3 border-t border-line py-3 first:border-0"><span className="min-w-0"><span className="block truncate font-semibold">{say(a.reason)}</span><span className="t-caption">{timeAgo(a.createdAt, undefined, lang)}</span></span><span className="shrink-0 font-display text-lg font-semibold text-teal-ink">+{a.amount}</span></div>)}
          {activity.data?.items.length === 0 && <p className="py-4 text-ink-soft">{t("Your first check-in starts the count.")}</p>}
        </Card>
      </section>

      <BottomSheet open={Boolean(badge)} onClose={() => setBadge(null)} title={badge ? say(badge.name) : undefined}>
        {badge && (
          <div className="px-6 pb-9 text-center">
            <Cap icon={badge.icon} tier={badge.tier} earned={Boolean(badge.earnedAt)} size={132} />
            <h2 className="t-heading mt-3">{say(badge.name)}</h2>
            <p className="mt-1.5">{say(badge.description)}</p>
            {badge.earnedAt ? <p className="mt-2 font-semibold text-teal-ink">{t("Yours since {day}", { day: new Date(badge.earnedAt).toLocaleDateString(locale, { month: "long", day: "numeric", year: "numeric" }) })}</p> : badge.progress && <div className="mx-auto mt-4 max-w-56"><ProgressBar value={badge.progress.current / badge.progress.target} label={say(badge.name)} /><p className="mt-1.5 text-sm font-semibold">{t("{n} of {max}", { n: badge.progress.current, max: badge.progress.target })}</p></div>}
          </div>
        )}
      </BottomSheet>
    </div>
  );
}

function Shortcut({ href, icon, title, className }: { href: string; icon: React.ReactNode; title: string; className?: string }) {
  return <Link href={href} className={cn("flex min-h-16 items-center gap-3 rounded-card px-4 font-display text-lg font-semibold transition active:scale-[0.98]", className)}>{icon}<span className="min-w-0 flex-1 truncate">{title}</span><ChevronRight className="size-5 opacity-60" aria-hidden /></Link>;
}
