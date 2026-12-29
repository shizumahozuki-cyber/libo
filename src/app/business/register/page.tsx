"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Clock, LocateFixed, Printer, Store } from "lucide-react";
import { useMe, useMeta } from "@/hooks/queries";
import { useGeolocation } from "@/features/location/useGeolocation";
import { emptyReward, costOf, RewardForm, spendOf, type RewardDraft } from "@/features/business/RewardForm";
import { useActiveBusiness } from "@/features/business/useActiveBusiness";
import type { Spot } from "@/features/map/MapPicker";
import { KinArt } from "@/features/kins/art/KinArt";
import { CategoryIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Skeleton } from "@/components/ui/Skeleton";
import { toast } from "@/components/ui/Toast";
import { KIN_TEMPLATES } from "@/lib/kin-templates";
import { haversineM } from "@/lib/game/geo";
import { api, ApiError } from "@/lib/api";
import { HOME_REGION, inRegion } from "@/services/map/pack";
import { useT } from "@/i18n";
import { cn } from "@/lib/cn";
import type { BusinessSummaryDTO } from "@/types/dto";

const MapPicker = dynamic(() => import("@/features/map/MapPicker"), { ssr: false, loading: () => <div className="libo-map size-full" /> });
const LiboMap = dynamic(() => import("@/features/map/LiboMap"), { ssr: false, loading: () => <div className="libo-map size-full" /> });

const STEPS = ["name", "where", "kin", "reward", "you"] as const;
interface Made { id: string; slug: string; status: string }

/**
 * "Put your place on the map": five questions an owner can answer standing at their own counter.
 * One request creates the place, its Kin and its first reward together.
 */
