import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { storage, MAX_UPLOAD_BYTES } from "@/server/adapters/storage";
import { db } from "@/server/db";
import { Errors } from "@/server/errors";
import { enforceRateLimit } from "@/server/rate-limit";

/** Upload a profile photo. Re-encoded server-side (strips EXIF/GPS metadata). */
export const POST = route(async (req) => {
  const user = await requireUser();
  enforceRateLimit(`avatar:${user.id}`, 10, 3_600_000);
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) throw Errors.invalid("Choose a photo.");
  if (file.size > MAX_UPLOAD_BYTES || !file.type.startsWith("image/")) throw Errors.invalid("Please choose an image under 8 MB.");
  const stored = await storage.putImage(Buffer.from(await file.arrayBuffer()), { folder: "avatars" }).catch(() => {
    throw Errors.invalid("We couldn't read that image.");
  });
  await db.profile.update({ where: { userId: user.id }, data: { avatarUrl: stored.thumbnailUrl } });
  return json({ avatarUrl: stored.thumbnailUrl });
});
