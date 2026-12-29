"use client";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LogOut, MailWarning } from "lucide-react";
import { useMe } from "@/hooks/queries";
import { useLocationStore } from "@/features/location/store";
import { BackLink } from "@/components/BackLink";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Switch } from "@/components/ui/Field";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs } from "@/components/ui/Tabs";
import { toast } from "@/components/ui/Toast";
import { Rich, useSay, useT } from "@/i18n";
import { LangSwitch } from "@/i18n/LangSwitch";
import { api } from "@/lib/api";
import type { MeDTO } from "@/types/dto";

type Privacy = MeDTO["profile"]["privacy"];

export default function SettingsPage() {
  const t = useT();
  const say = useSay();
  const me = useMe();
  const qc = useQueryClient();
  const router = useRouter();
  const forgetLocation = useLocationStore((s) => s.setPosition);
  const update = useMutation({
    mutationFn: (patch: Partial<Privacy>) => api<MeDTO>("/api/me", { method: "PATCH", body: patch }),
    onSuccess: (d) => qc.setQueryData(["me"], d),
    onError: (e) => toast.error(say(e.message)),
  });
  const logout = useMutation({
    mutationFn: () => api("/api/auth/logout", { method: "POST" }),
    onSuccess: () => {
      qc.clear();
      try {
        localStorage.removeItem("libo-cache-v1");
      } catch {}
      router.replace("/welcome");
    },
  });
  const resend = useMutation({ mutationFn: () => api("/api/auth/resend-verification", { method: "POST" }), onSuccess: () => toast.success(t("Email sent")), onError: (e) => toast.error(say(e.message)) });
  if (!me.data) return <div className="p-4 pt-10"><Skeleton className="h-80" /></div>;
  const p = me.data.profile.privacy;
  const set = (patch: Partial<Privacy>) => update.mutate(patch);
  return (
    <div className="mx-auto max-w-2xl px-4 pb-8">
      <header className="pb-4 pt-5 pt-safe"><BackLink href="/profile" label={t("Profile")} /><h1 className="t-display mt-1">{t("Settings")}</h1></header>
      <div className="space-y-4">
        <Card className="p-5"><h2 className="t-subheading">{t("Language")}</h2><LangSwitch className="mt-3 flex w-full" /></Card>
        {!me.data.emailVerified && (
          <Card className="flex items-center gap-3 p-4">
            <MailWarning className="size-6 shrink-0 text-orange-ink" aria-hidden />
            <p className="min-w-0 flex-1 text-[15px]"><Rich text={t("Open the email we sent to {email} to confirm it's you.")} parts={{ email: <b className="break-words">{me.data.email}</b> }} /></p>
            <Button size="sm" variant="secondary" onClick={() => resend.mutate()} loading={resend.isPending}>{t("Send again")}</Button>
          </Card>
        )}
        <Card className="px-5 pb-3 pt-5">
          <h2 className="t-subheading">{t("Location")}</h2>
          <Switch checked={p.locationEnabled} onChange={(v) => { set({ locationEnabled: v }); if (!v) forgetLocation(null); }} label={t("Use my location")} description={t("Only while LIBO is open: to show places near you and confirm check-ins. Never in the background.")} />
        </Card>
        <Card className="divide-y divide-line px-5 pb-2 pt-5">
          <div className="pb-4">
            <h2 className="t-subheading">{t("Who sees my profile")}</h2>
            <Tabs className="mt-3" value={p.visibility} onChange={(v) => set({ visibility: v })} tabs={[{ value: "PUBLIC", label: t("Everyone") }, { value: "FRIENDS", label: t("Friends") }, { value: "PRIVATE", label: t("Only me") }]} />
            <p className="t-caption mt-2.5">{t("Nobody ever sees where you are, whatever you choose.")}</p>
          </div>
          <Switch checked={p.shareActivity} onChange={(v) => set({ shareActivity: v })} label={t("Friends see my visits")} description={t("From the day after, never on the day itself.")} />
          <Switch checked={p.allowFriendRequests} onChange={(v) => set({ allowFriendRequests: v })} label={t("Friend requests by username")} description={t("When it's off, friends can still scan your code.")} />
          <Switch checked={p.personalizedRecs} onChange={(v) => set({ personalizedRecs: v })} label={t("Suggestions for me")} description={t("Uses the interests you picked.")} />
        </Card>
        <Card className="px-5 py-2"><Switch checked={p.notificationsEnabled} onChange={(v) => set({ notificationsEnabled: v })} label={t("Notifications")} description={t("About your Kins, rewards and friends.")} /></Card>
        <Button variant="secondary" size="lg" block onClick={() => logout.mutate()} loading={logout.isPending} icon={<LogOut className="size-5" aria-hidden />}>{t("Sign out")}</Button>
        <p className="t-caption text-center">{me.data.email}</p>
      </div>
    </div>
  );
}
