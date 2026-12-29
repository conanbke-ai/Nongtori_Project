export type FarmChatMessageRow = {
  id: string;
  farm_id: string;
  author_member_id: string | null;
  author_name_snapshot: string;
  author_role_snapshot: string;
  author_account_snapshot: string;
  language: string;
  content: string;
  status: string;
  created_at: string;
  updated_at: string;
};

export interface FarmChatRepositoryPort {
  initialize(): Promise<void>;
  listRecentActive(farmId: string, limit: number): Promise<FarmChatMessageRow[]>;
}
