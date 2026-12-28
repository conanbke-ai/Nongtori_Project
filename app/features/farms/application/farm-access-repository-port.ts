export type FarmAccessIdentity = { userId: string; email: string };
export type AccessibleFarm = { id: string; name: string; timezone: string };

export interface FarmAccessRepositoryPort {
  listByIdentity(identity: FarmAccessIdentity): Promise<AccessibleFarm[]>;
}
