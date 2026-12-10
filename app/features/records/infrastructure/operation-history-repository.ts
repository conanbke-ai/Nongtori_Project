import { env } from 'cloudflare:workers';
import { ensureSchema } from '@/db';

type OperationHistoryQuery = {
  farmId: string;
  itemId: string;
  from: string;
  to: string;
  sourceType: string;
  status: string;
  page: number;
  limit: number;
};

export function createOperationHistoryRepository(database: () => D1Database, initialize: () => Promise<void>) {
  return {
    initialize,
    async hasActiveItem(farmId: string, itemId: string) {
      const item = await database().prepare(`SELECT id FROM farm_items WHERE id = ? AND farm_id = ? AND status = 'ACTIVE'`)
        .bind(itemId, farmId).first();
      return Boolean(item);
    },
    async list({ farmId, itemId, from, to, sourceType, status, page, limit }: OperationHistoryQuery) {
      const clauses = ['cs.farm_id = ?', "cs.source_type != 'ROBOT'"];
      const bindings: Array<string | number> = [farmId];
      if (itemId) { clauses.push('cs.item_id = ?'); bindings.push(itemId); }
      if (from) { clauses.push('date(datetime(cs.started_at, \'+9 hours\')) >= ?'); bindings.push(from); }
      if (to) { clauses.push('date(datetime(cs.started_at, \'+9 hours\')) <= ?'); bindings.push(to); }
      if (sourceType) { clauses.push('cs.source_type = ?'); bindings.push(sourceType); }
      if (status) { clauses.push('cs.processing_status = ?'); bindings.push(status); }
      const where = clauses.join(' AND ');

      const totalRow = await database().prepare(`SELECT COUNT(*) AS count FROM capture_sessions cs WHERE ${where}`)
        .bind(...bindings).first<{ count: number }>();
      const offset = (page - 1) * limit;
      const rows = await database().prepare(`SELECT cs.id, cs.item_id, cs.pest_code, cs.capture_mode, cs.source_type, cs.processing_status,
          cs.started_at, cs.ended_at,
          (SELECT COUNT(*) FROM mite_record_notes rn WHERE rn.farm_id = cs.farm_id AND rn.capture_session_id = cs.id
            AND rn.target_frame_id IS NULL AND rn.track_key = '__SESSION__' AND rn.status = 'ACTIVE') AS note_count, c.name AS camera_name, h.name AS house_name,
          b.name AS bed_name, z.name AS zone_name, fi.display_name AS item_name,
          ct.display_name_ko AS crop_name, cv.display_name_ko AS cultivar_name
        FROM capture_sessions cs
        LEFT JOIN cameras c ON c.id = cs.camera_id AND c.farm_id = cs.farm_id
        LEFT JOIN houses h ON h.id = cs.house_id AND h.farm_id = cs.farm_id
        LEFT JOIN beds b ON b.id = cs.bed_id AND b.house_id = h.id
        LEFT JOIN zones z ON z.id = cs.zone_id AND z.bed_id = b.id
        LEFT JOIN farm_items fi ON fi.id = cs.item_id
        LEFT JOIN crop_types ct ON ct.code = fi.crop_code
        LEFT JOIN cultivars cv ON cv.code = fi.cultivar_code
        WHERE ${where} ORDER BY cs.started_at DESC LIMIT ? OFFSET ?`)
        .bind(...bindings, limit, offset).all();

      return { rows: rows.results, total: Number(totalRow?.count ?? 0) };
    },
  };
}

export const operationHistoryRepository = createOperationHistoryRepository(() => env.DB, ensureSchema);
