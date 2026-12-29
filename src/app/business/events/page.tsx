"use client";
import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { useManage } from "@/features/business/useManage";
import { useBizMutation, api } from "@/features/business/useBizMutation";
import type { ManageDTO } from "@/features/business/types";
import { Card, SectionHeader } from "@/components/ui/Card";
import { Field, TextArea } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatEventDate } from "@/lib/format";

export default function EventsAdmin() {
  return <NeedsBusiness>{(b) => <Loader id={b.id} />}</NeedsBusiness>;
}
function Loader({ id }: { id: string }) {
  const m = useManage(id);
  return m.data ? <Inner b={m.data} /> : <Skeleton className="h-96" />;
}
function Inner({ b }: { b: ManageDTO }) {
  const [f, setF] = useState({ name: "", description: "", start: "", end: "", capacity: "" });
  const iso = (s: string) => new Date(`${s}:00+08:00`).toISOString();
  const create = useBizMutation(b.id, () => api(`/api/businesses/${b.id}/events`, { body: { name: f.name, description: f.description, startsAt: iso(f.start), endsAt: iso(f.end), capacity: f.capacity ? Number(f.capacity) : null } }), "Event created");
  return (
    <div className="space-y-6">
      <h1 className="t-display">Events</h1>
      <div className="space-y-3">
        {b.events.map((e) => (
          <Card key={e.id} className="flex items-center gap-3 p-4">
            <span className="flex size-11 items-center justify-center rounded-xl bg-yellow-soft text-orange-deep"><CalendarDays className="size-5" /></span>
            <div className="flex-1"><p className="font-semibold">{e.name}</p><p className="t-caption">{formatEventDate(e.startsAt)} · {e._count.participations} going{e.capacity ? ` / ${e.capacity}` : ""}</p></div>
          </Card>
        ))}
      </div>
      <Card className="space-y-4 p-5">
        <SectionHeader title="Create an event" subtitle="Explorers who check in during your event get credit for event quests." />
        <Field label="Event name" value={f.name} maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <TextArea label="Description" value={f.description} maxLength={600} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Starts" type="datetime-local" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} />
          <Field label="Ends" type="datetime-local" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} />
          <Field label="Capacity (optional)" type="number" min={1} value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value })} />
        </div>
        <Button onClick={() => create.mutate(undefined)} loading={create.isPending} disabled={!f.name || !f.start || !f.end || f.description.length < 10}>Create event</Button>
      </Card>
    </div>
  );
}
