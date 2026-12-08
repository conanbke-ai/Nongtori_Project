import type { NotificationInboxRepositoryPort } from './notification-inbox-repository-port';

export async function loadNotificationInbox(
  repository: NotificationInboxRepositoryPort,
  memberId: string,
  farmId: string,
  limit: number,
) {
  const rows = await repository.list(memberId, farmId, limit);
  const unreadCount = await repository.countUnread(memberId, farmId);
  return { rows, unreadCount };
}
