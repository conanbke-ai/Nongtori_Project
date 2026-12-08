import { env } from 'cloudflare:workers';
import type { NotificationInboxRepositoryPort, NotificationRow } from '../application/notification-inbox-repository-port';

const ownership = `recipient_member_id = ? AND notification_id = ?
      AND notification_id IN (SELECT id FROM app_notifications WHERE farm_id = ?)`;

export const notificationInboxRepository: NotificationInboxRepositoryPort = {
  async list(memberId, farmId, limit) {
    const result = await env.DB.prepare(`SELECT
        r.id AS recipient_id, n.id AS notification_id, n.category, n.notification_type, n.severity,
        n.title, n.body, n.entity_type, n.entity_id, n.location_state_id, n.case_id,
        n.deep_link_screen, n.payload_json, n.created_at, r.read_at
      FROM app_notification_recipients r
      JOIN app_notifications n ON n.id = r.notification_id
      WHERE r.recipient_member_id = ? AND n.farm_id = ? AND r.dismissed_at IS NULL
      ORDER BY n.created_at DESC
      LIMIT ?`)
      .bind(memberId, farmId, limit).all<NotificationRow>();
    return result.results;
  },
  async countUnread(memberId, farmId) {
    const unread = await env.DB.prepare(`SELECT COUNT(*) AS count
      FROM app_notification_recipients r
      JOIN app_notifications n ON n.id = r.notification_id
      WHERE r.recipient_member_id = ? AND n.farm_id = ?
        AND r.dismissed_at IS NULL AND r.read_at IS NULL`)
      .bind(memberId, farmId).first<{ count: number }>();
    return Number(unread?.count ?? 0);
  },
  async readAll(memberId, farmId, now) {
    await env.DB.prepare(`UPDATE app_notification_recipients SET read_at = COALESCE(read_at, ?)
        WHERE recipient_member_id = ? AND dismissed_at IS NULL
          AND notification_id IN (SELECT id FROM app_notifications WHERE farm_id = ?)`)
        .bind(now, memberId, farmId).run();
  },
  async read(memberId, farmId, notificationId, now) {
    await env.DB.prepare(`UPDATE app_notification_recipients SET read_at = COALESCE(read_at, ?)
        WHERE ${ownership}`).bind(now, memberId, notificationId, farmId).run();
  },
  async dismiss(memberId, farmId, notificationId, now) {
    await env.DB.prepare(`UPDATE app_notification_recipients
        SET read_at = COALESCE(read_at, ?), dismissed_at = ? WHERE ${ownership}`)
        .bind(now, now, memberId, notificationId, farmId).run();
  },
};
