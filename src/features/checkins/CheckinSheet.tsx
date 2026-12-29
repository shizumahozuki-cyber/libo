"use client";
import { useState } from "react";
import { KeyRound, LocateFixed, MapPin, Navigation, ShieldCheck, Wand2 } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { useGeolocation } from "@/features/location/useGeolocation";
import { useLocationStore } from "@/features/location/store";
import { haversineM, formatDistance } from "@/lib/game/geo";
import { useMeta } from "@/hooks/queries";
import { useCheckin } from "./useCheckin";
import type { BusinessDetailDTO } from "@/types/dto";
import type { CheckinFailure } from "@/types/checkin";
import { CodeScanner } from "@/features/scan/CodeScanner";
import { readScan } from "@/lib/scan";
import { useSay, useT } from "@/i18n";
import { cn } from "@/lib/cn";

export function CheckinSheet({ business, open, onClose, scannedCode = null }: { business: BusinessDetailDTO; open: boolean; onClose: () => void; scannedCode?: string | null }) {
  const t = useT();
  const say = useSay();
  const { position, permission, request } = useGeolocation({ watch: open });
  const setSimulated = useLocationStore((s) => s.setSimulated);
  const meta = useMeta();
  const [useCode, setUseCode] = useState(Boolean(scannedCode));
  const [code, setCode] = useState(scannedCode ?? "");
  const [failure, setFailure] = useState<CheckinFailure | null>(null);
  const [queued, setQueued] = useState(false);
  const checkin = useCheckin();

  const distance = position ? haversineM(position, business) : null;
  const inRange = distance !== null && distance <= business.geofenceRadiusM + Math.min(position?.accuracyM ?? 0, 40);

  const submit = async () => {
    setFailure(null);
    let pos = position;
    if (!pos && !useCode && permission !== "denied") pos = await request();
    const out = await checkin.mutateAsync({
      businessId: business.id,
      businessName: business.name,
      position: pos ? { lat: pos.lat, lng: pos.lng, accuracyM: pos.accuracyM } : null,
      code: useCode ? code : undefined,
    });
    if (out.kind === "rejected") setFailure(out.failure);
    else if (out.kind === "queued") setQueued(true);
    else onClose();
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={t("Check in at {name}", { name: business.name })}>
      <div className="px-5 pb-6">
        <h2 className="t-heading">{t("Check in at {name}", { name: business.name })}</h2>

        {queued ? (
          <div className="mt-5 rounded-2xl bg-yellow-soft p-4">
            <p className="font-display text-lg font-semibold text-[#7a5200]">{t("Waiting for a connection")}</p>
            <p className="t-caption mt-1">{t("You're offline. Your check-in is saved, and LIBO confirms it as soon as you're back online. XP comes after that.")}</p>
            <Button className="mt-4" variant="secondary" block onClick={onClose}>{t("Got it")}</Button>
          </div>
        ) : (
          <>
            <div className="mt-5 flex items-center gap-3 rounded-2xl bg-cream p-4">
              <div className={cn("flex size-12 shrink-0 items-center justify-center rounded-2xl", inRange ? "bg-teal text-white" : "bg-white text-ink-soft")}>
                {inRange ? <ShieldCheck className="size-6" aria-hidden /> : <Navigation className="size-6" aria-hidden />}
              </div>
              <div className="min-w-0 flex-1">
                {permission === "denied" || permission === "unsupported" ? (
                  <>
                    <p className="font-semibold">{t("Location is off")}</p>
                    <p className="t-caption">{t("Use the code at the counter instead.")}</p>
                  </>
                ) : position && distance !== null ? (
                  <>
                    <p className="font-semibold">{inRange ? t("You're here!") : t("{distance} away", { distance: formatDistance(distance) })}</p>
                    <p className="t-caption">{inRange ? t("LIBO confirms it when you tap the button.") : t("Come within {n} metres to check in.", { n: business.geofenceRadiusM })}{position.simulated && ` (${t("demo location")})`}</p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold">{t("We'll check your location once")}</p>
                    <p className="t-caption">{t("Only to confirm you're at {name}. We never follow you around.", { name: business.name })}</p>
                  </>
                )}
              </div>
            </div>

            {useCode ? (
              <div className="mt-4">
                {!code && (
                  <CodeScanner
                    className="mb-4 aspect-[4/3]"
                    hint={t("Hold the code inside the frame")}
                    onText={(text) => {
                      const s = readScan(text);
                      if (s.kind === "checkin" && s.slug === business.slug) setCode(s.code);
                      else if (s.kind === "code") setCode(s.code);
                      else setFailure({ ok: false, code: "INVALID_CODE", status: "REJECTED", distanceM: null, message: s.kind === "checkin" ? t("That code belongs to another place.") : t("That isn't today's counter code. Ask the staff to show it.") });
                    }}
                  />
                )}
                <label htmlFor="checkin-code" className="mb-1.5 block text-sm font-semibold">{t("Counter code")}</label>
                <input
                  id="checkin-code"
                  inputMode="text"
                  autoCapitalize="characters"
                  maxLength={8}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="K7M2QX"
                  className="h-14 w-full rounded-2xl border-2 border-line bg-white px-4 text-center font-display text-2xl tracking-[0.35em] uppercase outline-none focus:border-orange"
                />
                <p className="t-caption mt-1.5">{t("Ask the staff to show it. It changes every minute.")}</p>
              </div>
            ) : null}

            {failure && (
              <div role="alert" className="mt-4 rounded-2xl bg-danger-soft p-4 text-sm font-medium text-danger-ink">
                {say(failure.message)}
              </div>
            )}
            {checkin.error && <div role="alert" className="mt-4 rounded-2xl bg-danger-soft p-4 text-sm font-medium text-danger-ink">{say(checkin.error.message)}</div>}

            <Button className="mt-5" size="lg" block loading={checkin.isPending} onClick={submit} disabled={useCode && code.length < 6} icon={<MapPin className="size-5" aria-hidden />}>
              {useCode ? t("Check in with code") : t("Check in here")}
            </Button>
            <div className="mt-2 flex flex-wrap justify-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => setUseCode((v) => !v)} icon={useCode ? <LocateFixed className="size-4" /> : <KeyRound className="size-4" />}>
                {useCode ? t("Use my location instead") : t("Use the counter code")}
              </Button>
              {meta.data?.demoMode && !inRange && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-purple-ink"
                  onClick={() => setSimulated({ lat: business.lat + 0.00012, lng: business.lng - 0.00009, label: business.name })}
                  icon={<Wand2 className="size-4" />}
                >
                  {t("Demo: simulate being here")}
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
