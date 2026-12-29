import { storage } from "@/server/adapters/storage";
import { route } from "@/server/http";
import { Errors } from "@/server/errors";

/** Serves locally stored, re-encoded images. In production, media is served from the storage CDN. */
export const GET = route<{ key: string[] }>(async (_req, { params }) => {
  const file = await storage.read(params.key.join("/"));
  if (!file) throw Errors.notFound("That image");
  return new Response(new Uint8Array(file.body), { headers: { "Content-Type": file.contentType, "Cache-Control": "public, max-age=31536000, immutable" } });
});
