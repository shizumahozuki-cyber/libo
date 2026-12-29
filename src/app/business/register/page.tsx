"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { LocateFixed } from "lucide-react";
import { useMeta } from "@/hooks/queries";
import { useGeolocation } from "@/features/location/useGeolocation";
import { Card, SectionHeader } from "@/components/ui/Card";
import { Field, TextArea, Select } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { api, ApiError } from "@/lib/api";
import { toast } from "@/components/ui/Toast";

export default function RegisterBusiness() {
  const meta = useMeta();
  const router = useRouter();
  const qc = useQueryClient();
  const { request } = useGeolocation();
  const [f, setF] = useState({ name: "", legalName: "", ownerName: "", email: "", phone: "", categorySlug: "coffee", citySlug: "makati", neighborhoodSlug: "", address: "", lat: "", lng: "", website: "", description: "", tagline: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const city = meta.data?.cities.find((c) => c.slug === f.citySlug);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      await api("/api/businesses", { body: { ...f, neighborhoodSlug: f.neighborhoodSlug || null, lat: Number(f.lat), lng: Number(f.lng), tagline: f.tagline || undefined } });
      toast.success("Registered! We'll verify your business soon.");
      await qc.invalidateQueries({ queryKey: ["my-businesses"] });
      router.push("/business");
    } catch (err) {
      if (err instanceof ApiError) {
        const fields = (err.details?.fields ?? {}) as Record<string, string[]>;
        setErrors(Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v[0] ?? ""])));
        toast.error(err.message);
      }
    } finally {
      setLoading(false);
    }
  };
  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-6">
      <div><h1 className="t-display">Register your business</h1><p className="t-body text-ink-soft">Join LIBO and turn explorers into regulars. Free to start — we verify every business to keep rewards trustworthy.</p></div>
      <Card className="space-y-4 p-5">
        <SectionHeader title="Business details" />
        <Field label="Business name" value={f.name} onChange={set("name")} error={errors.name} />
        <Field label="Registered / legal name" value={f.legalName} onChange={set("legalName")} error={errors.legalName} hint="As on your DTI/SEC registration" />
        <Field label="Tagline (optional)" value={f.tagline} onChange={set("tagline")} maxLength={80} />
        <TextArea label="Description" value={f.description} onChange={set("description")} error={errors.description} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Category" value={f.categorySlug} onChange={set("categorySlug")}>{meta.data?.categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Select>
          <Field label="Website (optional)" value={f.website} onChange={set("website")} placeholder="https://" error={errors.website} />
        </div>
      </Card>
      <Card className="space-y-4 p-5">
        <SectionHeader title="Owner & contact" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Owner name" value={f.ownerName} onChange={set("ownerName")} error={errors.ownerName} />
          <Field label="Email" type="email" value={f.email} onChange={set("email")} error={errors.email} />
          <Field label="Phone" value={f.phone} onChange={set("phone")} error={errors.phone} />
        </div>
        <p className="t-caption">TODO: proof-of-business upload (DTI/BIR/Mayor's permit). Our team may contact you to verify.</p>
      </Card>
      <Card className="space-y-4 p-5">
        <SectionHeader title="Location" subtitle="Check-ins are verified within a radius of this point." />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="City" value={f.citySlug} onChange={set("citySlug")}>{meta.data?.cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Select>
          <Select label="Neighbourhood" value={f.neighborhoodSlug} onChange={set("neighborhoodSlug")}><option value="">—</option>{city?.neighborhoods.map((n) => <option key={n.slug} value={n.slug}>{n.name}</option>)}</Select>
        </div>
        <Field label="Street address" value={f.address} onChange={set("address")} error={errors.address} />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Latitude" value={f.lat} onChange={set("lat")} inputMode="decimal" error={errors.lat} />
          <Field label="Longitude" value={f.lng} onChange={set("lng")} inputMode="decimal" />
        </div>
        <Button type="button" variant="secondary" icon={<LocateFixed className="size-4" />} onClick={async () => { const p = await request(); if (p) setF({ ...f, lat: p.lat.toFixed(6), lng: p.lng.toFixed(6) }); else toast.error("Couldn't get your location — enter coordinates manually."); }}>I'm at my business — use my location</Button>
      </Card>
      <Button type="submit" size="lg" block loading={loading}>Submit for verification</Button>
    </form>
  );
}
