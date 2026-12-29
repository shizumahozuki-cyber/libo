import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requirePageRole } from "@/server/guards";
import { Logo } from "@/components/Logo";

export const metadata = { title: "Admin" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageRole("MODERATOR");
  return (
    <div className="min-h-dvh bg-cream">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-6 py-3">
          <Logo size={28} /><span className="t-badge rounded-chip bg-dark px-2.5 py-1 text-cream">Admin</span>
          <span className="ml-auto text-sm text-ink-soft">{user.email} · {user.role}</span>
          <Link href="/map" className="flex items-center gap-1 text-sm font-semibold"><ArrowLeft className="size-4" /> App</Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-6">{children}</main>
    </div>
  );
}
