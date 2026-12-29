import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { getMe, updateProfile, updateProfileSchema } from "@/server/services/profile.service";

export const GET = route(async () => {
  const user = await requireUser();
  return json(await getMe(user.id));
});

export const PATCH = route(async (req) => {
  const user = await requireUser();
  await updateProfile(user.id, await parseBody(req, updateProfileSchema));
  return json(await getMe(user.id));
});
