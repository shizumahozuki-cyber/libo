"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { Bell, Gift, Heart, Wind, LocateFixed, Ruler, Search, Sparkles, Star, ScanLine, ScrollText, Clock, Wand2, X, MapPinOff } from "lucide-react";
import { api, qs } from "@/lib/api";
import { useGeolocation } from "@/features/location/useGeolocation";
import { useLocationStore } from "@/features/location/store";
import { useMe, useMeta } from "@/hooks/queries";
import { Chip, CategoryChip } from "@/components/ui/Chip";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button, IconButton } from "@/components/ui/Button";
import { RarityBadge, Pill } from "@/components/ui/Badge";
import { KinArt } from "@/features/kins/art/KinArt";
import { CategoryIcon } from "@/components/ui/icons";
import { formatDistance, haversineM } from "@/lib/game/geo";
import type { BusinessSummaryDTO } from "@/types/dto";
import type { MapHandle } from "./LiboMap";
import { HOME_REGION, inRegion } from "@/services/map/pack";
import { Kites } from "@/features/season/Kites";
import { SearchOverlay } from "./SearchOverlay";
import { LocationPrompt } from "./LocationPrompt";
import { Skeleton } from "@/components/ui/Skeleton";
import { msg, useSay, useT } from "@/i18n";

const LiboMap = dynamic(() => import("./LiboMap"), { ssr: false, loading: () => <div className="libo-map size-full" /> });

const RADII = [1000, 3000, 5000, 10000, 25000];
type Toggle = "openNow" | "rewards" | "quests" | "isNew" | "rareKins";
const TOGGLES: { key: Toggle; label: string; icon: React.ReactNode }[] = [
  { key: "rareKins", label: msg("Rare Kins"), icon: <Sparkles className="size-4 text-purple" /> },
  { key: "rewards", label: msg("Rewards"), icon: <Gift className="size-4 text-coral" /> },
  { key: "quests", label: msg("Quests"), icon: <ScrollText className="size-4 text-purple" /> },
  { key: "openNow", label: msg("Open now"), icon: <Clock className="size-4 text-teal" /> },
  { key: "isNew", label: msg("New"), icon: <Star className="size-4 text-yellow" /> },
];

