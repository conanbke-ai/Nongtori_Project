import type { OperationHistoryQuery, OperationHistoryRepositoryPort } from './operation-history-repository-port';

export type OperationHistoryInput =
  | { kind: 'ready'; query: OperationHistoryQuery }
  | { kind: 'forbidden' | 'invalid-filter' | 'invalid-range' };

export async function loadOperationHistory(
  repository: OperationHistoryRepositoryPort,
  readQuery: () => Promise<OperationHistoryInput>,
) {
  await repository.initialize();
  const input = await readQuery();
  if (input.kind !== 'ready') return input;

  const { farmId, itemId, page, limit } = input.query;
  if (itemId && !await repository.hasActiveItem(farmId, itemId)) {
    return { kind: 'inactive-item' } as const;
  }

  const { rows, total } = await repository.list(input.query);
  return { kind: 'success', history: { rows, total, page, limit, pageCount: Math.ceil(total / limit) } } as const;
}
