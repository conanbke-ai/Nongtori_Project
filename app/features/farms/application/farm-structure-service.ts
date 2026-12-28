import type { AccessibleFarm } from './farm-access-repository-port';
import type { FarmStructureRepositoryPort } from './farm-structure-repository-port';

export async function loadFarmStructure(
  repository: FarmStructureRepositoryPort,
  listAccessibleFarms: () => Promise<AccessibleFarm[]>,
) {
  await repository.initialize();
  const accessibleFarms = await listAccessibleFarms();
  if (accessibleFarms.length === 0) return null;

  const farmIds = accessibleFarms.map(farm => farm.id);
  const { farms, cultivars, houses, beds, zones, cameras } = await repository.listByFarmIds(farmIds);
  return farms.map((farm) => ({
    ...farm,
    cultivars: cultivars.filter((cultivar) => cultivar.farm_id === farm.id).map((cultivar) => ({
      code: cultivar.code,
      name: cultivar.name,
      status: cultivar.status,
    })),
    houses: houses.filter((house) => house.farm_id === farm.id).map((house) => ({
      ...house,
      beds: beds.filter((bed) => bed.house_id === house.id).map((bed) => ({
        ...bed,
        zones: zones.filter((zone) => zone.bed_id === bed.id),
      })),
    })),
    cameras: cameras.filter((camera) => camera.farm_id === farm.id),
  }));
}
