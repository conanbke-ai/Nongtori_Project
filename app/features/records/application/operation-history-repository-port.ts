export type OperationHistoryQuery = {
  farmId: string;
  itemId: string;
  from: string;
  to: string;
  sourceType: string;
  status: string;
  page: number;
  limit: number;
};

export interface OperationHistoryRepositoryPort {
  initialize(): Promise<void>;
  hasActiveItem(farmId: string, itemId: string): Promise<boolean>;
  list(query: OperationHistoryQuery): Promise<{ rows: Record<string, unknown>[]; total: number }>;
}
