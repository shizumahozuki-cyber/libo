import { ForBusiness } from "@/features/business/ForBusiness";
import { getSessionUser } from "@/server/auth/session";

export const metadata = { title: "For cafés and shops" };

export default async function ForBusinessPage() {
  return <ForBusiness start={(await getSessionUser()) ? "/business/register" : "/signup?as=business"} />;
}
