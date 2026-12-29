"use client";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Flame, MapPin } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { KinArt } from "@/features/kins/art/KinArt";
import { SnackArt } from "@/features/kins/care/SnackArt";
import { SNACK_NAME } from "@/features/kins/care/words";
import { useKin, useMe } from "@/hooks/queries";
import { useLang, useSay, useT } from "@/i18n";
import { api } from "@/lib/api";
import { SNACKS, type Snack } from "@/lib/game/care";
import type { FriendDTO, PantryDTO } from "@/types/dto";
import { cn } from "@/lib/cn";
import { visitDay } from "./words";

/** One friend: who walks with them, where they've been, and a snack to send. */
export function FriendSheet({ friend: f, onClose }: { friend: FriendDTO | null; onClose: () => void }) {
  const t = useT();
  return <BottomSheet open={Boolean(f)} onClose={onClose} title={f ? f.displayName : t("Friend")}>{f && <Inner f={f} onClose={onClose} />}</BottomSheet>;
}

function Inner({ f, onClose }: { f: FriendDTO; onClose: () => void }) {
  const t = useT();
  const say = useSay();
  const { locale } = useLang();
  const qc = useQueryClient();
  const me = useMe();
  // The bag comes with any Kin's page; everyone who can send a snack has at least one Kin.
  const bag = useKin(me.data?.activeKin?.id ?? "");
  const snacks = bag.data?.snacks as PantryDTO | undefined;
  const [sure, setSure] = useState(false);
  const refresh = () => { for (const k of ["friends", "me", "leaderboard", "kin"]) void qc.invalidateQueries({ queryKey: [k] }); };
  const send = useMutation({
    mutationFn: (snack: Snack) => api(`/api/friends/${f.id}/snack`, { body: { snack } }),
    onSuccess: (_r, snack) => { toast.success(t("{snack} sent to {name}!", { snack: t(SNACK_NAME[snack]), name: f.displayName })); refresh(); onClose(); },
    onError: (e) => toast.error(say(e.message)),
  });
  const remove = useMutation({ mutationFn: () => api(`/api/friends/${f.id}`, { method: "DELETE" }), onSuccess: () => { refresh(); onClose(); }, onError: (e) => toast.error(say(e.message)) });
  const mine = SNACKS.filter((s) => (snacks?.[s] ?? 0) > 0);
  return (
    <div className="px-5 pb-7">
      <div className="flex items-center gap-4">
        <Avatar name={f.displayName} src={f.avatarUrl} size={72} />
        <div className="min-w-0 flex-1"><h2 className="t-heading truncate">{f.displayName}</h2><p className="text-ink-soft">@{f.username}, {t("level {n}", { n: f.level })}</p></div>
        {f.buddy && <KinArt artworkKey={f.buddy.artworkKey} size={92} title={f.buddy.name} />}
      </div>
      <ul className="mt-4 space-y-1.5">
        {f.streak > 1 && <li className="flex items-center gap-2.5"><Flame className="size-5 text-orange-ink" aria-hidden /> {t("Out exploring {n} days in a row", { n: f.streak })}</li>}
        {f.last && <li className="flex items-center gap-2.5"><MapPin className="size-5 text-orange-ink" aria-hidden /> <span><Link href={`/place/${f.last.place.slug}`} className="font-semibold underline decoration-orange/50 underline-offset-4">{f.last.place.name}</Link>, {visitDay(f.last.day, t, locale)}</span></li>}
        {f.placesThisWeek === null && <li className="text-ink-soft">{t("{name} keeps visits private.", { name: f.displayName })}</li>}
      </ul>
      <h3 className="mt-6 font-display text-lg font-semibold">{f.snackSent ? t("Snack sent today") : t("Send a snack for {kin}", { kin: f.buddy?.name ?? t("their Kin") })}</h3>
      {f.snackSent ? (
        <p className="mt-1 text-ink-soft">{t("You can send another one tomorrow.")}</p>
      ) : mine.length ? (
        <div className="mt-3 grid grid-flow-col auto-cols-[minmax(0,5.25rem)] gap-2">
          {mine.map((s) => <button type="button" key={s} disabled={send.isPending} onClick={() => send.mutate(s)} aria-label={t("Send {snack}, {n} left", { snack: t(SNACK_NAME[s]).toLowerCase(), n: snacks![s] })} className="relative flex flex-col items-center rounded-2xl bg-cream py-2.5 transition active:scale-95 disabled:opacity-50"><SnackArt snack={s} size={44} /><span className="mt-0.5 text-xs font-semibold leading-tight">{t(SNACK_NAME[s])}</span><span className="absolute right-0.5 top-0.5 min-w-5.5 rounded-full bg-dark px-1 text-center text-xs font-bold leading-[22px] text-cream">{snacks![s]}</span></button>)}
        </div>
      ) : <p className="mt-1 text-ink-soft">{t("Your bag is empty. Every visit brings a new snack.")}</p>}
      <div className="mt-7 border-t border-line pt-3">
        <Button variant="ghost" block className={cn(sure && "text-danger-ink")} loading={remove.isPending} onClick={() => (sure ? remove.mutate() : setSure(true))}>{sure ? t("Yes, remove {name}", { name: f.displayName }) : t("Remove friend")}</Button>
        {sure && <p className="t-caption text-center">{t("They won't be told.")}</p>}
      </div>
    </div>
  );
}
