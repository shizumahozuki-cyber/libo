import Link from "next/link";
import { ArrowLeft } from "lucide-react";
export function BackLink({ href, label }: { href: string; label: string }) {
  return <Link href={href} className="-ml-1 inline-flex min-h-11 items-center gap-1.5 pr-2 font-semibold text-ink-soft"><ArrowLeft className="size-5" aria-hidden /> {label}</Link>;
}
