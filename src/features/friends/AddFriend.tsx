"use client";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AtSign, RefreshCw } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs } from "@/components/ui/Tabs";
import { toast } from "@/components/ui/Toast";
import { CodeScanner } from "@/features/scan/CodeScanner";
import { useMe } from "@/hooks/queries";
import { useSay, useT } from "@/i18n";
import { api } from "@/lib/api";
import { readScan } from "@/lib/scan";
import type { PersonDTO } from "@/types/dto";

interface MyCode { username: string; code: string; expiresAt: string; qrSvg: string }
type Way = "mine" | "scan" | "name";

/** Shared by this sheet and the scan screen. */
export function useAddFriend(onDone?: () => void) {
  const t = useT();
  const say = useSay();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { username: string; code?: string }) => api<{ status: "friends" | "asked"; person: PersonDTO }>("/api/friends", { body }),
    onSuccess: (r) => {
      toast.success(r.status === "friends" ? t("You and {name} are friends!", { name: r.person.displayName }) : t("Asked! {name} can answer in LIBO.", { name: r.person.displayName }));
      for (const k of ["friends", "me", "leaderboard"]) void qc.invalidateQueries({ queryKey: [k] });
      onDone?.();
    },
    onError: (e) => toast.error(say(e.message)),
  });
}

export function AddFriend({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const me = useMe();
  const [way, setWay] = useState<Way>("mine");
  const [username, setUsername] = useState("");
  const add = useAddFriend(onClose);
  const code = useQuery({ queryKey: ["friend-code"], queryFn: () => api<MyCode>("/api/friends/code"), enabled: open && way === "mine", staleTime: 0, gcTime: 0, refetchInterval: 4 * 60_000 });
  useEffect(() => {
    if (!open) return;
    setWay("mine");
    setUsername("");
  }, [open]);
  const onText = (text: string) => {
    if (add.isPending) return;
    const s = readScan(text);
    if (s.kind === "friend") add.mutate({ username: s.username, code: s.code });
    else toast.error(t("That isn't a friend's code. In their LIBO: Friends, then Add a friend."));
  };
  return (
    <BottomSheet open={open} onClose={onClose} title={t("Add a friend")}>
      <div className="px-5 pb-7">
        <h2 className="t-heading">{t("Add a friend")}</h2>
        <Tabs className="mt-4" value={way} onChange={setWay} tabs={[{ value: "mine", label: t("My code") }, { value: "scan", label: t("Scan theirs") }, { value: "name", label: t("Username") }]} />
        {way === "mine" && (
          <div className="pt-6 text-center">
            {code.isError ? (
              <Button variant="secondary" onClick={() => code.refetch()} icon={<RefreshCw className="size-4" aria-hidden />}>{t("Try again")}</Button>
            ) : code.data ? (
              <div className="mx-auto w-60 rounded-3xl bg-white p-3 shadow-card ring-1 ring-line [&_svg]:h-auto [&_svg]:w-full" role="img" aria-label={t("Your friend code")} dangerouslySetInnerHTML={{ __html: code.data.qrSvg }} />
            ) : <Skeleton className="mx-auto size-60 rounded-3xl" />}
            <p className="mt-4 font-display text-xl font-semibold">{me.data?.profile.displayName}</p>
            <p className="text-ink-soft">@{me.data?.profile.username}</p>
            <p className="mx-auto mt-3 max-w-xs text-[15px]">{t("Let your friend scan this with LIBO and you're friends at once.")}</p>
          </div>
        )}
        {way === "scan" && <div className="pt-5"><CodeScanner onText={onText} paused={add.isPending} hint={t("Point at the code on their phone")} /></div>}
        {way === "name" && (
          <form className="pt-5" onSubmit={(e) => { e.preventDefault(); add.mutate({ username: username.trim() }); }}>
            <Field label={t("Their username")} value={username} maxLength={24} autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => setUsername(e.target.value)} icon={<AtSign className="size-5" aria-hidden />} hint={t("They get a request and decide.")} />
            <Button type="submit" className="mt-5" size="lg" block loading={add.isPending} disabled={username.trim().replace(/^@/, "").length < 3}>{t("Ask to be friends")}</Button>
          </form>
        )}
      </div>
    </BottomSheet>
  );
}
