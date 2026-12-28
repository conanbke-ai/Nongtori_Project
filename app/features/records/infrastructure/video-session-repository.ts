import { commitMedia } from './media-ledger';
import { ensureSchema } from '@/db';
import { env } from 'cloudflare:workers';
import type { CameraLocation, VideoLocation, VideoSessionRepositoryPort } from '../application/video-session-repository-port';

export const videoSessionRepository: VideoSessionRepositoryPort = {
  initialize: ensureSchema,
  async listSessions(farmIds) {
    const placeholders = farmIds.map(() => '?').join(',');
    const sessions = await env.DB.prepare(`
      SELECT cs.id, cs.capture_mode, cs.source_type, cs.processing_status, cs.started_at, cs.ended_at,
        f.name AS farm_name, h.name AS house_name, b.name AS bed_name, z.name AS zone_name, c.name AS camera_name
      FROM capture_sessions cs
      JOIN farms f ON f.id = cs.farm_id
      LEFT JOIN houses h ON h.id = cs.house_id AND h.farm_id = cs.farm_id
      LEFT JOIN beds b ON b.id = cs.bed_id AND b.house_id = h.id
      LEFT JOIN zones z ON z.id = cs.zone_id AND z.bed_id = b.id
      LEFT JOIN cameras c ON c.id = cs.camera_id
      WHERE cs.farm_id IN (${placeholders})
      ORDER BY cs.started_at DESC LIMIT 50
    `).bind(...farmIds).all();
    return sessions.results;
  },

  async hasActiveFarm(farmId) {
    const farm = await env.DB.prepare("SELECT id FROM farms WHERE id = ? AND status = 'ACTIVE'").bind(farmId).first();
    return Boolean(farm);
  },

  async hasActiveItem(farmId, itemId) {
    const item = await env.DB.prepare("SELECT id FROM farm_items WHERE id = ? AND farm_id = ? AND status = 'ACTIVE'")
      .bind(itemId, farmId).first();
    return Boolean(item);
  },

  findLocation(farmId, zoneId) {
    return env.DB.prepare(`SELECT zone.id AS zone_id, bed.id AS bed_id, house.id AS house_id
      FROM zones zone JOIN beds bed ON bed.id = zone.bed_id
      JOIN houses house ON house.id = bed.house_id
      WHERE zone.id = ? AND house.farm_id = ?
        AND house.status != 'ARCHIVED' AND bed.status != 'ARCHIVED' AND zone.status != 'ARCHIVED'
      LIMIT 1`).bind(zoneId, farmId).first<VideoLocation>();
  },

  findCamera(farmId, cameraId) {
    return env.DB.prepare(`SELECT id, house_id, bed_id, zone_id FROM cameras
      WHERE id = ? AND farm_id = ? AND status = 'ACTIVE'`).bind(cameraId, farmId).first<CameraLocation>();
  },

  async registerSession({ sessionId, farmId, camera, captureMode, sourceType, startedAt, now, videos }) {
    const statements = [env.DB.prepare(`INSERT INTO capture_sessions(
      id, farm_id, camera_id, house_id, bed_id, zone_id, capture_mode,
      source_type, processing_status, started_at, ended_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'REGISTERED', ?, NULL, ?)`)
      .bind(sessionId, farmId, camera?.id ?? null, camera?.house_id ?? null, camera?.bed_id ?? null,
        camera?.zone_id ?? null, captureMode, sourceType, startedAt, now)];

    for (const video of videos) {
      statements.push(env.DB.prepare(`INSERT INTO video_assets(
        id, capture_session_id, camera_id, modality, object_key, original_name,
        source_uri, duration_ms, frame_rate, frame_count, processing_status, created_at
      ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, 'REGISTERED', ?)`)
        .bind(video.id, sessionId, camera?.id ?? null, video.modality, video.originalName, video.sourceUri,
          video.durationMs, video.frameRate, video.frameCount, now));
    }
    await env.DB.batch(statements);
  },

  async saveUpload({ claim, sessionId, farmId, itemId, location, now, assets }) {
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO capture_sessions(
        id, farm_id, camera_id, item_id, house_id, bed_id, zone_id, capture_mode,
        source_type, processing_status, started_at, ended_at, created_at
      ) VALUES (?, ?, NULL, ?, ?, ?, ?, 'COMBINED_VIDEO', 'VIDEO_IMPORT',
        'UPLOADED_AWAITING_FRAME_EXTRACTION', ?, NULL, ?)`)
        .bind(sessionId, farmId, itemId || null, location.house_id, location.bed_id, location.zone_id, now, now),
      ...assets.map((asset) => env.DB.prepare(`INSERT INTO video_assets(
        id, capture_session_id, camera_id, modality, object_key, original_name,
        source_uri, duration_ms, frame_rate, frame_count, processing_status, created_at
      ) VALUES (?, ?, NULL, ?, ?, ?, NULL, NULL, NULL, NULL,
        'UPLOADED_AWAITING_FRAME_EXTRACTION', ?)`)
        .bind(asset.id, sessionId, asset.modality, asset.key, asset.file.name, now)),
      ...commitMedia(claim),
    ]);
  },
};
