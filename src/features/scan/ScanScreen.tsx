"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BackLink } from "@/components/BackLink";
import { readScan } from "@/lib/scan";
import { useAddFriend } from "@/features/friends/AddFriend";
import { useT } from "@/i18n";
import { CodeScanner } from "./CodeScanner";

/** For explorers: scan a counter poster or the code on the counter, and land on that place's check-in. */
export function ScanScreen() {
  const t = useT();
  const router = useRouter();
  const add = useAddFriend(() => router.replace("/friends"));
  const [note, setNote] = useState<string | null>(null);
  const onText = (text: string) => {
    const s = readScan(text);
    if (s.kind === "place") router.replace(`/place/${s.slug}?checkin=1`);
    else if (s.kind === "checkin") router.replace(`/place/${s.slug}?checkin=1&code=${s.code}`);
    else if (s.kind === "friend") add.mutate({ username: s.username, code: s.code });
    else setNote(s.kind === "redeem" ? t("That's a reward code. The staff scan it, not you.") : t("That isn't a LIBO code. Look for the poster at the counter."));
  };
  return (
    <div className="mx-auto max-w-md px-4 pb-8">
      <header className="pb-4 pt-5 pt-safe"><BackLink href="/map" label={t("Map")} /><h1 className="t-display mt-2">{t("Scan to check in")}</h1><p className="t-body mt-1 text-ink-soft">{t("Point at the LIBO poster, the code at the counter, or a friend's code.")}</p></header>
      <CodeScanner onText={onText} paused={add.isPending} hint={t("Hold the code inside the frame")} />
      <p role="status" className="mt-4 min-h-6 text-center text-[15px] font-semibold">{note}</p>
    </div>
  );
}