export default function SetUpPlace() {
  const t = useT();
  const meta = useMeta();
  const me = useMe();
  const router = useRouter();
  const qc = useQueryClient();
  const { all, select } = useActiveBusiness();
  const { request } = useGeolocation();

  const [i, setI] = useState(0);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("coffee");
  const [spot, setSpot] = useState<Spot | null>(null);
  const [street, setStreet] = useState<string | null>(null); // null = use the one found on the map
  const [jump, setJump] = useState<{ lat: number; lng: number; at: number } | null>(null);
  const [noMap, setNoMap] = useState(false);
  const [template, setTemplate] = useState<string | null>(null);
  const [kinName, setKinName] = useState<string | null>(null);
  const [reward, setReward] = useState<RewardDraft | null>(null);
  const [owner, setOwner] = useState({ ownerName: "", phone: "", email: "", legalName: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<Made | null>(null);
  const top = useRef<HTMLHeadingElement>(null);

  // During a pitch nobody wants to type their phone number into a demo.
  const demo = Boolean(meta.data?.demoMode && (me.data?.isDemo || me.data?.id === "business"));
  useEffect(() => {
    if (me.data && !demo) setOwner((o) => ({ ...o, ownerName: o.ownerName || me.data.profile.displayName || "", email: o.email || me.data.email }));
  }, [me.data, demo]);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    top.current?.focus({ preventScroll: true });
  }, [i]);

  const cat = meta.data?.categories.find((c) => c.slug === category);
  // The template that suits this kind of place comes first, but every Kin can live anywhere.
  const templates = useMemo(() => [...KIN_TEMPLATES].sort((a, b) => Number(b.categories.includes(category)) - Number(a.categories.includes(category))), [category]);
  const kinT = KIN_TEMPLATES.find((x) => x.key === template) ?? templates[0]!;
  const kin = { name: (kinName ?? kinT.defaultName).trim() || kinT.defaultName, artworkKey: `${kinT.art}-3`, maxLevel: 10 };
  const draft = reward ?? emptyReward(t, category, true);
  const hood = useMemo(() => {
    if (!spot || !meta.data) return null;
    const all = meta.data.cities.flatMap((c) => (c.neighborhoods.length ? c.neighborhoods : [{ ...c }]).map((n) => ({ city: c, n, d: haversineM(spot, n) })));
    return all.sort((a, b) => a.d - b.d)[0] ?? null;
  }, [spot, meta.data]);
  const streetName = street ?? spot?.street ?? "";

  const step = STEPS[i]!;
  const ready = { name: name.trim().length >= 2, where: Boolean(spot && hood), kin: kin.name.length >= 2, reward: draft.title.trim().length >= 3, you: demo || owner.ownerName.trim().length >= 2 && owner.phone.trim().length >= 7 && /\S+@\S+\.\S+/.test(owner.email) }[step];

  const submit = async () => {
    setBusy(true);
    setErrors({});
    try {
      const b = await api<Made>("/api/businesses", {
        body: {
          name: name.trim(), legalName: owner.legalName.trim() || name.trim(), ownerName: owner.ownerName.trim() || "Demo owner", email: owner.email.trim() || me.data!.email, phone: owner.phone.trim() || "0000 000 0000", categorySlug: category,
          citySlug: hood!.city.slug, neighborhoodSlug: hood!.city.neighborhoods.some((n) => n.slug === hood!.n.slug) ? hood!.n.slug : null,
          address: [streetName.trim(), hood!.city.name, HOME_REGION.name].filter(Boolean).join(", "), lat: Number(spot!.lat.toFixed(6)), lng: Number(spot!.lng.toFixed(6)),
          avgSpendCents: spendOf(draft), kin: { templateKey: kinT.key, name: kin.name }, reward: { title: draft.title.trim(), after: draft.after, inventory: draft.limit, costCents: costOf(draft) },
        },
      });
      await qc.invalidateQueries({ queryKey: ["my-businesses"] });
      for (const k of ["me", "nearby", "explore", "kins", "meta"]) void qc.invalidateQueries({ queryKey: [k] });
      select(b.id);
      setMade(b);
    } catch (e) {
      const fields = (e instanceof ApiError ? (e.details?.fields ?? {}) : {}) as Record<string, string[]>;
      setErrors(Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, t(v[0] ?? "")])));
      toast.error(t((e as Error).message));
    } finally {
      setBusy(false);
    }
  };

  if (made) return <Done made={made} name={name.trim()} spot={spot!} kin={{ ...kin, first: `${kinT.art}-1` }} category={cat} reward={draft.title} />;
  if (!meta.data) return <div className="mx-auto max-w-lg p-5"><Skeleton className="h-96" /></div>;

  const next = () => (step === "you" ? void submit() : setI(i + 1));
  const back = () => (i > 0 ? setI(i - 1) : all.length ? router.push("/business/more") : router.push("/map"));

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (ready && !busy) next(); }} className="mx-auto flex min-h-dvh max-w-lg flex-col">
      <header className="flex items-center gap-3 px-4 pb-2 pt-4 pt-safe">
        <button type="button" onClick={back} aria-label={t("Back")} className="flex size-12 items-center justify-center rounded-2xl bg-white shadow-soft"><ArrowLeft className="size-5" aria-hidden /></button>
        <div className="flex flex-1 gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={i + 1} aria-label={t("Step {n} of {max}", { n: i + 1, max: STEPS.length })}>
          {STEPS.map((s, k) => <span key={s} className={cn("h-2 flex-1 rounded-full transition-colors duration-300", k <= i ? "bg-orange" : "bg-ink/10")} />)}
        </div>
      </header>

      <div className={cn("flex flex-1 flex-col px-5 pt-4", step === "where" ? "pb-0" : "pb-6")}>
        {step === "name" && (
          <>
            <Q ref={top} title={t("What's your place called?")} />
            <input aria-label={t("Name of your place")} autoFocus value={name} maxLength={60} onChange={(e) => setName(e.target.value)} autoComplete="organization" placeholder={t("Aling Nena's Café")} className="mt-5 h-16 w-full rounded-2xl border-2 border-line bg-white px-5 font-display text-2xl font-semibold outline-none placeholder:text-ink-faint/50 focus:border-orange" />
            <h2 className="mb-3 mt-8 font-display text-lg font-semibold">{t("What kind of place is it?")}</h2>
            <div className="grid grid-cols-3 gap-2.5">
              {meta.data.categories.map((c) => {
                const on = c.slug === category;
                return (
                  <button type="button" key={c.slug} aria-pressed={on} onClick={() => { setCategory(c.slug); setReward(null); setTemplate(null); setKinName(null); }} className={cn("flex min-h-22 flex-col items-center justify-center gap-1.5 rounded-2xl bg-white text-sm font-semibold ring-inset", on ? "ring-[3px] ring-orange" : "shadow-soft")}>
                    <span className="flex size-10 items-center justify-center rounded-xl text-white" style={{ background: c.color }}><CategoryIcon name={c.icon} className="size-5" /></span>{t(c.name)}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === "where" && (
          <>
            <Q ref={top} title={t("Where is it?")} sub={noMap ? t("Stand at your place and tap the button, or choose the town.") : t("Move the map until the pin sits on your place.")} />
            <div className="scrollbar-none -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 py-1">
              <button type="button" onClick={async () => { const p = await request(); if (!p) toast.error(t("Your phone didn't share its location. Move the map instead.")); else if (!inRegion(p)) toast.error(t("You're outside {place} right now. Move the map instead.", { place: HOME_REGION.name })); else { setJump({ ...p, at: Date.now() }); if (noMap) setSpot({ lat: p.lat, lng: p.lng, street: null }); } }} className="flex min-h-11 shrink-0 items-center gap-2 rounded-chip bg-dark px-4 text-sm font-semibold text-cream"><LocateFixed className="size-4" aria-hidden /> {t("I'm there now")}</button>
              {meta.data.cities.flatMap((c) => c.neighborhoods.map((n) => ({ ...n, key: `${c.slug}/${n.slug}` }))).map((n) => (
                <button type="button" key={n.key} onClick={() => { setJump({ lat: n.lat, lng: n.lng, at: Date.now() }); if (noMap) setSpot({ lat: n.lat, lng: n.lng, street: null }); }} className="min-h-11 shrink-0 rounded-chip bg-white px-4 text-sm font-semibold shadow-soft">{n.name}</button>
              ))}
            </div>
            {!noMap && <MapPicker className="-mx-5 mt-3 min-h-80 flex-1" start={spot ?? HOME_REGION.center} jump={jump} icon={cat?.icon ?? "coffee"} color={cat?.color ?? "#8A5A3B"} onPick={setSpot} onFailed={() => setNoMap(true)} />}
            <div className="-mx-5 bg-cream px-5 pb-1 pt-4">
              <Field label={t("Street")} value={streetName} maxLength={120} onChange={(e) => setStreet(e.target.value)} placeholder={t("Street or landmark")} />
              <p className="t-caption mt-1.5" aria-live="polite">{hood ? `${hood.n.name}, ${HOME_REGION.name}` : "…"}</p>
            </div>
          </>
        )}

        {step === "kin" && (
          <>
            <Q ref={top} title={t("Who lives at {place}?", { place: name.trim() })} sub={t("Customers raise this Kin by visiting you. It grows up in three forms.")} />
            <div className="mt-2 flex items-end justify-center">
              {[1, 2, 3].map((n) => <motion.div key={`${kinT.key}-${n}`} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 320, damping: 20, delay: (n - 1) * 0.05 }} className={cn(n === 3 ? "-ml-3 w-44" : n === 2 ? "-ml-2 w-32" : "w-24")}><KinArt artworkKey={`${kinT.art}-${n}`} size={176} className="h-auto w-full" /></motion.div>)}
            </div>
            <div className="mt-4 grid grid-cols-5 gap-2">
              {templates.map((x) => <button type="button" key={x.key} aria-pressed={x.key === kinT.key} aria-label={t(x.label)} onClick={() => { setTemplate(x.key); setKinName(null); }} className={cn("aspect-square rounded-2xl bg-white p-1 ring-inset", x.key === kinT.key ? "ring-[3px] ring-orange" : "shadow-soft")}><KinArt artworkKey={`${x.art}-2`} size={64} className="h-auto w-full" /></button>)}
            </div>
            <Field className="mt-6" label={t("Give it a name")} value={kinName ?? kinT.defaultName} maxLength={24} onChange={(e) => setKinName(e.target.value)} />
          </>
        )}

        {step === "reward" && (
          <>
            <Q ref={top} title={t("What do regulars get?")} sub={t("Start small. You can change or pause it whenever you want.")} />
            <div className="mt-6"><RewardForm value={draft} onChange={setReward} category={category} kin={kin} /></div>
          </>
        )}

        {step === "you" && (
          <>
            <Q ref={top} title={t("How do we reach you?")} sub={t("We check every place before it goes on the map. Customers don't see this.")} />
            {demo && <p className="mt-4 rounded-2xl bg-purple-soft px-4 py-3 text-[15px] font-semibold text-purple-ink">{t("This is the demo, so you can leave these empty.")}</p>}
            <div className="mt-6 space-y-4">
              <Field label={t("Your name")} value={owner.ownerName} autoComplete="name" onChange={(e) => setOwner({ ...owner, ownerName: e.target.value })} error={errors.ownerName} />
              <Field label={t("Mobile number")} type="tel" value={owner.phone} autoComplete="tel" placeholder="0917 555 0123" onChange={(e) => setOwner({ ...owner, phone: e.target.value })} error={errors.phone} />
              <Field label={t("Email")} type="email" value={owner.email} autoComplete="email" onChange={(e) => setOwner({ ...owner, email: e.target.value })} error={errors.email} />
              <Field label={t("Registered business name (if different)")} value={owner.legalName} onChange={(e) => setOwner({ ...owner, legalName: e.target.value })} error={errors.legalName} hint={t("As written on your DTI or SEC papers")} />
            </div>
          </>
        )}
      </div>

      <div className="sticky bottom-0 z-10 bg-cream/95 px-5 pb-5 pt-3 pb-safe backdrop-blur">
        <Button type="submit" size="lg" block disabled={!ready} loading={busy} className="mb-3">{step === "you" ? t("Put {place} on LIBO", { place: name.trim() }) : t("Next")}</Button>
      </div>
    </form>
  );
}

function Q({ title, sub, ref }: { title: string; sub?: string; ref: React.Ref<HTMLHeadingElement> }) {
  return <div><h1 ref={ref} tabIndex={-1} className="t-display outline-none">{title}</h1>{sub && <p className="t-body mt-2 text-ink-soft">{sub}</p>}</div>;
}

/** Their own place, on the real map of their own town. This is the moment that sells LIBO. */
function Done({ made, name, spot, kin, category, reward }: { made: Made; name: string; spot: Spot; kin: { name: string; first: string }; category: { slug: string; name: string; icon: string; color: string } | undefined; reward: string }) {
  const t = useT();
  const live = made.status === "VERIFIED";
  const [show, setShow] = useState(false);
  useEffect(() => {
    const x = setTimeout(() => setShow(true), 700);
    return () => clearTimeout(x);
  }, []);
  const place: BusinessSummaryDTO = {
    id: made.id, slug: made.slug, name, tagline: null, category: category ?? { slug: "coffee", name: "Coffee", icon: "coffee", color: "#8A5A3B" }, neighborhood: null, city: "", lat: spot.lat, lng: spot.lng,
    distanceM: null, rating: null, reviewCount: 0, coverUrl: null, thumbUrl: null, priceLevel: 1, kin: { name: kin.name, rarity: "COMMON", artworkKey: kin.first, slug: made.slug } as BusinessSummaryDTO["kin"], rewardTitle: reward, hasQuest: false, hasEvent: false, isNew: true, isHiddenGem: false, isOpenNow: true, visited: false,
  };
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col">
      <div className="relative isolate min-h-[46dvh] flex-1 overflow-hidden sm:rounded-b-sheet">
        <div className="absolute inset-0"><LiboMap center={{ lat: spot.lat - 0.0002, lng: spot.lng }} zoom={17} places={show ? [place] : []} selectedId={show ? made.id : null} onSelect={() => {}} user={null} /></div>
      </div>
      <AnimatePresence>
        <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 28, delay: 0.25 }} className="relative -mt-7 rounded-t-sheet bg-cream px-5 pb-8 pt-7">
          <h1 className="t-display">{t("{place} is home to {kin}", { place: name, kin: kin.name })}</h1>
          {live ? (
            <p className="t-body mt-2 flex items-center gap-2 text-ink-soft"><Check className="size-5 shrink-0 text-teal-ink" strokeWidth={3} aria-hidden /> {t("You're on the map. Anyone nearby can find you now.")}</p>
          ) : (
            <p className="t-body mt-2 flex items-start gap-2 text-ink-soft"><Clock className="mt-0.5 size-5 shrink-0" aria-hidden /> {t("We'll check your details within 1 to 2 working days, then you're on the map for everyone.")}</p>
          )}
          <Link href="/business/poster" className="mt-6 block"><Button size="lg" block icon={<Printer className="size-5" aria-hidden />}>{t("See your counter poster")}</Button></Link>
          <Link href="/business" className="mt-3 block"><Button size="lg" variant="secondary" block icon={<Store className="size-5" aria-hidden />}>{t("Go to my place")}</Button></Link>
          {live && <Link href={`/place/${made.slug}`} className="mt-1 flex min-h-12 items-center justify-center font-semibold text-orange-ink">{t("See it as a customer")}</Link>}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
