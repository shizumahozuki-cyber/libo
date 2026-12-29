"use client";
import { useEffect, useState } from "react";
import { MapPin, Navigation } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { useLocationStore } from "@/features/location/store";
import { useMeta } from "@/hooks/queries";
import { KinArt } from "@/features/kins/art/KinArt";
import { useT } from "@/i18n";

const ASKED_KEY = "libo-location-asked";

/**
 * Explains why LIBO wants location before the browser prompt. Declining is fine:
 * explorers can pick a neighbourhood and still browse everything.
 */
export function LocationPrompt({ onAllow, onPick }: { onAllow: () => void; onPick: (lat: number, lng: number) => void }) {
  const t = useT();
  const { permission, position, manual, setManual } = useLocationStore();
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const meta = useMeta();

  useEffect(() => {
    let asked = false;
    try {
      asked = localStorage.getItem(ASKED_KEY) === "1";
    } catch {}
    if (permission === "prompt" && !asked && !position) setOpen(true);
    if (permission === "denied" && !manual && !asked) {
      setOpen(true);
      setPicking(true);
    }
  }, [permission, position, manual]);

  const remember = () => {
    try {
      localStorage.setItem(ASKED_KEY, "1");
    } catch {}
  };

  return (
    <BottomSheet open={open} onClose={() => { remember(); setOpen(false); }} title={t("Location")}>
      <div className="px-5 pb-28 sm:pb-6">
        {!picking ? (
          <>
            <div className="flex justify-center"><KinArt artworkKey="askal-2" size={120} float /></div>
            <h2 className="t-heading text-center">{t("Find Kins near you")}</h2>
            <p className="t-body mt-2 text-center text-ink-soft">{t("LIBO uses your location while the app is open to show nearby places and verify check-ins. We never track you in the background or show your location to others.")}</p>
            <Button className="mt-5" size="lg" block icon={<Navigation className="size-5" />} onClick={() => { remember(); setOpen(false); onAllow(); }}>{t("Allow location")}</Button>
            <Button className="mt-2" variant="ghost" block onClick={() => setPicking(true)}>{t("Not now, I'll pick an area")}</Button>
          </>
        ) : (
          <>
            <h2 className="t-heading">{t("Where are you exploring?")}</h2>
            <p className="t-caption mt-1">{permission === "denied" ? t("Location is off. Pick an area to browse. You can still check in with the code at the counter.") : t("Pick an area to browse. You can turn on location anytime.")}</p>
            <div className="mt-4 max-h-[50dvh] space-y-4 overflow-y-auto">
              {meta.data?.cities.map((c) => (
                <div key={c.slug}>
                  <p className="t-badge mb-2 text-ink-soft">{c.name}</p>
                  <div className="flex flex-wrap gap-2">
                    {[{ slug: c.slug, name: t("All of {place}", { place: c.name }), lat: c.lat, lng: c.lng }, ...c.neighborhoods].map((n) => (
                      <button
                        key={n.slug}
                        onClick={() => {
                          setManual({ lat: n.lat, lng: n.lng, label: n.name });
                          onPick(n.lat, n.lng);
                          remember();
                          setOpen(false);
                        }}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-chip bg-cream px-3.5 text-sm font-semibold hover:bg-orange-soft"
                      >
                        <MapPin className="size-3.5 text-orange" aria-hidden /> {n.name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
