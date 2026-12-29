import type { FarmMember } from '@/app/lib/farm-auth';
import type { PestRepositoryPort } from '@/app/features/pests/application/pest-repository-port';
import { loadPestDashboard } from '@/app/features/pests/application/pest-service';
import type { AccessibleFarm, FarmAccessIdentity } from './farm-access-repository-port';
import type { FarmerDashboardRepositoryPort } from './farmer-dashboard-repository-port';

type DashboardQuery = {
  identity: FarmAccessIdentity;
  requestedFarmId: string;
  localDate: string;
  pestCode: string;
  alertStatus: 'OPEN' | 'DONE';
  alertPage: number;
  alertLimit: number;
};

type DashboardDependencies = {
  repository: FarmerDashboardRepositoryPort;
  readQuery(): DashboardQuery | null;
  listAccessibleFarms(): Promise<AccessibleFarm[]>;
  getFarmMember(farmId: string): Promise<FarmMember | null>;
  createPestRepository(): PestRepositoryPort;
};

export async function loadFarmerDashboard(deps: DashboardDependencies) {
  const { repository } = deps;
  await repository.initialize();
  const query = deps.readQuery();
  if (!query) return { kind: 'invalid-pest' } as const;

  const { identity, requestedFarmId, localDate, pestCode, alertStatus, alertPage, alertLimit } = query;
  const farms = await deps.listAccessibleFarms();
  const selectedFarm = requestedFarmId
    ? farms.find((farm) => farm.id === requestedFarmId)
    : farms[0];

  if (!selectedFarm) {
    const guides = await repository.listGuideCatalog();
    return { kind: 'setup', farms, identity, guides, alertLimit } as const;
  }

  const member = await deps.getFarmMember(selectedFarm.id);
  if (!member) return { kind: 'forbidden' } as const;

  const profile = member.id ? await repository.getMemberProfile(member.id) : null;
  const dateFilter = /^\d{4}-\d{2}-\d{2}$/.test(localDate) ? localDate : new Date().toISOString().slice(0, 10);
  const activity = await repository.loadFarmActivity(selectedFarm.id, dateFilter);
  const revenue = member.permissions.viewRevenue && member.id
    ? await repository.loadRevenue(selectedFarm.id, member.id, identity)
    : null;
  const pests = await loadPestDashboard(deps.createPestRepository(), selectedFarm.id, pestCode, alertStatus, alertPage, alertLimit);
  return {
    kind: 'ready', farms, identity, selectedFarm, profile, activity, revenue, pests,
    // Empty lists are authorized. A denied batch must also hide the forecast tab.
    member: { ...member, permissions: { ...member.permissions, viewRevenue: Boolean(revenue) } },
    summary: {
      robotCount: activity.cameras.filter(camera => camera.source_type === 'ROBOT').length,
      todayRecordedSessions: activity.todayCount,
      alertCount: pests.totalOpen,
      pestBreakdown: pests.breakdown,
      harvestCandidates: activity.harvestCount,
      pendingSessions: activity.pendingCount,
    },
  } as const;
}
