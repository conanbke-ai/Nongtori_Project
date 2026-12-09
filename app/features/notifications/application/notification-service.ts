import { env } from 'cloudflare:workers';
import { ensureNotificationRuntime } from '@/db/notification-runtime';

import { formatScoutingNotification, type ScoutingNotificationContentInput } from '../domain/scouting-notification-content';

export type { NotificationSeverity } from '../domain/scouting-notification-content';

export async function createScoutingAppNotification(input: ScoutingNotificationContentInput & {
  farmId: string;
  createdAt: string;
}) {
  await ensureNotificationRuntime();
  const notificationId = crypto.randomUUID();
  const { severity, title, body, payload } = formatScoutingNotification(input);

  await env.DB.prepare(`INSERT INTO app_notifications(
      id, farm_id, category, notification_type, severity, title, body,
      entity_type, entity_id, location_state_id, case_id, deep_link_screen, payload_json, created_at
    ) VALUES (?, ?, 'PEST', 'PEST_SCOUTING_ALERT', ?, ?, ?, 'SCOUTING_CASE', ?, ?, ?, 'alerts', ?, ?)`)
    .bind(notificationId, input.farmId, severity, title, body,
      input.caseId, input.locationStateId, input.caseId, payload, input.createdAt).run();

  const recipients = await env.DB.prepare(`SELECT id FROM farm_members
    WHERE farm_id = ? AND status = 'ACTIVE' ORDER BY created_at`).bind(input.farmId).all<{ id: string }>();
  if (recipients.results.length) {
    await env.DB.batch(recipients.results.map((recipient) => env.DB.prepare(`INSERT OR IGNORE INTO app_notification_recipients(
      id, notification_id, recipient_member_id, read_at, dismissed_at, created_at
    ) VALUES (?, ?, ?, NULL, NULL, ?)`)
      .bind(crypto.randomUUID(), notificationId, recipient.id, input.createdAt)));
  }
  return { notificationId, recipientCount: recipients.results.length };
}
