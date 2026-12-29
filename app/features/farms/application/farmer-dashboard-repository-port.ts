import type { FarmAccessIdentity } from './farm-access-repository-port';

export type DashboardProfile = {
  phone_verified_at: string | null;
  notifications_enabled: number | null;
};

type DashboardRow = Record<string, unknown>;

export interface FarmerDashboardRepositoryPort {
  initialize(): Promise<void>;
  listGuideCatalog(): Promise<DashboardRow[]>;
  getMemberProfile(memberId: string): Promise<DashboardProfile | null>;
  loadFarmActivity(farmId: string, dateFilter: string): Promise<{
    cameras: DashboardRow[];
    sessions: DashboardRow[];
    items: DashboardRow[];
    guides: DashboardRow[];
    todayCount: number;
    harvestCount: number;
    pendingCount: number;
    pendingByItem: { item_id: string | null; count: number }[];
  }>;
  loadRevenue(farmId: string, memberId: string, identity: FarmAccessIdentity): Promise<{
    revenueForecasts: DashboardRow[];
    forecastJobs: DashboardRow[];
  } | null>;
}
