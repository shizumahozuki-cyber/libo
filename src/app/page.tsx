import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth/session";

export default async function Home() {
  const user = await getSessionUser();
  if (!user) redirect("/welcome");
  if (!user.onboarded) redirect("/onboarding");
  redirect(user.role === "BUSINESS_OWNER" || user.role === "BUSINESS_STAFF" ? "/business" : "/map");
}
