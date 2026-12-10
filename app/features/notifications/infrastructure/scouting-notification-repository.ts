import { env } from 'cloudflare:workers';
import type { ScoutingNotificationWriter } from '../application/create-scouting-notification';

export const writeScoutingNotification: ScoutingNotificationWriter = async ({
  notificationId, farmId, caseId, locationStateId, createdAt, severity, title, body, payload,
}) => {
  await env.DB.prepare(`INSERT INTO app_notifications(
      id, farm_id, category, notification_type, severity, title, body,
      entity_type, entity_id, location_state_id, case_id, deep_link_screen, payload_json, created_at
    ) VALUES (?, ?, 'PEST', 'PEST_SCOUTING_ALERT', ?, ?, ?, 'SCOUTING_CASE', ?, ?, ?, 'alerts', ?, ?)`)
    .bind(notificationId, farmId, severity, title, body,
      caseId, locationStateId, caseId, payload, createdAt).run();

  const recipients = await env.DB.prepare(`SELECT id FROM farm_members
    WHERE farm_id = ? AND status = 'ACTIVE' ORDER BY created_at`).bind(farmId).all<{ id: string }>();
  if (recipients.results.length) {
    await env.DB.batch(recipients.results.map((recipient) => env.DB.prepare(`INSERT OR IGNORE INTO app_notification_recipients(
      id, notification_id, recipient_member_id, read_at, dismissed_at, created_at
    ) VALUES (?, ?, ?, NULL, NULL, ?)`)
      .bind(crypto.randomUUID(), notificationId, recipient.id, createdAt)));
  }
  return recipients.results.length;
};
