import { env } from 'cloudflare:workers';
import { ensureSchema } from '@/db';
import { PestRepository } from '@/app/features/pests/infrastructure/pest-repository';
import type { DashboardProfile, FarmerDashboardRepositoryPort } from '../application/farmer-dashboard-repository-port';

const guideQuery = `SELECT cg.id, cg.crop_code,
    ct.display_name_ko AS crop_name, cg.cultivar_code, cg.guide_type, cg.title,
    cg.symptom_summary, cg.risk_summary, cg.prevention_summary, cg.response_summary,
    cg.source_title, cg.source_url, cg.reviewed_at,
    COALESCE((SELECT GROUP_CONCAT(cgs.stage_code)
      FROM crop_guide_stages cgs WHERE cgs.guide_id = cg.id), '') AS stage_codes
  FROM crop_guides cg JOIN crop_types ct ON ct.code = cg.crop_code`;

export function createDashboardPestRepository() {
  return new PestRepository(env.DB);
}

export const farmerDashboardRepository: FarmerDashboardRepositoryPort = {
  initialize: ensureSchema,

  async listGuideCatalog() {
    const guideCatalog = await env.DB.prepare(`${guideQuery}
      WHERE cg.status = 'ACTIVE' ORDER BY ct.display_name_ko, cg.display_order, cg.title`).all();
    return guideCatalog.results;
  },

  async getMemberProfile(memberId) {
    return env.DB.prepare(`SELECT phone_verified_at, notifications_enabled
      FROM farm_members WHERE id = ?`).bind(memberId).first<DashboardProfile>();
  },

  async loadFarmActivity(farmId, dateFilter) {
    const [cameras, sessions, items, guides, todayCount, harvestCount, pendingCount, pendingByItem] = await Promise.all([
      env.DB.prepare(`SELECT id, name, camera_type, source_type, status, house_id, bed_id, zone_id,
          connection_status, last_seen_at
        FROM cameras WHERE farm_id = ? AND status != 'ARCHIVED' ORDER BY name`)
        .bind(farmId).all(),
      env.DB.prepare(`SELECT cs.id, cs.source_type, cs.processing_status, cs.started_at, cs.ended_at,
          c.name AS camera_name, h.name AS house_name, b.name AS bed_name, z.name AS zone_name
        FROM capture_sessions cs
        LEFT JOIN cameras c ON c.id = cs.camera_id
        LEFT JOIN houses h ON h.id = cs.house_id AND h.farm_id = cs.farm_id
        LEFT JOIN beds b ON b.id = cs.bed_id AND b.house_id = h.id
        LEFT JOIN zones z ON z.id = cs.zone_id AND z.bed_id = b.id
        WHERE cs.farm_id = ? AND cs.source_type != 'ROBOT' ORDER BY cs.started_at DESC LIMIT 10`)
        .bind(farmId).all(),
      env.DB.prepare(`SELECT fi.id, fi.crop_code, ct.display_name_ko AS crop_name,
          fi.cultivar_code, c.display_name_ko AS cultivar_name, fi.display_name,
          cp.image_uri AS crop_image_uri, cp.description_ko AS crop_description
        FROM farm_items fi JOIN crop_types ct ON ct.code = fi.crop_code
        LEFT JOIN cultivars c ON c.code = fi.cultivar_code
        LEFT JOIN crop_profiles cp ON cp.crop_code = fi.crop_code
        WHERE fi.farm_id = ? AND fi.status = 'ACTIVE' ORDER BY fi.display_name`)
        .bind(farmId).all(),
      env.DB.prepare(`${guideQuery}
        WHERE cg.status = 'ACTIVE' AND cg.crop_code IN (
          SELECT DISTINCT crop_code FROM farm_items WHERE farm_id = ? AND status = 'ACTIVE'
        ) ORDER BY cg.crop_code, cg.display_order, cg.title`)
        .bind(farmId).all(),
      env.DB.prepare(`SELECT COUNT(*) AS count FROM capture_sessions
        WHERE farm_id = ? AND source_type IN ('VIDEO_IMPORT', 'PERSONAL_CAPTURE')
          AND date(datetime(created_at, '+9 hours')) = ?`)
        .bind(farmId, dateFilter).first<{ count: number }>(),
      env.DB.prepare(`SELECT COUNT(DISTINCT COALESCE(fp.inference_run_id || ':' || fp.track_id, fp.id)) AS count
        FROM frame_predictions fp
        JOIN frames fr ON fr.id = fp.frame_id
        JOIN capture_sessions cs ON cs.id = fr.capture_session_id
        WHERE cs.farm_id = ? AND cs.source_type != 'ROBOT'
          AND fp.class_label IN ('HARVEST_READY', 'RIPE_FRUIT')
          AND fp.decision_status IN ('CONFIRMED', 'AUTO_ACCEPTED')
          AND date(datetime(fp.created_at, '+9 hours')) = ?`)
        .bind(farmId, dateFilter).first<{ count: number }>(),
      env.DB.prepare(`SELECT COUNT(*) AS count FROM capture_sessions
        WHERE farm_id = ? AND source_type != 'ROBOT'
          AND processing_status IN ('REGISTERED', 'PROCESSING', 'UPLOADED_AWAITING_MODEL', 'UPLOADED_AWAITING_FRAME_EXTRACTION')`)
        .bind(farmId).first<{ count: number }>(),
      env.DB.prepare(`SELECT item_id, COUNT(*) AS count FROM capture_sessions
        WHERE farm_id = ? AND source_type != 'ROBOT'
          AND processing_status IN ('REGISTERED', 'PROCESSING', 'UPLOADED_AWAITING_MODEL', 'UPLOADED_AWAITING_FRAME_EXTRACTION')
          AND date(datetime(started_at, '+9 hours')) BETWEEN date(?, '-30 days') AND ?
        GROUP BY item_id`)
        .bind(farmId, dateFilter, dateFilter).all<{ item_id: string | null; count: number }>(),
    ]);
    return {
      cameras: cameras.results,
      sessions: sessions.results,
      items: items.results,
      guides: guides.results,
      todayCount: Number(todayCount?.count ?? 0),
      harvestCount: Number(harvestCount?.count ?? 0),
      pendingCount: Number(pendingCount?.count ?? 0),
      pendingByItem: pendingByItem.results,
    };
  },

  async loadRevenue(farmId) {
    const [forecastResult, jobResult] = await Promise.all([
      env.DB.prepare(`SELECT rf.id, rf.harvest_run_id, hr.item_id, hr.completed_at,
          hr.harvested_count, hr.total_weight_g, rf.grade_breakdown_json,
          rf.estimated_gross_won, rf.estimated_cost_won, rf.estimated_net_won,
          rf.revenue_p10_won, rf.revenue_p90_won, rf.price_basis_date,
          rf.price_model_name, rf.price_model_version, rf.status, rf.generated_at
        FROM revenue_forecasts rf JOIN harvest_runs hr ON hr.id = rf.harvest_run_id
        WHERE hr.farm_id = ? ORDER BY rf.generated_at DESC LIMIT 30`)
        .bind(farmId).all(),
      env.DB.prepare(`SELECT fj.id, fj.harvest_run_id, hr.item_id, fj.status, fj.created_at
        FROM forecast_jobs fj JOIN harvest_runs hr ON hr.id = fj.harvest_run_id
        WHERE hr.farm_id = ? AND fj.status IN ('PENDING', 'PROCESSING', 'FAILED')
        ORDER BY fj.created_at DESC LIMIT 30`)
        .bind(farmId).all(),
    ]);
    return { revenueForecasts: forecastResult.results, forecastJobs: jobResult.results };
  },
};
