import { requirePageUser } from "@/server/guards";
import { BusinessShell } from "@/features/business/BusinessShell";

export const metadata = { title: { default: "Business", template: "%s · LIBO Business" } };

export default async function BusinessLayout({ children }: { children: React.ReactNode }) {
  await requirePageUser();
  return <BusinessShell>{children}</BusinessShell>;
}
