"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, qs } from "@/lib/api";
import { Tabs } from "@/components/ui/Tabs";
import { Card, SectionHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { toast } from "@/components/ui/Toast";
import { timeAgo } from "@/lib/format";

type Tab = "overview" | "businesses" | "reports" | "config";

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("overview");
  return (
    <div className="space-y-6">
      <h1 className="t-display">Admin console</h1>
      <Tabs className="max-w-2xl" value={tab} onChange={setTab} tabs={[{ value: "overview", label: "Overview" }, { value: "businesses", label: "Businesses" }, { value: "reports", label: "Reports" }, { value: "config", label: "Game config" }]} />
      {tab === "overview" && <Overview />}
      {tab === "businesses" && <Businesses />}
      {tab === "reports" && <Reports />}
      {tab === "config" && <Config />}
    </div>
  );
}

interface OverviewDTO { users: number; businesses: number; pending: number; openReports: number; checkins7d: number; redemptions7d: number; flagged: { id: string; createdAt: string; rejectReason: string | null; flags: string[]; user: { email: string }; business: { name: string } }[]; audits: { id: string; action: string; entityType: string; entityId: string; createdAt: string; actor: { email: string } | null }[] }

function Overview() {
  const q = useQuery({ queryKey: ["admin-overview"], queryFn: () => api<OverviewDTO>("/api/admin/overview") });
  if (!q.data) return <Skeleton className="h-80" />;
  const d = q.data;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
        <StatTile label="Users" value={d.users} /><StatTile label="Verified businesses" value={d.businesses} /><StatTile label="Pending review" value={d.pending} />
        <StatTile label="Open reports" value={d.openReports} /><StatTile label="Check-ins (7d)" value={d.checkins7d} /><StatTile label="Redemptions (7d)" value={d.redemptions7d} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4"><SectionHeader title="Flagged check-ins" subtitle="Anti-cheat: impossible travel, spoofed GPS" />
          {d.flagged.length ? <ul className="divide-y divide-line text-sm">{d.flagged.map((f) => <li key={f.id} className="py-2"><b>{f.user.email}</b> at {f.business.name} · <Pill tone="orange">{f.rejectReason}</Pill> <span className="text-ink-soft">{timeAgo(f.createdAt)}</span></li>)}</ul> : <p className="t-caption">Nothing flagged. 🎉</p>}
        </Card>
        <Card className="p-4"><SectionHeader title="Audit log" />
          <ul className="max-h-96 divide-y divide-line overflow-y-auto text-sm">{d.audits.map((a) => <li key={a.id} className="flex justify-between gap-2 py-2"><span><code className="text-xs">{a.action}</code> · {a.actor?.email ?? "system"}</span><span className="shrink-0 text-ink-soft">{timeAgo(a.createdAt)}</span></li>)}</ul>
        </Card>
      </div>
    </div>
  );
}

interface Biz { id: string; slug: string; name: string; legalName: string | null; status: string; statusReason: string | null; createdAt: string; phone: string | null; email: string | null; website: string | null; socialLinks: Record<string, string>; isDemo: boolean; category: { name: string }; city: { name: string }; owner: { email: string }; locations: { address: string }[] }