export function MapScreen() {
  const t = useT();
  const say = useSay();
  const { position, center, request, permission, simulated } = useGeolocation({ watch: true });
  const setSimulated = useLocationStore((s) => s.setSimulated);
  const meta = useMeta();
  const me = useMe();
  const [view, setView] = useState<{ lat: number; lng: number; radiusM: number }>({ lat: center.lat, lng: center.lng, radiusM: 5000 });
  const [radius, setRadius] = useState<number | null>(null);
  const [cats, setCats] = useState<string[]>([]);
  const [toggles, setToggles] = useState<Record<Toggle, boolean>>({ openNow: false, rewards: false, quests: false, isNew: false, rareKins: false });
  const [seasonOnly, setSeasonOnly] = useState(false);
  const season = meta.data?.season ?? null;
  const [selected, setSelected] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [tilesFailed, setTilesFailed] = useState(false);
  const mapRef = useRef<MapHandle | null>(null);
  // Someone opening LIBO from another province still gets a map with places on it.
  const here = position && inRegion(position) ? position : null;
  const far = Boolean(position && !here);

  // Recentre once when the first real (or simulated) position arrives; afterwards the explorer drives the map.
  const centeredOnce = useRef(false);
  useEffect(() => {
    if (!here || centeredOnce.current || !mapRef.current) return;
    centeredOnce.current = true;
    mapRef.current.jumpTo(here);
  }, [here]);

  const r = radius ?? view.radiusM;
  const key = { lat: view.lat.toFixed(3), lng: view.lng.toFixed(3), r, cats: cats.join(","), ...toggles };
  const nearby = useQuery({
    queryKey: ["nearby", key],
    queryFn: () => api<{ items: BusinessSummaryDTO[] }>(`/api/businesses/nearby${qs({ lat: view.lat, lng: view.lng, radius: Math.round(r), categories: cats.join(","), ...toggles })}`),
    placeholderData: keepPreviousData,
  });

  // Distances shown to the user are from their real position, not the map centre.
  const places = useMemo(() => (nearby.data?.items ?? []).filter((p) => !seasonOnly || (p.inSeason && !p.visited)), [nearby.data, seasonOnly]);
  const sel = places.find((p) => p.id === selected) ?? null;
  const onMoveEnd = useCallback((c: { lat: number; lng: number; radiusM: number }) => setView({ lat: c.lat, lng: c.lng, radiusM: c.radiusM }), []);

  const locate = async () => {
    const p = position ?? (await request());
    if (p) mapRef.current?.flyTo(inRegion(p) ? p : HOME_REGION.center);
  };
  const fly = (lat: number, lng: number) => mapRef.current?.flyTo({ lat, lng });

  return (
    <div className="relative -mb-28 h-[100dvh] overflow-hidden overscroll-none">
      <div className="absolute inset-0 isolate z-0">
        <LiboMap center={inRegion(center) ? center : HOME_REGION.center} places={places} selectedId={selected} onSelect={setSelected} user={here} onMoveEnd={onMoveEnd} onReady={(m) => {
            mapRef.current = m;
            if (here && !centeredOnce.current) {
              centeredOnce.current = true;
              m.jumpTo(here);
            }
          }} onTilesFailed={() => setTilesFailed(true)} />
      </div>

      {/* Top overlay: search + filters */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 pt-safe">
        <div className="pointer-events-auto mx-auto flex max-w-xl items-center gap-2 px-4 pt-3">
          <button onClick={() => setSearchOpen(true)} className="flex h-13 flex-1 items-center gap-3 rounded-2xl bg-white px-4 text-left shadow-lift" aria-label={t("Search places, Kins and rewards")}>
            <Search className="size-5 text-orange" aria-hidden />
            <span className="flex-1 truncate text-[15px] text-ink-faint">{t("Search cafés, Kins, rewards…")}</span>
          </button>
          <Link href="/notifications" className="relative inline-flex size-13 items-center justify-center rounded-2xl bg-white shadow-lift" aria-label={me.data?.unreadNotifications ? t("Notifications, {n} new", { n: me.data.unreadNotifications }) : t("Notifications")}>
            <Bell className="size-5" aria-hidden />
            {me.data?.unreadNotifications ? <span className="absolute right-2.5 top-2.5 size-2.5 rounded-full bg-coral ring-2 ring-white" /> : null}
          </Link>
        </div>
        <div className="scrollbar-none pointer-events-auto mx-auto flex max-w-xl gap-2 overflow-x-auto px-4 py-3">
          <Chip active={radius !== null} onClick={() => setRadius(radius === null ? RADII[0]! : (RADII[RADII.indexOf(radius) + 1] ?? null))} icon={<Ruler className="size-4" />}>
            {radius === null ? t("Any distance") : `< ${formatDistance(radius)}`}
          </Chip>
          {season && <Chip active={seasonOnly} onClick={() => setSeasonOnly(!seasonOnly)} icon={<Wind className="size-4 text-[#2b86ab]" />}>{t("New for {season}", { season: say(season.name) })}</Chip>}
          {TOGGLES.map((f) => (
            <Chip key={f.key} active={toggles[f.key]} onClick={() => setToggles({ ...toggles, [f.key]: !toggles[f.key] })} icon={toggles[f.key] ? undefined : f.icon}>
              {t(f.label)}
            </Chip>
          ))}
          {meta.data?.categories.map((c) => (
            <CategoryChip key={c.slug} {...c} name={say(c.name)} active={cats.includes(c.slug)} onClick={() => setCats(cats.includes(c.slug) ? cats.filter((x) => x !== c.slug) : [...cats, c.slug])} />
          ))}
        </div>
        {tilesFailed && (
          <div className="pointer-events-auto mx-auto mt-1 w-fit rounded-chip bg-dark/85 px-3 py-1.5 text-xs font-medium text-cream">{t("The map can't be drawn on this device. Search and Explore still work.")}</div>
        )}
        {far && !tilesFailed && (
          <div className="pointer-events-auto mx-auto mt-1 w-fit rounded-chip bg-dark/85 px-3 py-1.5 text-xs font-medium text-cream" role="status">{t("You're a trip away. LIBO is starting in {place}.", { place: HOME_REGION.name })}</div>
        )}
      </div>

      {season?.theme === "amihan" && <Kites flock="corner" className="z-[1] top-32 h-56" />}

      {me.data?.activeKin && (
        <Link href={`/kins/${me.data.activeKin.id}`} aria-label={t("{kin} is with you, {n} of 5 hearts", { kin: me.data.activeKin.name, n: me.data.activeKin.hearts })} className="absolute bottom-40 left-4 z-10 rounded-full bg-white p-1 shadow-lift transition active:scale-95">
          <KinArt artworkKey={me.data.activeKin.artworkKey} size={58} />
          <span className="absolute -right-2 -top-1 flex items-center gap-0.5 rounded-chip bg-white px-1.5 py-0.5 text-[13px] font-semibold shadow-soft"><Heart className="size-3.5 fill-coral text-coral" aria-hidden />{me.data.activeKin.hearts}</span>
        </Link>
      )}

      {/* Right controls */}
      <div className="absolute bottom-32 right-4 z-10 flex flex-col items-end gap-2">
        {simulated && (
          <button onClick={() => setSimulated(null)} className="t-badge inline-flex items-center gap-1.5 rounded-chip bg-purple px-3 py-2 text-white shadow-lift">
            <Wand2 className="size-3.5" aria-hidden /> {t("Demo location")} <X className="size-3.5" aria-label={t("Stop simulating")} />
          </button>
        )}
        <Link href="/scan" aria-label={t("Scan to check in")} title={t("Scan to check in")} className="flex size-13 items-center justify-center rounded-full bg-orange text-dark shadow-lift transition active:scale-95"><ScanLine className="size-6" aria-hidden /></Link>
        <IconButton label={t("Center on my location")} onClick={locate} className="size-13 shadow-lift">
          {permission === "denied" ? <MapPinOff className="size-5 text-ink-soft" /> : <LocateFixed className="size-5 text-purple" />}
        </IconButton>
      </div>

      {/* Bottom: result count / loading */}
      {!sel && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[7.5rem] z-10 flex justify-center px-4">
          {nearby.isPending ? (
            <Skeleton className="h-10 w-48 rounded-chip" />
          ) : (
            <div className="rounded-chip bg-white/95 px-4 py-2 text-sm font-semibold shadow-lift backdrop-blur" role="status">
              {places.length ? t(places.length === 1 ? "{n} place, {kins} with a Kin" : "{n} places, {kins} with a Kin", { n: places.length, kins: places.filter((p) => p.kin).length }) : t("No places here yet. Try zooming out")}
            </div>
          )}
        </div>
      )}

      <LocationPrompt onAllow={locate} onPick={fly} />

      <PlaceSheet place={sel} onClose={() => setSelected(null)} />
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} origin={position} />
    </div>
  );
}

