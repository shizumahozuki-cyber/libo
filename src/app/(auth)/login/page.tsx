import { Suspense } from "react";
import Link from "next/link";
import { AuthForm } from "@/features/auth/AuthForm";
import { Logo } from "@/components/Logo";
import { KinArt } from "@/features/kins/art/KinArt";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Link href="/welcome" className="pt-6"><Logo size={34} /></Link>
      <div className="mt-6 flex items-center gap-3"><KinArt artworkKey="bigbrew-2" size={84} /><div><h1 className="t-heading">Welcome back, explorer</h1><p className="t-caption">Your Kins missed you.</p></div></div>
      <div className="mt-6"><Suspense><AuthForm mode="login" /></Suspense></div>
      <p className="t-caption mt-auto pt-8 text-center">New to LIBO? <Link href="/signup" className="font-semibold text-orange-ink">Create an account</Link></p>
    </div>
  );
}
