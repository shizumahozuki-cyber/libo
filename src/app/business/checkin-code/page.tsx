"use client";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";

interface Code { code: string; expiresAt: string; qrSvg: string; name: string }

export default function CheckinCodePage() {
  return <NeedsBusiness>{(b) => <Display id={b.id} />}</NeedsBusiness>;
}

/** Rotating in-store check-in code: proves presence for explorers with weak GPS or location turned off. */
function Display({ id }: { id: string }) {
  const [now, setNow] = useState(Date.now());
  const q = useQuery({ queryKey: ["checkin-code", id], queryFn: () => api<Code>(`/api/businesses/${id}/checkin-code`), refetchInterval: (qq) => (qq.state.data ? Math.max(1000, new Date(qq.state.data.expiresAt).getTime() - Date.now() + 300) : 5000), gcTime: 0 });
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = q.data ? Math.max(0, Math.ceil((new Date(q.data.expiresAt).getTime() - now) / 1000)) : 0;
  return (
    <div className="mx-auto max-w-md text-center">
      <h1 className="t-display">Check in at {q.data?.name ?? "…"}</h1>
      <p className="t-body text-ink-soft">Show this at your counter. Explorers scan the QR or type the code in LIBO.</p>
      <Card className="mt-6 p-6">
        {q.data ? (
          <>
            <div className="mx-auto w-60" role="img" aria-label="Check-in QR code" dangerouslySetInnerHTML={{ __html: q.data.qrSvg }} />
            <p className="mt-4 font-display text-5xl font-bold tracking-[0.25em]" aria-live="polite">{q.data.code}</p>
            <p className="t-caption mt-2">New code in {left}s</p>
          </>
        ) : <Skeleton className="mx-auto h-80 w-60" />}
      </Card>
      <p className="t-caption mt-4">Codes rotate every minute and are verified on LIBO's servers.</p>
    </div>
  );
}
