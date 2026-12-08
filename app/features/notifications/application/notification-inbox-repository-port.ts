export type NotificationRow = {
  recipient_id: string;
  notification_id: string;
  category: string;
  notification_type: string;
  severity: string;
  title: string;
  body: string;
  entity_type: string | null;
  entity_id: string | null;
  location_state_id: string | null;
  case_id: string | null;
  deep_link_screen: string | null;
  payload_json: string;
  created_at: string;
  read_at: string | null;
};

export interface NotificationInboxRepositoryPort {
  list(memberId: string, farmId: string, limit: number): Promise<NotificationRow[]>;
  countUnread(memberId: string, farmId: string): Promise<number>;
  readAll(memberId: string, farmId: string, now: string): Promise<void>;
  read(memberId: string, farmId: string, notificationId: string, now: string): Promise<void>;
  dismiss(memberId: string, farmId: string, notificationId: string, now: string): Promise<void>;
}
