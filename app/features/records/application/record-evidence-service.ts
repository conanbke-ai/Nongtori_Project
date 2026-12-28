import type { EvidenceQuery, EvidenceStoragePort, RecordEvidenceRepositoryPort } from './record-evidence-repository-port';

export async function createRecordEvidenceService(
  repository: RecordEvidenceRepositoryPort,
  storage: EvidenceStoragePort,
) {
  await repository.initialize();
  return (query: EvidenceQuery) => loadRecordEvidence(repository, storage, query);
}

async function loadRecordEvidence(
  repository: RecordEvidenceRepositoryPort,
  storage: EvidenceStoragePort,
  query: EvidenceQuery,
) {
  const row = await repository.findEvidence(query);
  if (!row?.object_key) return { kind: 'missing-record' } as const;
  const file = await storage.getFile(row.object_key);
  if (!file) return { kind: 'missing-file' } as const;
  return { kind: 'found', file, contentType: row.content_type } as const;
}
