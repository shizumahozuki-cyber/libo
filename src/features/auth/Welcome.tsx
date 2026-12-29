"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Store, Wand2 } from "lucide-react";
import { KinArt } from "@/features/kins/art/KinArt";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/Logo";
import { useMeta } from "@/hooks/queries";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/Toast";

const PARADE = ["maya-2", "bigbrew-2", "askal-2", "pawikan-2", "butiki-2"];

export function Welcome() {
  const [splash, setSplash] = useState(true);
  const meta = useMeta();
  const router = useRouter();
  const [demoLoading, setDemoLoading] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setSplash(false), 1300);
    return () => clearTimeout(t);
  }, []);
  const demo = async (account: "explorer" | "business" | "admin") => {
    setDemoLoading(account);
    try {
      const r = await api<{ next: string }>("/api/auth/demo", { body: { account } });
      router.replace(r.next);
    } catch (e) {
      toast.error((e as Error).message);
      setDemoLoading(null);
    }
  };
  return (
    <>
      <AnimatePresence>
        {splash && (
          <motion.div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-orange" exit={{ opacity: 0 }} transition={{ duration: 0.4 }} aria-hidden>
            <motion.div initial={{ scale: 0.5, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 12 }}>
              <KinArt artworkKey="bigbrew-1" size={150} />
            </motion.div>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="t-display mt-2 text-white">LIBO</motion.p>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex flex-1 flex-col">
        <div className="pt-6"><Logo /></div>
        <div className="mt-8 flex h-48 items-end justify-center">
          {PARADE.map((k, i) => (
            <motion.div
              key={k}
              className="-mx-3 shrink-0"
              style={{ marginBottom: i % 2 ? 28 : 0, zIndex: i === 1 ? 2 : 1 }}
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 1.35 + i * 0.08, type: "spring", stiffness: 220, damping: 16 }}
            >
              <KinArt artworkKey={k} size={i === 1 ? 128 : 88} float />
            </motion.div>
          ))}
        </div>
        <h1 className="t-display mt-6 text-[2.6rem]">Explore.<br /><span className="text-orange">Collect.</span> Evolve.</h1>
        <p className="t-body mt-3 text-ink-soft">Libot around your city, check in at local spots, collect Kins and unlock real rewards from the places you love.</p>
        <div className="mt-auto space-y-3 pt-8">
          <Link href="/signup" className="block"><Button size="lg" block>Start exploring</Button></Link>
          <Link href="/login" className="block"><Button size="lg" variant="secondary" block>I already have an account</Button></Link>
          <Link href="/for-business" className="flex min-h-12 items-center justify-center gap-2 font-semibold text-orange-ink"><Store className="size-5" aria-hidden /> Own a café or shop?</Link>
          {meta.data?.demoMode && (
            <div className="rounded-2xl border-2 border-dashed border-purple/40 bg-purple-soft/50 p-3">
              <p className="t-badge mb-2 flex items-center gap-1.5 text-purple-ink"><Wand2 className="size-3.5" aria-hidden /> Demo mode — sample accounts</p>
              <div className="grid grid-cols-3 gap-2">
                {(["explorer", "business", "admin"] as const).map((a) => (
                  <Button key={a} size="sm" variant="secondary" loading={demoLoading === a} onClick={() => demo(a)} className="capitalize">{a}</Button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
