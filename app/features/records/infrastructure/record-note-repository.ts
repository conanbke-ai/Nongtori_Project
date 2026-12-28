import { ensureSchema } from '@/db';
import { env } from 'cloudflare:workers';
import type { RecordFrame, RecordNoteRepositoryPort, StoredNoteRow } from '../application/record-note-repository-port';
import { findRecordTarget, storedNoteScope } from './record-target-repository';

export const recordNoteRepository: RecordNoteRepositoryPort = {
  initialize: ensureSchema,
  findTarget: (farmId, predictionId, sessionId) => findRecordTarget(env.DB, farmId, predictionId, sessionId),
  findNote: (noteId, farmId, sessionId) => storedNoteScope(env.DB, noteId, farmId, sessionId),

  async listFrames(farmId, sessionId) {
    const frames = await env.DB.prepare(`WITH ranked AS (
        SELECT fp.id AS prediction_id, fp.frame_id, fr.frame_index, fr.timestamp_ms,
          CASE
            WHEN va.modality = 'DUAL_SENSOR_VIDEO' OR (
              EXISTS (SELECT 1 FROM video_assets rgb
                WHERE rgb.capture_session_id = cs.id AND rgb.modality = 'RGB_VIDEO')
              AND EXISTS (SELECT 1 FROM video_assets thermal
                WHERE thermal.capture_session_id = cs.id AND thermal.modality = 'THERMAL_VIDEO')
            ) THEN 'DUAL_SENSOR_VIDEO'
            WHEN va.modality = 'THERMAL_VIDEO' THEN 'THERMAL_VIDEO'
            ELSE 'RGB_VIDEO'
          END AS video_modality,
          fp.class_label, fp.confidence,
          CASE WHEN fla.frame_id IS NOT NULL THEN fh.code ELSE sh.code END AS house_code,
          CASE WHEN fla.frame_id IS NOT NULL THEN fh.name ELSE sh.name END AS house_name,
          CASE WHEN fla.frame_id IS NOT NULL THEN fb.code ELSE sb.code END AS bed_code,
          CASE WHEN fla.frame_id IS NOT NULL THEN fb.name ELSE sb.name END AS bed_name,
          CASE WHEN fla.frame_id IS NOT NULL THEN fz.code ELSE sz.code END AS zone_code,
          CASE WHEN fla.frame_id IS NOT NULL THEN fz.name ELSE sz.name END AS zone_name,
          CASE WHEN fla.frame_id IS NOT NULL THEN fla.source ELSE 'SESSION_DEFAULT' END AS location_source,
          ROW_NUMBER() OVER (
            PARTITION BY fp.frame_id
            ORDER BY COALESCE(fp.confidence, -1) DESC, fp.created_at DESC, fp.id DESC
          ) AS frame_rank
        FROM frame_predictions fp
        JOIN inference_runs ir ON ir.id = fp.inference_run_id
        JOIN frames fr ON fr.id = fp.frame_id
        JOIN video_assets va ON va.id = fr.video_asset_id
        JOIN capture_sessions cs ON cs.id = fr.capture_session_id AND cs.id = ir.capture_session_id
        LEFT JOIN frame_location_assignments fla ON fla.frame_id = fr.id AND fla.farm_id = cs.farm_id
        LEFT JOIN houses fh ON fh.id = fla.house_id AND fh.farm_id = cs.farm_id
        LEFT JOIN beds fb ON fb.id = fla.bed_id AND fb.house_id = fh.id
        LEFT JOIN zones fz ON fz.id = fla.zone_id AND fz.bed_id = fb.id
        LEFT JOIN houses sh ON sh.id = cs.house_id AND sh.farm_id = cs.farm_id
        LEFT JOIN beds sb ON sb.id = cs.bed_id AND sb.house_id = sh.id
        LEFT JOIN zones sz ON sz.id = cs.zone_id AND sz.bed_id = sb.id
        WHERE cs.id = ? AND cs.farm_id = ?
        )
      SELECT ranked.prediction_id, ranked.frame_id, ranked.frame_index, ranked.timestamp_ms,
        ranked.video_modality,
        ranked.class_label, ranked.confidence,
        ranked.house_code, ranked.house_name, ranked.bed_code, ranked.bed_name,
        ranked.zone_code, ranked.zone_name, ranked.location_source,
        (SELECT COUNT(*) FROM mite_record_notes mn
          WHERE mn.farm_id = ? AND mn.capture_session_id = ? AND mn.status = 'ACTIVE'
            AND (mn.target_frame_id = ranked.frame_id OR mn.evidence_frame_prediction_id IN (
              SELECT fp2.id FROM frame_predictions fp2 WHERE fp2.frame_id = ranked.frame_id
            ))) AS note_count
      FROM ranked WHERE ranked.frame_rank = 1
      ORDER BY ranked.timestamp_ms, ranked.frame_index LIMIT 200`)
      .bind(sessionId, farmId, farmId, sessionId).all<RecordFrame>();
    return frames.results;
  },

  async listNotes(farmId, target, targetLanguage) {
    const baseSelect = `SELECT mn.id, mn.parent_note_id, mn.author_member_id,
        mn.author_name_snapshot, mn.author_role_snapshot, mn.author_account_snapshot,
        mn.language, mn.content, mn.created_at, mn.updated_at,
        mnt.translated_content, mnt.detected_source_language,
        mnt.source_updated_at AS translation_source_updated_at
      FROM mite_record_notes mn
      LEFT JOIN mite_record_note_translations mnt
        ON mnt.note_id = mn.id AND mnt.target_language = ?
          AND mnt.source_updated_at = mn.updated_at`;
    const rows = target.frame_id
      ? await env.DB.prepare(`${baseSelect}
          WHERE mn.farm_id = ? AND mn.capture_session_id = ? AND mn.status = 'ACTIVE'
            AND (mn.target_frame_id = ? OR mn.evidence_frame_prediction_id IN (
              SELECT fp.id FROM frame_predictions fp WHERE fp.frame_id = ?
            ))
          ORDER BY mn.created_at, mn.id LIMIT 200`)
        .bind(targetLanguage, farmId, target.capture_session_id, target.frame_id, target.frame_id)
        .all<StoredNoteRow>()
      : await env.DB.prepare(`${baseSelect}
          WHERE mn.farm_id = ? AND mn.capture_session_id = ? AND mn.track_key = '__SESSION__'
            AND mn.target_frame_id IS NULL AND mn.status = 'ACTIVE'
          ORDER BY mn.created_at, mn.id LIMIT 200`)
        .bind(targetLanguage, farmId, target.capture_session_id)
        .all<StoredNoteRow>();
    return rows.results;
  },

  async saveTranslations(notes, noteIds, targetLanguage, translated, now) {
    const storedTranslations = await env.DB.batch(notes.map((note, index) => env.DB.prepare(`INSERT INTO mite_record_note_translations(
        id, note_id, source_language, target_language, source_updated_at,
        translated_content, detected_source_language, provider, model_version, created_at, updated_at
      ) SELECT ?, current.id, ?, ?, current.updated_at, ?, ?, 'GOOGLE_TRANSLATE_V2', ?, ?, ?
      FROM mite_record_notes current
      WHERE current.id = ? AND current.updated_at = ? AND current.content = ? AND current.status = 'ACTIVE'
      ON CONFLICT(note_id, target_language) DO UPDATE SET
        source_language = excluded.source_language,
        detected_source_language = excluded.detected_source_language,
        source_updated_at = excluded.source_updated_at,
        translated_content = excluded.translated_content,
        provider = excluded.provider,
        model_version = excluded.model_version,
        updated_at = excluded.updated_at`)
      .bind(crypto.randomUUID(), note.language, targetLanguage,
        translated[index].content, translated[index].detectedSourceLanguage,
        translated[index].model, now, now, noteIds[index], note.updated_at, note.content)));
    return storedTranslations.map((result) => Boolean(result.meta.changes));
  },

  async insertNote({ id, farmId, target, rootParentId, memberId, authorName, role, accountCode, language, content, now }) {
    await env.DB.prepare(`INSERT INTO mite_record_notes(
      id, farm_id, capture_session_id, track_key, target_frame_id,
      evidence_frame_prediction_id, parent_note_id, author_member_id,
      author_name_snapshot, author_role_snapshot, author_account_snapshot,
      language, content, status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)`)
      .bind(id, farmId, target.capture_session_id, target.track_key,
        target.frame_id, target.id, rootParentId, memberId,
        authorName, role, accountCode,
        language, content, now, now).run();
  },

  async updateNote(noteId, farmId, memberId, content, language, now) {
    await env.DB.batch([
      env.DB.prepare(`UPDATE mite_record_notes SET content = ?, language = ?, updated_at = ?
        WHERE id = ? AND farm_id = ? AND author_member_id = ? AND status = 'ACTIVE'`)
        .bind(content, language, now, noteId, farmId, memberId),
      env.DB.prepare('DELETE FROM mite_record_note_translations WHERE note_id = ?').bind(noteId),
    ]);
  },

  async markDeleted(noteId, farmId, now) {
    await env.DB.prepare(`UPDATE mite_record_notes SET status = 'DELETED', updated_at = ?
      WHERE id = ? AND farm_id = ? AND status = 'ACTIVE'`)
      .bind(now, noteId, farmId).run();
  },
};
