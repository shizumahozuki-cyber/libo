"use client";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, UserPlus, X } from "lucide-react";
import { BackLink } from "@/components/BackLink";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { toast } from "@/components/ui/Toast";
import { KinArt } from "@/features/kins/art/KinArt";
import { useFriends, useMe } from "@/hooks/queries";
import { useLang, useSay, useT } from "@/i18n";
import { api } from "@/lib/api";
import type { FriendDTO, PersonDTO } from "@/types/dto";
import { AddFriend } from "./AddFriend";
import { FriendSheet } from "./FriendSheet";
import { visitDay } from "./words";

export function FriendsScreen() {
  const t = useT();
  const me = useMe();
  const q = useFriends();
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const d = q.data;
  return (
    <div className="mx-auto max-w-2xl px-4 pb-6">
      <header className="pb-4 pt-5 pt-safe">
        <BackLink href="/profile" label={t("Profile")} />
        <h1 className="t-display mt-1">{t("Friends")}</h1>
      </header>
      {q.isPending ? <Skeleton className="h-72" /> : q.isError || !d ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : (
        <div className="space-y-4">
          {d.incoming.map((p) => <Request key={p.id} p={p} />)}
          {d.friends.length ? <Together xp={d.together.xp} minutes={d.together.minutes} mine={me.data?.activeKin?.artworkKey} theirs={d.friends[0]!.buddy?.artworkKey} /> : <NoFriends xp={d.together.xp} minutes={d.together.minutes} mine={me.data?.activeKin?.artworkKey} />}
          {d.friends.length > 0 && (
            <Card className="overflow-hidden p-2">
              <h2 className="px-3 pb-1 pt-2 font-display text-lg font-semibold">{t("Places this week")}</h2>
              <ul>
                {/* You're in the list too, so it's about going out together, not about winning. */}
                {[...d.friends.map((f) => ({ f, n: f.placesThisWeek })), { f: null, n: d.me.placesThisWeek }].sort((a, b) => (b.n ?? -1) - (a.n ?? -1)).map(({ f, n }) => (f ? <Row key={f.id} f={f} n={n} onOpen={() => setOpenId(f.id)} /> : (
                  <li key="me" className="flex items-center gap-3 rounded-2xl bg-cream px-3 py-2.5">
                    <Avatar name={me.data?.profile.displayName ?? "?"} src={me.data?.profile.avatarUrl} size={48} />
                    <span className="flex-1 font-semibold">{t("You")}</span>
                    <Count n={n} />
                    <span className="w-5" />
                  </li>
                )))}
              </ul>
            </Card>
          )}
          <Button size="lg" block icon={<UserPlus className="size-5" aria-hidden />} onClick={() => setAdding(true)}>{t("Add a friend")}</Button>
          {d.outgoing.length > 0 && <section className="pt-2"><h2 className="px-1 font-semibold text-ink-soft">{t("Waiting for an answer")}</h2><ul className="mt-2 space-y-2">{d.outgoing.map((p) => <Outgoing key={p.id} p={p} />)}</ul></section>}
          <p className="t-caption px-1 pt-2 text-center">{t("Friends never see where you are now. A visit shows the day after, and only if you share it.")} <Link href="/settings" className="font-semibold text-orange-ink underline underline-offset-4">{t("Change what you share")}</Link></p>
        </div>
      )}
      <AddFriend open={adding} onClose={() => setAdding(false)} />
      <FriendSheet friend={d?.friends.find((f) => f.id === openId) ?? null} onClose={() => setOpenId(null)} />
    </div>
  );
}

const Count = ({ n }: { n: number | null }) => <span className="font-display text-2xl font-semibold tabular-nums">{n ?? "–"}</span>;

