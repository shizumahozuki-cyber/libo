"use client";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useT } from "@/i18n";
import { api } from "@/lib/api";

interface Code { code: string; expiresAt: string; qrSvg: string; name: string }

export default function CheckinCodePage() {
  return <NeedsBusiness>{(b) => <Display id={b.id} />}</NeedsBusiness>;
}

/** Changes every minute, so it proves someone is at the counter now. A phone or tablet can stay on this page all day. */
function Display({ id }: { id: string }) {
  const t = useT();
  const [now, setNow] = useState(Date.now());
  const q = useQuery({ queryKey: ["checkin-code", id], queryFn: () => api<Code>(`/api/businesses/${id}/checkin-code`), refetchInterval: (qq) => (qq.state.data ? Math.max(1000, new Date(qq.state.data.expiresAt).getTime() - Date.now() + 300) : 5000), gcTime: 0 });
  useEffect(() => {
    const x = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(x);
  }, []);
  useEffect(() => {
    // Keep the counter's screen on. Phones that can't simply dim as usual.
    let lock: { release: () => Promise<void> } | undefined;
    const hold = () => { if (document.visibilityState === "visible") void navigator.wakeLock?.request("screen").then((l) => { lock = l; }).catch(() => {}); };
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => { document.removeEventListener("visibilitychange", hold); void lock?.release().catch(() => {}); };
  }, []);
  const left = q.data ? Math.max(0, Math.ceil((new Date(q.data.expiresAt).getTime() - now) / 1000)) : 0;
  return (
    <div className="mx-auto max-w-md">
      <h1 className="t-display">{t("Check-in code")}</h1>
      <p className="t-body mt-1 text-ink-soft">{t("For customers whose phone can't find its location. In LIBO they tap Check in, then scan this or type it.")}</p>
      <Card className="mt-5 p-6 text-center">
        {q.data ? (
          <>
            <div className="mx-auto w-full max-w-64 [&_svg]:h-auto [&_svg]:w-full" role="img" aria-label={t("Check-in QR code")} dangerouslySetInnerHTML={{ __html: q.data.qrSvg }} />
            <p className="mt-3 font-display text-5xl font-semibold tracking-[0.18em]" aria-live="polite">{q.data.code}</p>
            <div className="mx-auto mt-5 h-2 max-w-64 overflow-hidden rounded-full bg-orange-soft" aria-hidden><div className="h-full rounded-full bg-orange transition-[width] duration-1000 ease-linear" style={{ width: `${Math.min(100, (left / 60) * 100)}%` }} /></div>
            <p className="t-caption mt-2 tabular-nums">{t("New code in {n} seconds", { n: left })}</p>
          </>
        ) : <Skeleton className="mx-auto h-80 w-64" />}
      </Card>
      <p className="t-caption mt-4 text-center">{t("A photo of it stops working after a minute or two, so it can't be passed around.")}</p>
    </div>
  );
}
