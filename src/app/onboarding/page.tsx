import { redirect } from "next/navigation";
import { requirePageUser } from "@/server/guards";
import { db } from "@/server/db";
import { Onboarding } from "@/features/auth/Onboarding";

export const metadata = { title: "Welcome to LIBO" };

export default async function OnboardingPage() {
  const user = await requirePageUser({ onboarded: false });
  if (user.onboarded) redirect("/");
  const profile = await db.profile.findUnique({ where: { userId: user.id }, select: { displayName: true, username: true, avatarUrl: true } });
  return <Onboarding initial={{ displayName: profile?.displayName ?? "", username: profile?.username ?? "", avatarUrl: profile?.avatarUrl ?? null, isBusiness: user.role === "BUSINESS_OWNER" }} />;
}