function PlaceSheet({ place, onClose }: { place: BusinessSummaryDTO | null; onClose: () => void }) {
  const { position } = useGeolocation();
  return (
    <BottomSheet open={Boolean(place)} onClose={onClose} modal={false} title={place?.name} className="sm:bottom-28">
      {place && <PlacePreview place={place} distance={position ? haversineM(position, place) : null} />}
    </BottomSheet>
  );
}

function PlacePreview({ place, distance }: { place: BusinessSummaryDTO; distance: number | null }) {
  const t = useT();
  const say = useSay();
  return (
    <AnimatePresence mode="wait">
      <motion.div key={place.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-4 pb-28 sm:pb-5">
        <div className="relative h-40 overflow-hidden rounded-2xl bg-cream-deep">
          {place.coverUrl && <img src={place.thumbUrl ?? place.coverUrl} alt="" className="size-full object-cover" />}
          <div className="absolute left-3 top-3 flex gap-1.5">
            {place.isOpenNow ? <Pill tone="white">{t("Open now")}</Pill> : <Pill tone="white">{t("Closed")}</Pill>}
            {place.isHiddenGem && <Pill tone="white">{t("Hidden gem")}</Pill>}
          </div>
        </div>
        <div className="mt-3 flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: place.category.color }}>
              <CategoryIcon name={place.category.icon} className="size-3.5" /> {say(place.category.name)} · <span className="text-ink-soft">{place.neighborhood}</span>
            </div>
            <h2 className="t-heading mt-0.5">{place.name}</h2>
            <div className="mt-1 flex items-center gap-2.5 text-sm font-semibold text-ink-soft">
              {place.rating !== null && <span className="inline-flex items-center gap-1 text-ink"><Star className="size-4 fill-yellow text-yellow" aria-hidden />{place.rating.toFixed(1)}</span>}
              {distance !== null && <span>{t("{distance} away", { distance: formatDistance(distance) })}</span>}
            </div>
            <p className="t-caption mt-1.5 line-clamp-2">{place.tagline}</p>
          </div>
        </div>
        {(place.kin || place.rewardTitle) && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {place.kin && (
              <div className="flex items-center gap-2 rounded-2xl bg-cream p-2">
                <KinArt artworkKey={place.kin.artworkKey} size={44} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{place.kin.name}</p>
                  <RarityBadge rarity={place.kin.rarity} className="mt-0.5 !px-2 !py-0.5" />
                </div>
              </div>
            )}
            {place.rewardTitle && (
              <div className="flex items-center gap-2 rounded-2xl bg-orange-soft/60 p-2">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-coral text-white"><Gift className="size-5" aria-hidden /></span>
                <p className="line-clamp-2 text-sm font-semibold">{place.rewardTitle}</p>
              </div>
            )}
          </div>
        )}
        <Link href={`/place/${place.slug}`} className="mt-4 block">
          <Button block size="lg">{t("View place")}</Button>
        </Link>
      </motion.div>
    </AnimatePresence>
  );
}
