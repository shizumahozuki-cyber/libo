"use client";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { Answers } from "@/features/business/Answers";
import { useManage } from "@/features/business/useManage";
import { useReport } from "@/features/business/useReport";
import { Skeleton } from "@/components/ui/Skeleton";
import { useT } from "@/i18n";

export default function HelpPage() {
  return <NeedsBusiness>{(b) => <Inner id={b.id} />}</NeedsBusiness>;
}
function Inner({ id }: { id: string }) {
  const t = useT();
  const m = useManage(id);
  const w = useReport(id, 0);
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="t-display mb-5">{t("Questions and answers")}</h1>
      {m.data ? <Answers mine={{ place: m.data, week: w.data?.report }} /> : <Skeleton className="h-96" />}
    </div>
  );
}
