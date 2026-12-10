import { ensureNotificationRuntime } from '@/db/notification-runtime';
import { createScoutingNotificationService } from './application/create-scouting-notification';
import { writeScoutingNotification } from './infrastructure/scouting-notification-repository';

export const createScoutingAppNotification = createScoutingNotificationService({
  initialize: ensureNotificationRuntime,
  newId: () => crypto.randomUUID(),
  write: writeScoutingNotification,
});
