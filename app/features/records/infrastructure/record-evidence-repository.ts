import { ensureSchema } from '@/db';
import { env } from 'cloudflare:workers';
import type { RecordEvidenceRepositoryPort } from '../application/record-evidence-repository-port';

export const recordEvidenceRepository: RecordEvidenceRepositoryPort = {
  initialize: ensureSchema,
  async findEvidence({ farmId, predictionId, sessionId, modality }) {
    if (predictionId) {
      return env.DB.prepare(`SELECT
          CASE WHEN ? = 'LEAF_THERMAL' THEN (
            SELECT ca.object_key FROM capture_assets ca
            WHERE ca.capture_session_id = cs.id AND ca.modality = 'LEAF_THERMAL' LIMIT 1
          ) ELSE COALESCE(fr.object_key, (
            SELECT ca.object_key FROM capture_assets ca
            WHERE ca.capture_session_id = cs.id AND ca.modality = 'LEAF_RGB' LIMIT 1
          )) END AS object_key,
          CASE WHEN ? = 'LEAF_THERMAL' THEN (
            SELECT ca.content_type FROM capture_assets ca
            WHERE ca.capture_session_id = cs.id AND ca.modality = 'LEAF_THERMAL' LIMIT 1
          ) ELSE COALESCE((
            SELECT ca.content_type FROM capture_assets ca
            WHERE ca.capture_session_id = cs.id AND ca.modality = 'LEAF_RGB' LIMIT 1
          ), 'image/jpeg') END AS content_type
        FROM frame_predictions fp
        JOIN inference_runs ir ON ir.id = fp.inference_run_id
        JOIN frames fr ON fr.id = fp.frame_id
        JOIN capture_sessions cs ON cs.id = fr.capture_session_id AND cs.id = ir.capture_session_id
        WHERE fp.id = ? AND cs.farm_id = ?
        LIMIT 1`).bind(modality, modality, predictionId, farmId)
        .first<{ object_key: string | null; content_type: string | null }>();
    }

    return env.DB.prepare(`SELECT ca.object_key, ca.content_type
        FROM capture_assets ca JOIN capture_sessions cs ON cs.id = ca.capture_session_id
        WHERE cs.id = ? AND cs.farm_id = ? AND ca.modality = ? LIMIT 1`)
        .bind(sessionId, farmId, modality).first<{ object_key: string | null; content_type: string | null }>();
  },
};
