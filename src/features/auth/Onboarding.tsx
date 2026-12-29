"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { takeNextStop } from "@/lib/next-stop";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Camera, Check, MapPin, Navigation } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Avatar } from "@/components/ui/Avatar";
import { CategoryIcon } from "@/components/ui/icons";
import { KinArt } from "@/features/kins/art/KinArt";
import { useMeta } from "@/hooks/queries";
import { useGeolocation } from "@/features/location/useGeolocation";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";

const STEPS = ["you", "city", "interests", "location"] as const;
type Step = (typeof STEPS)[number];

export function Onboarding({ initial }: { initial: { displayName: string; username: string; avatarUrl: string | null; isBusiness: boolean } }) {
  const router = useRouter();
  const meta = useMeta();
  const { request } = useGeolocation();
  const [step, setStep] = useState<Step>("you");
  const [displayName, setDisplayName] = useState(initial.displayName);
  const [username, setUsername] = useState(initial.username);
  const [avatarUrl, setAvatarUrl] = useState(initial.avatarUrl);
  const [city, setCity] = useState<string | null>(null);
  const [interests, setInterests] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const idx = STEPS.indexOf(step);

  const upload = async (f: File) => {
    setUploading(true);
    try {
      const form = new FormData();
      form.set("file", f);
      const r = await api<{ avatarUrl: string }>("/api/me/avatar", { form });
      setAvatarUrl(r.avatarUrl);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const finish = async (locationEnabled: boolean) => {
    setSaving(true);
    setError(null);
    if (locationEnabled) await request();
    try {
      const r = await api<{ next: string }>("/api/onboarding", { body: { displayName, username, citySlug: city, interests, avatarUrl, locationEnabled } });
      router.replace(r.next === "/map" ? (takeNextStop() ?? r.next) : r.next);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Oops — LIBO hit a bump in the road.");
      if (e instanceof ApiError && /username/i.test(e.message)) setStep("you");
      setSaving(false);
    }
  };

  const canNext = step === "you" ? displayName.trim().length >= 2 && /^[a-z0-9_]{3,20}$/.test(username) : step === "interests" ? interests.length > 0 : true;

  return (
    <div className="min-h-dvh bg-cream">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-8 pt-safe">
        <div className="flex items-center gap-3 pt-5">
          {idx > 0 ? <button onClick={() => setStep(STEPS[idx - 1]!)} aria-label="Back" className="inline-flex size-10 items-center justify-center rounded-full bg-white shadow-soft"><ArrowLeft className="size-5" /></button> : <span className="size-10" />}
          <div className="flex flex-1 gap-1.5" aria-label={`Step ${idx + 1} of ${STEPS.length}`}>
            {STEPS.map((s, i) => <span key={s} className={cn("h-2 flex-1 rounded-full", i <= idx ? "bg-orange" : "bg-ink/10")} />)}
          </div>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.22 }} className="flex flex-1 flex-col pt-6">
            {step === "you" && (
              <>
                <h1 className="t-display">Hi! What should we call you?</h1>
                <p className="t-body mt-2 text-ink-soft">This is how other explorers will see you.</p>
                <div className="mt-6 flex items-center gap-4">
                  <button onClick={() => file.current?.click()} className="relative" aria-label="Add a profile photo">
                    <Avatar name={displayName || "?"} src={avatarUrl} size={84} ring />
                    <span className="absolute -bottom-1 -right-1 flex size-9 items-center justify-center rounded-full bg-dark text-cream ring-4 ring-cream">{uploading ? "…" : <Camera className="size-4" />}</span>
                  </button>
                  <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
                  <p className="t-caption">Add a photo (optional). We strip location data from uploaded photos.</p>
                </div>
                <div className="mt-6 space-y-4">
                  <Field label="Display name" value={displayName} maxLength={30} onChange={(e) => setDisplayName(e.target.value)} autoComplete="nickname" />
                  <Field label="Username" value={username} maxLength={20} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} hint="3–20 letters, numbers or underscores" />
                </div>
              </>
            )}
            {step === "city" && (
              <>
                <h1 className="t-display">Where do you usually roam?</h1>
                <p className="t-body mt-2 text-ink-soft">We'll start your LIBO Passport here.</p>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  {meta.data?.cities.map((c) => (
                    <button key={c.slug} aria-pressed={city === c.slug} onClick={() => setCity(c.slug)} className={cn("flex items-center gap-2 rounded-2xl border-2 bg-white p-4 text-left font-display text-lg font-semibold transition", city === c.slug ? "border-orange bg-orange-soft" : "border-transparent shadow-soft")}>
                      <MapPin className="size-5 text-orange" aria-hidden /> {c.name}
                    </button>
                  ))}
                </div>
                <p className="t-caption mt-4">LIBO is starting in Camarines Norte. More places soon!</p>
              </>
            )}
            {step === "interests" && (
              <>
                <h1 className="t-display">What do you love?</h1>
                <p className="t-body mt-2 text-ink-soft">Pick a few — we'll tailor Explore for you.</p>
                <div className="mt-6 grid grid-cols-3 gap-2.5">
                  {meta.data?.categories.map((c) => {
                    const on = interests.includes(c.slug);
                    return (
                      <button key={c.slug} aria-pressed={on} onClick={() => setInterests(on ? interests.filter((x) => x !== c.slug) : [...interests, c.slug])} className={cn("relative flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border-2 bg-white transition", on ? "border-transparent text-white" : "border-transparent shadow-soft")} style={on ? { background: c.color } : undefined}>
                        <CategoryIcon name={c.icon} className="size-7" style={on ? undefined : { color: c.color }} />
                        <span className="text-sm font-semibold">{c.name}</span>
                        {on && <Check className="absolute right-2 top-2 size-4" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            {step === "location" && (
              <>
                <div className="flex justify-center"><KinArt artworkKey="bigbrew-2" size={150} float /></div>
                <h1 className="t-display mt-2 text-center">One last thing</h1>
                <p className="t-body mt-3 text-center text-ink-soft">LIBO uses your location <b>only while the app is open</b> to show places near you and to confirm check-ins. We never track you in the background, and your location is never shown to other people.</p>
                <p className="t-caption mt-3 text-center">Prefer not to? No problem — you can browse by neighbourhood and check in with in-store codes.</p>
              </>
            )}
          </motion.div>
        </AnimatePresence>
        {error && <p role="alert" className="mb-3 rounded-2xl bg-danger-soft p-3 text-sm font-medium text-danger-ink">{error}</p>}
        {step === "location" ? (
          <div className="space-y-2">
            <Button size="lg" block loading={saving} onClick={() => finish(true)} icon={<Navigation className="size-5" />}>Allow location & start</Button>
            <Button size="lg" variant="ghost" block disabled={saving} onClick={() => finish(false)}>Not now</Button>
          </div>
        ) : (
          <Button size="lg" block disabled={!canNext} onClick={() => setStep(STEPS[idx + 1]!)}>{step === "city" && !city ? "Skip for now" : "Continue"}</Button>
        )}
      </div>
    </div>
  );
}
