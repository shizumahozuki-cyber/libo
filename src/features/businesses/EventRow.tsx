"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { toast } from "@/components/ui/Toast";
import { useLang, useSay, useT } from "@/i18n";
import { api } from "@/lib/api";
import type { EventDTO } from "@/types/dto";
import { cn } from "@/lib/cn";

const TZ = "Asia/Manila";

/** An event as a page torn off the calendar. */
export function EventRow({ e }: { e: EventDTO }) {
  const t = useT();
  const say = useSay();
  const { locale } = useLang();
  const qc = useQueryClient();
  const [going, setGoing] = useState(false);
  const join = useMutation({
    mutationFn: () => api<{ going: boolean }>(`/api/events/${e.id}/join`, { method: "POST" }),
    onSuccess: (r) => {
      setGoing(r.going);
      toast.success(r.going ? t("See you there! Check in when you arrive.") : t("Okay, you're off the list."));
      for (const k of ["explore", "business"]) void qc.invalidateQueries({ queryKey: [k] });
    },
    onError: (err) => toast.error(say(err.message)),
  });
  const d = new Date(e.startsAt);
  const now = Date.now();
  const live = d.getTime() <= now && Date.parse(e.endsAt) >= now;
  const full = e.capacity !== null && e.going >= e.capacity && !going;
  return (
    <Card className="flex items-center gap-3 p-3 pr-3.5">
      <span className={cn("flex w-15 shrink-0 flex-col items-center overflow-hidden rounded-2xl pb-1.5", live ? "bg-orange text-dark" : "bg-yellow-soft")}>
        <span className="w-full bg-dark py-0.5 text-center text-xs font-semibold text-cream">{d.toLocaleDateString(locale, { month: "short", timeZone: TZ })}</span>
        <span className="mt-1 font-display text-2xl font-semibold leading-none">{d.toLocaleDateString("en-PH", { day: "numeric", timeZone: TZ })}</span>
        <span className="text-xs font-semibold">{d.toLocaleDateString(locale, { weekday: "short", timeZone: TZ })}</span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug">{e.name}</p>
        <p className="t-caption">{live ? <b className="text-orange-ink">{t("On now")}</b> : d.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", timeZone: TZ })}{e.going > 0 && <>, {t("{n} going", { n: e.going })}</>}</p>
      </div>
      <Button size="sm" variant={going ? "teal" : "secondary"} onClick={() => join.mutate()} loading={join.isPending} disabled={full} icon={going ? <Check className="size-4" strokeWidth={3} aria-hidden /> : undefined}>{full ? t("Full") : going ? t("Going") : t("I'll go")}</Button>
    </Card>
  );
}
