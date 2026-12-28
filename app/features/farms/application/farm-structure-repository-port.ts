export type FarmRow = { id: string; code: string; name: string; timezone: string; status: string };
export type CultivarRow = { farm_id: string; code: string; name: string; status: string };
export type HouseRow = { id: string; farm_id: string; code: string; name: string; status: string };
export type BedRow = { id: string; house_id: string; code: string; name: string; status: string };
export type ZoneRow = { id: string; bed_id: string; code: string; name: string; status: string };
export type CameraRow = {
  id: string; farm_id: string; house_id: string | null; bed_id: string | null; zone_id: string | null;
  code: string; name: string; camera_type: string; source_type: string; status: string;
};

export interface FarmStructureRepositoryPort {
  initialize(): Promise<void>;
  listByFarmIds(farmIds: readonly string[]): Promise<{
    farms: FarmRow[];
    cultivars: CultivarRow[];
    houses: HouseRow[];
    beds: BedRow[];
    zones: ZoneRow[];
    cameras: CameraRow[];
  }>;
}
