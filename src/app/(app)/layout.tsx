import { requirePageUser } from "@/server/guards";
import { AppChrome } from "@/components/AppChrome";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requirePageUser();
  return <AppChrome>{children}</AppChrome>;
}
