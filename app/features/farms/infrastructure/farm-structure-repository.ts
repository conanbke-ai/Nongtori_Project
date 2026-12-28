import { env } from 'cloudflare:workers';
import { ensureSchema } from '@/db';
import type {
  BedRow, CameraRow, CultivarRow, FarmRow, FarmStructureRepositoryPort, HouseRow, ZoneRow,
} from '../application/farm-structure-repository-port';

export const farmStructureRepository: FarmStructureRepositoryPort = {
  initialize: ensureSchema,
  async listByFarmIds(farmIds) {
    const placeholders = farmIds.map(() => '?').join(',');
    const [farms, cultivars, houses, beds, zones, cameras] = await Promise.all([
      env.DB.prepare(`SELECT id, code, name, timezone, status FROM farms
        WHERE status != 'ARCHIVED' AND id IN (${placeholders}) ORDER BY name`)
        .bind(...farmIds).all<FarmRow>(),
      env.DB.prepare(`SELECT fc.farm_id, c.code, c.display_name_ko AS name, fc.status
        FROM farm_cultivars fc JOIN cultivars c ON c.code = fc.cultivar_code
        WHERE fc.status = 'ACTIVE' AND fc.farm_id IN (${placeholders}) ORDER BY c.display_name_ko`)
        .bind(...farmIds).all<CultivarRow>(),
      env.DB.prepare(`SELECT id, farm_id, code, name, status FROM houses
        WHERE status != 'ARCHIVED' AND farm_id IN (${placeholders}) ORDER BY display_order, name`)
        .bind(...farmIds).all<HouseRow>(),
      env.DB.prepare(`SELECT b.id, b.house_id, b.code, b.name, b.status FROM beds b JOIN houses h ON h.id = b.house_id
        WHERE b.status != 'ARCHIVED' AND h.farm_id IN (${placeholders}) ORDER BY b.display_order, b.name`)
        .bind(...farmIds).all<BedRow>(),
      env.DB.prepare(`SELECT z.id, z.bed_id, z.code, z.name, z.status FROM zones z
        JOIN beds b ON b.id = z.bed_id JOIN houses h ON h.id = b.house_id
        WHERE z.status != 'ARCHIVED' AND h.farm_id IN (${placeholders}) ORDER BY z.display_order, z.name`)
        .bind(...farmIds).all<ZoneRow>(),
      env.DB.prepare(`SELECT id, farm_id, house_id, bed_id, zone_id, code, name, camera_type, source_type, status
        FROM cameras WHERE status != 'ARCHIVED' AND farm_id IN (${placeholders}) ORDER BY name`)
        .bind(...farmIds).all<CameraRow>(),
    ]);

    return {
      farms: farms.results,
      cultivars: cultivars.results,
      houses: houses.results,
      beds: beds.results,
      zones: zones.results,
      cameras: cameras.results,
    };
  },
};
