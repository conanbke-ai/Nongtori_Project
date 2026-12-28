export type EvidenceQuery = {
  farmId: string;
  predictionId: string;
  sessionId: string;
  modality: 'LEAF_THERMAL' | 'LEAF_RGB';
};

export interface RecordEvidenceRepositoryPort {
  initialize(): Promise<void>;
  findEvidence(query: EvidenceQuery): Promise<{ object_key: string | null; content_type: string | null } | null>;
}

export interface EvidenceStoragePort {
  getFile(key: string): Promise<{ body: ReadableStream; metadata: [string, string][] } | null>;
}
