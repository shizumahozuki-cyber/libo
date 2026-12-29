import { Suspense } from "react";
import Link from "next/link";
import { AuthForm } from "@/features/auth/AuthForm";
import { Logo } from "@/components/Logo";
import { KinArt } from "@/features/kins/art/KinArt";

export const metadata = { title: "Create account" };

export default function SignupPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Link href="/welcome" className="pt-6"><Logo size={34} /></Link>
      <div className="mt-6 flex items-center gap-3"><KinArt artworkKey="maya-1" size={84} /><div><h1 className="t-heading">Create your explorer pass</h1><p className="t-caption">Free forever for explorers.</p></div></div>
      <div className="mt-6"><Suspense><AuthForm mode="signup" /></Suspense></div>
      <p className="t-caption mt-6 text-center">By continuing you agree to LIBO's Terms and Privacy Policy. We only use your location while the app is open.</p>
      <p className="t-caption mt-auto pt-6 text-center">Already exploring? <Link href="/login" className="font-semibold text-orange-ink">Sign in</Link></p>
    </div>
  );
}
