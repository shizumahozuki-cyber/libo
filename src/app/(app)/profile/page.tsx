"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Award, Bell, ChevronRight, Flame, Settings, Store, Trophy, Users, BookOpen, Shield } from "lucide-react";
import { useMe, useCollection } from "@/hooks/queries";
import { api } from "@/lib/api";
import { Avatar } from "@/components/ui/Avatar";
import { Card, SectionHeader } from "@/components/ui/Card";
import { XPBar } from "@/components/ui/ProgressBar";
import { KinArt } from "@/features/kins/art/KinArt";
import { RarityBadge } from "@/components/ui/Badge";
import { BadgeIcon } from "@/components/ui/icons";
import { ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/cn";

interface BadgeRow { slug: string; name: string; description: string; icon: string; tier: number; earnedAt: string | null; progress: { current: number; target: number } | null }

export default function ProfilePage() {
  const me = useMe();
  const kins = useCollection();
  const badges = useQuery({ queryKey: ["badges"], queryFn: () => api<{ badges: BadgeRow[] }>("/api/badges") });
  const activity = useQuery({ queryKey: ["activity"], queryFn: () => api<{ items: { id: string; amount: number; reason: string; createdAt: string }[] }>("/api/activity") });
  if (me.isPending) return <div className="space-y-4 p-4 pt-10"><Skeleton className="h-40" /><Skeleton className="h-32" /></div>;
  if (me.isError || !me.data) return <ErrorState error={me.error} onRetry={() => me.refetch()} className="pt-20" />;
  const m = me.data;
  const owned = kins.data?.entries.filter((e) => e.owned) ?? [];
  return (
    <div className="mx-auto max-w-2xl px-4 pb-6">
      <div className="flex justify-end gap-2 pt-4 pt-safe">
        <Link href="/notifications" className="relative inline-flex size-11 items-center justify-center rounded-full bg-white shadow-soft" aria-label="Notifications">
          <Bell className="size-5" />{m.unreadNotifications > 0 && <span className="absolute right-2 top-2 size-2.5 rounded-full bg-coral ring-2 ring-white" />}
        </Link>
        <Link href="/settings" className="inline-flex size-11 items-center justify-center rounded-full bg-white shadow-soft" aria-label="Settings"><Settings className="size-5" /></Link>
      </div>

      {/* Explorer identity */}
      <Card className="relative mt-3 overflow-hidden p-5">
        <div className="absolute -right-10 -top-10 size-44 rounded-full bg-orange-soft" aria-hidden />
        <div className="relative flex items-center gap-4">
          <Avatar name={m.profile.displayName} src={m.profile.avatarUrl} size={76} ring />
          <div className="min-w-0 flex-1">
            <h1 className="t-heading truncate uppercase tracking-wide">{m.profile.displayName}</h1>
            <p className="font-display text-base font-semibold text-orange-deep">Level {m.level.level} {m.level.title}</p>
            <p className="t-caption">@{m.profile.username}{m.profile.city ? ` · ${m.profile.city.name}` : ""}</p>
          </div>
          {m.activeKin && (
            <Link href={`/kins/${m.activeKin.id}`} className="hidden shrink-0 sm:block" aria-label={`Buddy ${m.activeKin.name}`}><KinArt artworkKey={m.activeKin.artworkKey} size={84} float /></Link>
          )}
        </div>
        {m.profile.bio && <p className="t-body relative mt-3 text-ink-soft">{m.profile.bio}</p>}
        <div className="relative mt-4"><XPBar level={m.level.level} ratio={m.level.ratio} xpToNext={m.level.xpToNext} title={`${m.level.totalXp.toLocaleString()} XP total`} /></div>
        <dl className="relative mt-5 grid grid-cols-3 gap-2 text-center">
          {[
            ["Places discovered", m.stats.placesVisited],
            ["Kins collected", m.stats.kinsCollected],
            ["Neighbourhoods", m.stats.neighborhoods],
          ].map(([l, v]) => (
            <div key={l} className="rounded-2xl bg-cream px-2 py-3">
              <dd className="font-display text-2xl font-bold">{v}</dd>
              <dt className="text-[11px] font-semibold leading-tight text-ink-soft">{l}</dt>
            </div>
          ))}
        </dl>
        <div className="relative mt-3 flex items-center justify-between rounded-2xl bg-dark px-4 py-3 text-cream">
          <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-display font-semibold"><Flame className="size-5 text-orange" aria-hidden /> {m.streak.current}-day streak</span>
          <span className="text-right text-xs text-cream/70">Best {m.streak.longest} · {m.stats.followers} followers · {m.stats.following} following</span>
        </div>
      </Card>

      {m.businesses.length > 0 && (
        <Link href="/business" className="mt-3 flex items-center gap-3 rounded-card bg-teal p-4 text-white shadow-press-teal">
          <Store className="size-6" aria-hidden /><span className="flex-1 font-display font-semibold">Business dashboard</span><ChevronRight className="size-5" />
        </Link>
      )}
      {["ADMIN", "SUPER_ADMIN", "MODERATOR"].includes(m.role) && (
        <Link href="/admin" className="mt-3 flex items-center gap-3 rounded-card bg-dark p-4 text-cream shadow-press-dark">
          <Shield className="size-6" aria-hidden /><span className="flex-1 font-display font-semibold">Admin console</span><ChevronRight className="size-5" />
        </Link>
      )}

      {/* Kins */}
      <section className="mt-7">
        <SectionHeader title="Kin collection" subtitle={kins.data ? `${kins.data.owned} of ${kins.data.total} found` : undefined} action={<Link href="/kins" className="text-sm font-semibold text-orange-deep">See all</Link>} />
        <div className="scrollbar-none -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
          {owned.map(({ species, owned: o }) => {
            const evo = species.evolutions.find((e) => e.stage === o!.stage) ?? species.evolutions[0]!;
            return (
              <Link key={species.id} href={`/kins/${o!.id}`} className="w-32 shrink-0 rounded-card bg-white p-2.5 text-center shadow-card">
                <KinArt artworkKey={evo.artworkKey} size={100} />
                <p className="truncate font-display font-semibold">{species.name}</p>
                <p className="text-xs font-semibold text-ink-soft">Lv {o!.level}</p>
                <RarityBadge rarity={species.rarity} className="mt-1 !px-2 !py-0.5" />
              </Link>
            );
          })}
          {owned.length === 0 && <p className="t-caption px-1">Your collection is waiting for its first adventure.</p>}
        </div>
      </section>

      {/* Quick links */}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <QuickLink href="/passport" icon={<BookOpen className="size-6" />} title="LIBO Passport" sub="City progress" tone="bg-purple" />
        <QuickLink href="/leaderboard" icon={<Trophy className="size-6" />} title="Leaderboard" sub="This week" tone="bg-yellow text-dark" />
      </div>

      {/* Badges */}
      <section className="mt-7">
        <SectionHeader title="Badges" subtitle={badges.data ? `${badges.data.badges.filter((b) => b.earnedAt).length} earned` : undefined} />
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {badges.data?.badges.map((b) => (
            <div key={b.slug} className={cn("flex flex-col items-center rounded-card bg-white p-3 text-center shadow-card", !b.earnedAt && "opacity-60")} title={b.description}>
              <span className={cn("flex size-12 items-center justify-center rounded-2xl", b.earnedAt ? "bg-yellow text-dark shadow-[0_3px_0_#c99a2e]" : "bg-ink/5 text-ink-faint")}>
                <BadgeIcon name={b.icon} className="size-6" />
              </span>
              <p className="mt-2 text-xs font-semibold leading-tight">{b.name}</p>
              {!b.earnedAt && b.progress && <p className="mt-0.5 text-[10px] font-semibold text-ink-soft">{b.progress.current}/{b.progress.target}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* Activity */}
      <section className="mt-7">
        <SectionHeader title="Recent XP" />
        <Card className="divide-y divide-line px-4">
          {activity.data?.items.slice(0, 8).map((a) => (
            <div key={a.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0"><p className="truncate text-sm font-semibold">{a.reason}</p><p className="t-caption">{timeAgo(a.createdAt)}</p></div>
              <span className="shrink-0 font-display font-bold text-teal-deep">+{a.amount}</span>
            </div>
          ))}
          {activity.data?.items.length === 0 && <p className="t-caption py-4">No XP yet — your first check-in is waiting.</p>}
        </Card>
      </section>
      <p className="t-caption mt-6 flex items-center justify-center gap-1.5"><Users className="size-4" aria-hidden /> Friends & activity feed are coming soon.</p>
      <span className="sr-only"><Award /></span>
    </div>
  );
}

function QuickLink({ href, icon, title, sub, tone }: { href: string; icon: React.ReactNode; title: string; sub: string; tone: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-card bg-white p-3.5 shadow-card">
      <span className={cn("flex size-12 items-center justify-center rounded-2xl text-white", tone)}>{icon}</span>
      <span><span className="block font-display font-semibold">{title}</span><span className="t-caption">{sub}</span></span>
    </Link>
  );
}
