"use client";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LogOut, MailWarning } from "lucide-react";
import { useMe } from "@/hooks/queries";
import { api } from "@/lib/api";
import { BackLink } from "@/components/BackLink";
import { Card, SectionHeader } from "@/components/ui/Card";
import { Switch } from "@/components/ui/Field";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { toast } from "@/components/ui/Toast";
import { useLocationStore } from "@/features/location/store";
import type { MeDTO } from "@/types/dto";

type Privacy = MeDTO["profile"]["privacy"];

export default function SettingsPage() {
  const me = useMe();
  const qc = useQueryClient();
  const router = useRouter();
  const clearLocation = useLocationStore((s) => s.setPosition);
  const update = useMutation({
    mutationFn: (patch: Partial<Privacy>) => api<MeDTO>("/api/me", { method: "PATCH", body: patch }),
    onSuccess: (d) => qc.setQueryData(["me"], d),
    onError: (e) => toast.error(e.message),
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
  const resend = useMutation({ mutationFn: () => api("/api/auth/resend-verification", { method: "POST" }), onSuccess: () => toast.success("Verification email sent") });
  if (!me.data) return <div className="p-4 pt-10"><Skeleton className="h-80" /></div>;
  const p = me.data.profile.privacy;
  const set = (patch: Partial<Privacy>) => update.mutate(patch);
  return (
    <div className="mx-auto max-w-2xl px-4 pb-8">
      <header className="pb-4 pt-5 pt-safe"><BackLink href="/profile" label="Profile" /><h1 className="t-display mt-2">Settings</h1></header>
      {!me.data.emailVerified && (
        <Card className="mb-4 flex items-center gap-3 p-4">
          <MailWarning className="size-6 text-orange" aria-hidden />
          <p className="flex-1 text-sm font-medium">Verify <b>{me.data.email}</b> to secure your account.</p>
          <Button size="sm" variant="secondary" onClick={() => resend.mutate()} loading={resend.isPending}>Resend</Button>
        </Card>
      )}
      <SectionHeader title="Location" />
      <Card className="divide-y divide-line px-4">
        <Switch checked={p.locationEnabled} onChange={(v) => { set({ locationEnabled: v }); if (!v) clearLocation(null); }} label="Use my location" description="Only while LIBO is open — to show nearby places and verify check-ins." />
        <div className="py-3"><p className="font-semibold">Background location</p><p className="t-caption">Off. LIBO never tracks you in the background.</p></div>
      </Card>
      <div className="mt-6"><SectionHeader title="Privacy" /></div>
      <Card className="divide-y divide-line px-4">
        <div className="py-3">
          <p className="mb-2 font-semibold">Who can see my profile</p>
          <Tabs value={p.visibility} onChange={(v) => set({ visibility: v })} tabs={[{ value: "PUBLIC", label: "Everyone" }, { value: "FOLLOWERS", label: "Followers" }, { value: "PRIVATE", label: "Only me" }]} />
          <p className="t-caption mt-2">Your precise location is never shown to anyone.</p>
        </div>
        <Switch checked={p.shareActivity} onChange={(v) => set({ shareActivity: v })} label="Share my activity" description="Let followers see your discoveries and Kins." />
        <Switch checked={p.allowFriendRequests} onChange={(v) => set({ allowFriendRequests: v })} label="Allow follow requests" />
        <Switch checked={p.personalizedRecs} onChange={(v) => set({ personalizedRecs: v })} label="Personalized recommendations" description="Use your interests to tailor Explore." />
      </Card>
      <div className="mt-6"><SectionHeader title="Notifications" /></div>
      <Card className="px-4"><Switch checked={p.notificationsEnabled} onChange={(v) => set({ notificationsEnabled: v })} label="Notifications" description="Kin level-ups, rewards, quests and nearby events." /></Card>
      <Button className="mt-8" variant="secondary" block onClick={() => logout.mutate()} loading={logout.isPending} icon={<LogOut className="size-5" />}>Sign out</Button>
      <p className="t-caption mt-4 text-center">LIBO v0.1 · Signed in as {me.data.email}</p>
    </div>
  );
}
