import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { completeOnboarding, onboardingSchema } from "@/server/services/profile.service";

export const POST = route(async (req) => {
  const user = await requireUser();
  await completeOnboarding(user.id, await parseBody(req, onboardingSchema));
  return json({ ok: true, next: user.role === "BUSINESS_OWNER" ? "/business" : "/map" });
});
