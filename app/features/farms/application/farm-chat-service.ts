import type { FarmMember } from '@/app/lib/farm-auth';
import type { FarmChatRepositoryPort } from './farm-chat-repository-port';

const messageLimit = 50;

export async function loadFarmChatMessages(
  repository: FarmChatRepositoryPort,
  resolveMember: () => Promise<FarmMember | null>,
) {
  await repository.initialize();
  const member = await resolveMember();
  if (!member) return null;

  const rows = await repository.listRecentActive(member.farmId, messageLimit);
  return { member, rows, limit: messageLimit };
}