function Businesses() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<"PENDING" | "VERIFIED" | "SUSPENDED" | "REJECTED">("PENDING");
  const q = useQuery({ queryKey: ["admin-biz", status], queryFn: () => api<{ items: Biz[] }>(`/api/admin/businesses${qs({ status })}`) });
  const set = useMutation({
    mutationFn: (v: { id: string; status: string; reason?: string }) => api(`/api/admin/businesses/${v.id}/status`, { method: "PATCH", body: { status: v.status, reason: v.reason } }),
    onSuccess: () => { toast.success("Status updated"); void qc.invalidateQueries({ queryKey: ["admin-biz"] }); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="space-y-4">
      <Tabs className="max-w-xl" value={status} onChange={setStatus} tabs={[{ value: "PENDING", label: "Pending" }, { value: "VERIFIED", label: "Verified" }, { value: "SUSPENDED", label: "Suspended" }, { value: "REJECTED", label: "Rejected" }]} />
      {!q.data ? <Skeleton className="h-60" /> : q.data.items.length === 0 ? <p className="t-caption">No businesses with this status.</p> : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-sm">
            <thead><tr className="border-b border-line text-left text-ink-soft"><th className="p-3">Business</th><th>Owner / contact</th><th>Location</th><th>Submitted</th><th className="p-3 text-right">Actions</th></tr></thead>
            <tbody>{q.data.items.map((b) => (
              <tr key={b.id} className="border-b border-line align-top">
                <td className="p-3"><p className="font-semibold">{b.name} {b.isDemo && <Pill>Demo</Pill>}</p><p className="t-caption">{b.legalName} · {b.category.name}</p>{b.statusReason && <p className="t-caption text-danger-ink">{b.statusReason}</p>}</td>
                <td className="py-3"><p>{b.socialLinks.ownerName ?? "—"}</p><p className="t-caption">{b.owner.email} · {b.phone}</p></td>
                <td className="py-3"><p>{b.city.name}</p><p className="t-caption">{b.locations[0]?.address}</p></td>
                <td className="py-3 text-ink-soft">{timeAgo(b.createdAt)}</td>
                <td className="space-x-2 whitespace-nowrap p-3 text-right">
                  {b.status !== "VERIFIED" && <Button size="sm" variant="teal" onClick={() => set.mutate({ id: b.id, status: "VERIFIED" })}>Verify</Button>}
                  {b.status === "PENDING" && <Button size="sm" variant="secondary" onClick={() => { const reason = prompt("Reason for rejection?") ?? undefined; set.mutate({ id: b.id, status: "REJECTED", reason }); }}>Reject</Button>}
                  {b.status === "VERIFIED" && <Button size="sm" variant="danger" onClick={() => { const reason = prompt("Reason for suspension?") ?? undefined; set.mutate({ id: b.id, status: "SUSPENDED", reason }); }}>Suspend</Button>}
                </td>
              </tr>
            ))}</tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

interface Report { id: string; targetType: string; targetId: string; reason: string; details: string | null; status: string; createdAt: string; reporter: { email: string } }

function Reports() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-reports"], queryFn: () => api<{ items: Report[] }>("/api/admin/reports") });
  const set = useMutation({ mutationFn: (v: { id: string; status: string }) => api(`/api/admin/reports/${v.id}`, { method: "PATCH", body: { status: v.status } }), onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-reports"] }) });
  if (!q.data) return <Skeleton className="h-60" />;
  return (
    <div className="space-y-3">
      {q.data.items.map((r) => (
        <Card key={r.id} className="flex flex-wrap items-start gap-3 p-4">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{r.reason.replaceAll("_", " ").toLowerCase()} <Pill tone={r.status === "OPEN" ? "orange" : "cream"}>{r.status}</Pill></p>
            <p className="t-caption">{r.targetType} {r.targetId} · by {r.reporter.email} · {timeAgo(r.createdAt)}</p>
            {r.details && <p className="t-body mt-1">{r.details}</p>}
          </div>
          <div className="flex gap-2">
            {["IN_REVIEW", "ACTIONED", "DISMISSED"].map((s) => <Button key={s} size="sm" variant={s === "ACTIONED" ? "teal" : "secondary"} disabled={r.status === s} onClick={() => set.mutate({ id: r.id, status: s })}>{s.replace("_", " ").toLowerCase()}</Button>)}
          </div>
        </Card>
      ))}
      {!q.data.items.length && <p className="t-caption">No reports.</p>}
    </div>
  );
}

function Config() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-config"], queryFn: () => api<Record<string, unknown>>("/api/admin/config") });
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const save = useMutation({
    mutationFn: (key: string) => api(`/api/admin/config`, { method: "PATCH", body: { key, value: JSON.parse(drafts[key]!) } }),
    onSuccess: (_d, key) => { toast.success(`${key} config saved`); setDrafts((d) => { const n = { ...d }; delete n[key]; return n; }); void qc.invalidateQueries({ queryKey: ["admin-config"] }); },
    onError: (e) => toast.error(e instanceof SyntaxError ? "Invalid JSON" : e.message),
  });
  if (!q.data) return <Skeleton className="h-60" />;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {Object.entries(q.data).map(([key, value]) => (
        <Card key={key} className="p-4">
          <SectionHeader title={key} subtitle="Validated on save. Changes apply to new actions within 30s." />
          <textarea aria-label={`${key} config`} className="h-56 w-full rounded-2xl border-2 border-line bg-cream p-3 font-mono text-xs outline-none focus:border-orange" value={drafts[key] ?? JSON.stringify(value, null, 2)} onChange={(e) => setDrafts({ ...drafts, [key]: e.target.value })} />
          <Button className="mt-2" size="sm" disabled={!drafts[key]} loading={save.isPending && save.variables === key} onClick={() => save.mutate(key)}>Save {key}</Button>
        </Card>
      ))}
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-card bg-white p-4 shadow-card">
      <p className="text-sm font-semibold text-ink-soft">{label}</p>
      <p className="mt-1 font-display text-3xl font-semibold">{value.toLocaleString("en-PH")}</p>
    </div>
  );
}
