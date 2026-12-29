"use client";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Clock, QrCode, ScanLine, Eye } from "lucide-react";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { useManage } from "@/features/business/useManage";
import { AnalyticsChart, StatTile } from "@/features/business/AnalyticsChart";
import type { Analytics } from "@/features/business/types";
import { Card, SectionHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/Toast";
import { timeAgo } from "@/lib/format";

export default function Dashboard() {
  return <NeedsBusiness>{(b) => <Inner id={b.id} />}</NeedsBusiness>;
}

function Inner({ id }: { id: string }) {
  const qc = useQueryClient();
  const m = useManage(id);
  const a = useQuery({ queryKey: ["biz-analytics", id, 30], queryFn: () => api<Analytics>(`/api/businesses/${id}/analytics?days=30`) });
  const recent = useQuery({ queryKey: ["biz-redemptions", id], queryFn: () => api<{ items: { id: string; reward: string; explorer: string; at: string }[] }>(`/api/businesses/${id}/redemptions`) });
  const publish = useMutation({
    mutationFn: (v: boolean) => api(`/api/businesses/${id}`, { method: "PATCH", body: { publish: v } }),
    onSuccess: () => { toast.success("Updated"); void qc.invalidateQueries({ queryKey: ["manage", id] }); void qc.invalidateQueries({ queryKey: ["my-businesses"] }); },
    onError: (e) => toast.error(e.message),
  });
  const b = m.data;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="t-display">{b?.name ?? <Skeleton className="h-10 w-64" />}</h1>
        <p className="t-body text-ink-soft">Your LIBO dashboard · last 30 days</p>
      </div>
      {b && b.status !== "VERIFIED" && (
        <Card className="flex items-start gap-3 border-2 border-yellow bg-yellow-soft p-4">
          {b.status === "PENDING" ? <Clock className="size-6 text-[#8a5d00]" /> : <AlertTriangle className="size-6 text-danger" />}
          <div>
            <p className="font-semibold">{b.status === "PENDING" ? "Verification in progress" : `Status: ${b.status.toLowerCase()}`}</p>
            <p className="t-caption">{b.status === "PENDING" ? "Our team is reviewing your registration (usually 1–2 business days). Meanwhile, set up your profile, Kin and rewards." : (b.statusReason ?? "Contact partners@libo.app for help.")}</p>
          </div>
        </Card>
      )}
      {b?.status === "VERIFIED" && (
        <Card className="flex flex-wrap items-center gap-3 p-4">
          {b.publishedAt ? <CheckCircle2 className="size-6 text-teal" /> : <Eye className="size-6 text-ink-soft" />}
          <div className="flex-1"><p className="font-semibold">{b.publishedAt ? "Live on the LIBO map" : "Verified — not yet published"}</p><p className="t-caption">{b.publishedAt ? "Explorers can discover and check in." : "Publish when your profile, Kin and rewards are ready."}</p></div>
          <Button size="sm" variant={b.publishedAt ? "secondary" : "teal"} loading={publish.isPending} onClick={() => publish.mutate(!b.publishedAt)}>{b.publishedAt ? "Unpublish" : "Publish now"}</Button>
          {b.publishedAt && <Link href={`/place/${b.slug}`} className="text-sm font-semibold text-orange-deep">View public page →</Link>}
        </Card>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/business/redeem"><Card className="flex items-center gap-3 bg-dark p-4 text-cream"><ScanLine className="size-7 text-yellow" /><div><p className="font-display text-lg font-semibold">Redeem a reward</p><p className="text-xs text-cream/70">Enter an explorer's code</p></div></Card></Link>
        <Link href="/business/checkin-code"><Card className="flex items-center gap-3 p-4"><QrCode className="size-7 text-orange" /><div><p className="font-display text-lg font-semibold">Check-in code</p><p className="t-caption">Show at your counter</p></div></Card></Link>
      </div>
      {a.data ? (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatTile label="Check-ins" value={a.data.totals.checkins} />
            <StatTile label="Unique visitors" value={a.data.totals.uniqueVisitors} />
            <StatTile label="Repeat visitors" value={a.data.totals.repeatVisitors} hint="Came back 2+ times" />
            <StatTile label="Rewards redeemed" value={a.data.totals.rewardsRedeemed} />
          </div>
          <Card className="p-4"><SectionHeader title="Visits" subtitle="Verified check-ins per day" /><AnalyticsChart series={a.data.series} /></Card>
        </>
      ) : <Skeleton className="h-72" />}
      <Card className="p-4">
        <SectionHeader title="Recent redemptions" />
        {recent.data?.items.length ? (
          <ul className="divide-y divide-line">{recent.data.items.slice(0, 6).map((r) => <li key={r.id} className="flex justify-between py-2.5 text-sm"><span><b>{r.explorer}</b> · {r.reward}</span><span className="text-ink-soft">{timeAgo(r.at)}</span></li>)}</ul>
        ) : <p className="t-caption">No redemptions yet.</p>}
      </Card>
    </div>
  );
}
