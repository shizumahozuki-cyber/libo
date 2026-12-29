import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth/session";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (user?.onboarded) redirect("/");
  return (
    <div className="relative min-h-dvh overflow-hidden bg-[radial-gradient(circle_at_20%_0%,#FFE3C2_0%,var(--color-cream)_55%)]">
      <main className="relative mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-8 pt-safe">{children}</main>
    </div>
  );
}
