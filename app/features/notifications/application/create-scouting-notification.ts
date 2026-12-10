import { formatScoutingNotification, type ScoutingNotificationContentInput } from '../domain/scouting-notification-content';

type ScoutingNotificationInput = ScoutingNotificationContentInput & {
  farmId: string;
  createdAt: string;
};

export type ScoutingNotificationWriter = (notification: ReturnType<typeof formatScoutingNotification> & {
  notificationId: string;
  farmId: string;
  caseId: string | null;
  locationStateId: string;
  createdAt: string;
}) => Promise<number>;

export function createScoutingNotificationService(deps: {
  initialize: () => Promise<void>;
  newId: () => string;
  write: ScoutingNotificationWriter;
}) {
  return async function createScoutingAppNotification(input: ScoutingNotificationInput) {
    await deps.initialize();
    const notificationId = deps.newId();
    const recipientCount = await deps.write({
      ...formatScoutingNotification(input),
      notificationId,
      farmId: input.farmId,
      caseId: input.caseId,
      locationStateId: input.locationStateId,
      createdAt: input.createdAt,
    });
    return { notificationId, recipientCount };
  };
}
