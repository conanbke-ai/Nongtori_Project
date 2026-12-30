export type FarmMemberRow = {
  id: string;
  farm_id: string;
  email: string | null;
  display_name: string | null;
  phone: string | null;
  phone_verified_at: string | null;
  notifications_enabled: number;
  preferred_language: string;
  role: string;
  status: string;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
};

export interface FarmMemberListRepositoryPort {
  initialize(): Promise<void>;
  listActiveByFarmId(farmId: string): Promise<FarmMemberRow[]>;
}
