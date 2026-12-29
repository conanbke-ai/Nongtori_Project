import type { FarmMember } from '@/app/lib/farm-auth';
import type { FarmMemberListRepositoryPort } from './farm-member-list-repository-port';

export async function loadFarmMemberList(
  repository: FarmMemberListRepositoryPort,
  resolveManager: () => Promise<FarmMember | null>,
) {
  await repository.initialize();
  const actor = await resolveManager();
  if (!actor) return null;

  const members = await repository.listActiveByFarmId(actor.farmId);
  return { actor, members };
}
