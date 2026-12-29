import "server-only";

/**
 * Push delivery. In-app notifications (Notification table) always work.
 * INTEGRATION REQUIRED: Web Push (VAPID) / FCM / APNs delivery.
 */
export async function deliverPush(_userId: string, _title: string, _body: string): Promise<void> {
  // Intentionally a no-op until a push provider is configured.
}
