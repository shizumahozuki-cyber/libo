import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { AppError, Errors } from "@/server/errors";
import { track } from "@/server/adapters/analytics";

export const POST = route<{ id: string }>(async (_req, { params }) => {
  const user = await requireUser();
  const event = await db.event.findUnique({ where: { id: params.id }, include: { _count: { select: { participations: true } } } });
  if (!event || !event.isActive || event.endsAt < new Date()) throw Errors.notFound("That event");
  const existing = await db.eventParticipation.findUnique({ where: { eventId_userId: { eventId: event.id, userId: user.id } } });
  if (existing) {
    await db.eventParticipation.delete({ where: { id: existing.id } });
    return json({ going: false });
  }
  if (event.capacity && event._count.participations >= event.capacity) throw new AppError("FULL", "This event is full.", 409);
  await db.eventParticipation.create({ data: { eventId: event.id, userId: user.id } });
  track("event_joined", { userId: user.id, businessId: event.businessId, properties: { eventId: event.id } });
  return json({ going: true });
});
