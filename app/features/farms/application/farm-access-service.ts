import type { AccessibleFarm, FarmAccessIdentity, FarmAccessRepositoryPort } from './farm-access-repository-port';

export async function listAccessibleFarmsForIdentity(
  repository: FarmAccessRepositoryPort,
  identity: FarmAccessIdentity,
): Promise<AccessibleFarm[]> {
  if (!identity.userId && !identity.email) return [];
  return repository.listByIdentity(identity);
}