function Row({ f, n, onOpen }: { f: FriendDTO; n: number | null; onOpen: () => void }) {
  const t = useT();
  const { locale } = useLang();
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-cream active:scale-[0.99]">
        <span className="relative shrink-0"><Avatar name={f.displayName} src={f.avatarUrl} size={48} />{f.buddy && <span className="absolute -bottom-2 -right-3 flex size-8 items-center justify-center rounded-full bg-white shadow-soft"><KinArt artworkKey={f.buddy.artworkKey} size={28} /></span>}</span>
        <span className="min-w-0 flex-1 pl-1.5"><span className="block truncate font-semibold">{f.displayName}</span><span className="t-caption line-clamp-2 leading-snug">{f.last ? `${f.last.place.name}, ${visitDay(f.last.day, t, locale)}` : f.buddy ? t("with {kin}", { kin: f.buddy.name }) : `@${f.username}`}</span></span>
        <Count n={n} />
        <ChevronRight className="size-5 text-ink-faint" aria-hidden />
      </button>
    </li>
  );
}

function useAnswer() {
  const say = useSay();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, yes }: { id: string; yes: boolean }) => api(`/api/friends/${id}`, { method: yes ? "POST" : "DELETE" }),
    onSuccess: () => { for (const k of ["friends", "me", "leaderboard"]) void qc.invalidateQueries({ queryKey: [k] }); },
    onError: (e) => toast.error(say(e.message)),
  });
}

export function Request({ p }: { p: PersonDTO }) {
  const t = useT();
  const answer = useAnswer();
  return (
    <Card className="flex flex-wrap items-center gap-3 p-4">
      <Avatar name={p.displayName} src={p.avatarUrl} size={48} />
      <p className="min-w-40 flex-1 font-semibold leading-snug">{t("{name} wants to be friends", { name: p.displayName })}</p>
      <div className="flex gap-2">
        <Button size="sm" variant="ghost" disabled={answer.isPending} onClick={() => answer.mutate({ id: p.id, yes: false })}>{t("No")}</Button>
        <Button size="sm" variant="teal" loading={answer.isPending && answer.variables?.yes} onClick={() => answer.mutate({ id: p.id, yes: true })}>{t("Yes, add")}</Button>
      </div>
    </Card>
  );
}

function Outgoing({ p }: { p: PersonDTO }) {
  const t = useT();
  const answer = useAnswer();
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-white/70 py-2 pl-3 pr-1"><Avatar name={p.displayName} src={p.avatarUrl} size={36} /><span className="min-w-0 flex-1 truncate font-semibold">{p.displayName} <span className="font-normal text-ink-soft">@{p.username}</span></span><button type="button" disabled={answer.isPending} onClick={() => answer.mutate({ id: p.id, yes: false })} aria-label={t("Take back your request to {name}", { name: p.displayName })} className="flex size-11 items-center justify-center text-ink-soft"><X className="size-5" aria-hidden /></button></li>
  );
}

/** The reason to have friends here: someone to have a coffee with. */
function Together({ xp, minutes, mine = "bigbrew-1", theirs = "maya-1" }: { xp: number; minutes: number; mine?: string; theirs?: string }) {
  const t = useT();
  return (
    <div className="flex items-center gap-1 rounded-card bg-yellow px-4 py-3.5">
      <span className="flex shrink-0 items-end"><KinArt artworkKey={mine} size={68} /><KinArt artworkKey={theirs} size={68} className="-ml-5" /></span>
      <p className="pl-2 text-[15px] leading-snug"><b className="font-display text-lg font-semibold">{t("Better together")}</b><br />{minutes === 60 ? t("Check in at the same place within an hour and you each get {n} XP.", { n: xp }) : t("Check in at the same place within {m} minutes and you each get {n} XP.", { n: xp, m: minutes })}</p>
    </div>
  );
}

function NoFriends({ xp, minutes, mine = "bigbrew-1" }: { xp: number; minutes: number; mine?: string }) {
  const t = useT();
  return (
    <div className="rounded-card bg-yellow px-6 pb-7 pt-5 text-center">
      <div className="flex items-end justify-center"><KinArt artworkKey={mine} size={120} /><KinArt artworkKey="maya-1" size={120} className="-ml-6" silhouette /></div>
      <h2 className="t-heading mt-2">{t("Bring someone along")}</h2>
      <p className="mx-auto mt-1.5 max-w-xs">{minutes === 60 ? t("Check in at the same place within an hour and you each get {n} XP.", { n: xp }) : t("Check in at the same place within {m} minutes and you each get {n} XP.", { n: xp, m: minutes })} {t("You can also send each other snacks for your Kins.")}</p>
    </div>
  );
}
