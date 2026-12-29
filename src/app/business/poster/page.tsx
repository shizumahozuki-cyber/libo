"use client";
import { useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { Download, Printer } from "lucide-react";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { useManage } from "@/features/business/useManage";
import { visitsFor } from "@/features/business/RewardMeter";
import { Poster } from "@/features/business/poster/Poster";
import { posterPng } from "@/features/business/poster/export";
import type { ManageDTO } from "@/features/business/types";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs } from "@/components/ui/Tabs";
import { toast } from "@/components/ui/Toast";
import { canPrint, saveFile } from "@/lib/save-file";
import { publicUrl } from "@/lib/public-url";
import { posterPath } from "@/lib/scan";
import { translator, type Lang } from "@/i18n/translate";
import { useLang, useT } from "@/i18n";

export default function PosterPage() {
  return <NeedsBusiness>{(b) => <Loader id={b.id} />}</NeedsBusiness>;
}
function Loader({ id }: { id: string }) {
  const m = useManage(id);
  return m.data ? <Inner b={m.data} /> : <Skeleton className="aspect-[210/297] max-w-md" />;
}

function qrPath(text: string) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "M" });
  let path = "";
  for (let y = 0; y < modules.size; y++) for (let x = 0; x < modules.size; x++) if (modules.get(y, x)) path += `M${x} ${y + 0.5}h1`;
  return { path, size: modules.size };
}

function Inner({ b }: { b: ManageDTO }) {
  const t = useT();
  const app = useLang();
  const [lang, setLang] = useState<Lang>(app.lang);
  const [ink, setInk] = useState<"full" | "save">("full");
  const [busy, setBusy] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const kin = b.kinSpecies[0];
  // The headline prize is the one for raising the Kin; otherwise the quickest reward to earn.
  const live = b.rewards.filter((r) => r.isActive && (r.inventory === null || r.redeemedCount < r.inventory));
  const reward = live.find((r) => r.resetsKin) ?? live.sort((x, y) => visitsFor(x) - visitsFor(y))[0];
  const qr = useMemo(() => qrPath(publicUrl(posterPath(b.slug))), [b.slug]);
  const save = async () => {
    setBusy(true);
    try {
      const how = await saveFile(await posterPng(svg.current!), `LIBO-poster-${b.slug}.png`);
      if (how === "saved") toast.success(t("Saved to your downloads"));
    } catch {
      toast.error(t("The picture couldn't be saved. Try printing instead."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mx-auto max-w-5xl print:max-w-none lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-8">
      <div className="print:hidden lg:order-2 lg:sticky lg:top-20">
        <h1 className="t-display">{t("Counter poster")}</h1>
        <p className="t-body mt-1 text-ink-soft">{t("Put it where people wait: by the till or on the tables. Most customers join while their order is being made.")}</p>
        <div className="mt-4 space-y-2.5">
          <Tabs value={lang} onChange={setLang} tabs={[{ value: "en", label: "English" }, { value: "fil", label: "Filipino" }]} />
          <Tabs value={ink} onChange={setInk} tabs={[{ value: "full", label: t("Full colour") }, { value: "save", label: t("Save ink") }]} />
        </div>
        <div className="mt-4 grid gap-2.5">
          {canPrint && <Button size="lg" block onClick={() => window.print()} icon={<Printer className="size-5" aria-hidden />}>{t("Print it (A4)")}</Button>}
          <Button size="lg" block variant={canPrint ? "secondary" : "primary"} loading={busy} onClick={save} icon={<Download className="size-5" aria-hidden />}>{canPrint ? t("Save as a picture") : t("Save or send the poster")}</Button>
        </div>
        <p className="t-caption mt-3">{t("Any print shop can print the picture. A4 for the counter, A5 for tables.")}</p>
      </div>
      <Poster
        ref={svg}
        t={translator(lang)}
        saveInk={ink === "save"}
        className="mt-6 h-auto w-full rounded-2xl shadow-lift lg:order-1 lg:mt-0 print:fixed print:inset-0 print:m-0 print:h-full print:w-full print:rounded-none print:shadow-none"
        data={{
          place: b.name,
          kin: kin ? { name: kin.name, baby: kin.evolutions[0]?.artworkKey ?? "bigbrew-1", grown: kin.evolutions.at(-1)?.artworkKey ?? "bigbrew-3" } : null,
          reward: reward ? { title: reward.title, visits: visitsFor(reward) } : null,
          qr,
        }}
      />
      <style>{"@media print{@page{size:A4 portrait;margin:0}html,body{background:#fff}}"}</style>
    </div>
  );
}
