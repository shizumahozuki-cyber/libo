import { z } from "zod";
import { route, json, parseQuery } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { addBusinessMedia, deleteBusinessMedia, MEDIA_KINDS } from "@/server/services/business-admin.service";
import { Errors } from "@/server/errors";

export const POST = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser();
  const form = await req.formData();
  const file = form.get("file");
  const kind = z.enum(MEDIA_KINDS).parse(form.get("kind"));
  const alt = z.string().max(120).parse(form.get("alt") ?? "");
  if (!(file instanceof File)) throw Errors.invalid("Choose an image to upload.");
  const m = await addBusinessMedia(user, params.id, file, kind, alt);
  return json(m, { status: 201 });
});

export const DELETE = route<{ id: string }>(async (req, { params }) => {
  const { mediaId } = parseQuery(req, z.object({ mediaId: z.string().max(40) }));
  await deleteBusinessMedia(await requireUser(), params.id, mediaId);
  return json({ ok: true });
});
