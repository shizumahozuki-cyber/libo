"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ScanLine, XCircle } from "lucide-react";
import { motion } from "motion/react";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { api } from "@/lib/api";

interface Verified { rewardTitle: string; explorer: string; kinReset: { name: string; cycle: number } | null }

export default function RedeemPage() {
  return <NeedsBusiness>{(b) => <Desk id={b.id} name={b.name} />}</NeedsBusiness>;
}

/** Staff redemption desk. Codes are single-use and expire after 10 minutes; verification is atomic on the server. */
function Desk({ id, name }: { id: string; name: string }) {
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const verify = useMutation({
    mutationFn: () => api<Verified>(`/api/businesses/${id}/redemptions/verify`, { body: { code } }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["biz-redemptions", id] }); void qc.invalidateQueries({ queryKey: ["biz-analytics", id] }); },
  });
  const reset = () => { setCode(""); verify.reset(); };
  return (
    <div className="mx-auto max-w-md">
      <h1 className="t-display">Redeem a reward</h1>
      <p className="t-body text-ink-soft">Ask the explorer to open the reward in LIBO and read you the 6-character code.</p>
      {verify.isSuccess ? (
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <Card className="mt-6 p-6 text-center">
            <CheckCircle2 className="mx-auto size-16 text-teal" />
            <p className="t-heading mt-3">Valid — hand it over!</p>
            <p className="mt-2 font-display text-xl font-semibold">{verify.data.rewardTitle}</p>
            <p className="t-caption">for {verify.data.explorer} · {name}</p>
            {verify.data.kinReset && <p className="mt-3 rounded-2xl bg-teal-soft p-3 text-sm font-medium text-teal-deep">{verify.data.kinReset.name} journey #{verify.data.kinReset.cycle} complete — the explorer's Kin restarts at level 1.</p>}
            <Button className="mt-6" block onClick={reset}>Next explorer</Button>
          </Card>
        </motion.div>
      ) : (
        <form className="mt-6" onSubmit={(e) => { e.preventDefault(); verify.mutate(); }}>
          <label htmlFor="code" className="mb-2 block text-sm font-semibold">Redemption code</label>
          <input id="code" autoFocus autoComplete="off" value={code} maxLength={8} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, ""))} placeholder="••••••" className="h-20 w-full rounded-3xl border-2 border-line bg-white text-center font-display text-4xl tracking-[0.4em] outline-none focus:border-orange" />
          {verify.isError && <p role="alert" className="mt-3 flex items-center gap-2 rounded-2xl bg-danger-soft p-3 text-sm font-medium text-danger"><XCircle className="size-5 shrink-0" /> {verify.error.message}</p>}
          <Button type="submit" className="mt-4" size="lg" block disabled={code.length < 6} loading={verify.isPending} icon={<ScanLine className="size-5" />}>Verify code</Button>
          <p className="t-caption mt-4 text-center">TODO: camera QR scanning. Codes can't be reused — a screenshot won't work twice.</p>
        </form>
      )}
    </div>
  );
}
