import { env } from 'cloudflare:workers';
import type { Claim, MediaLedger, Receipt } from '../application/media-upload';

// 0021 and 0022 are separately prepared migrations like 0020, not request-time DDL.
// Verify the full installed definitions, including every fence and index.
const schemaHash = '59984aeac4d55eaeb85fb8c9bfd4de9f64371b3c8248dfea81f5577d33d98624';
const validReceipt = `(m.state <> 'COMMITTED' OR EXISTS (
  SELECT 1 FROM media_verified v JOIN media_commits c ON v.session_id=c.session_id
  WHERE v.session_id=m.session_id))`;

// Exactly the same selection runs at discovery and inside the INSERT.
// V1 digests include metadata. With no byte-only digest, a same-target
// history can require consent but must never be inferred to be a match.
// Pre-ledger rows have no trustworthy member identity. Expose no ID.
const candidates = `WITH context AS (SELECT ? farm, ? member, ? op, ? digest, ? target),
  candidates AS (
    SELECT m.session_id,m.state,m.fingerprint,m.fields,m.request_key,${validReceipt} AS verified,m.rowid AS seq,NULL AS revision
    FROM media_uploads m, context c WHERE m.farm_id=c.farm AND m.member_id=c.member
    AND m.operation=c.op AND m.state<>'FENCED'
    AND (m.fingerprint=c.digest OR (m.fingerprint NOT GLOB 'v2:*' AND m.fields=c.target))
    UNION ALL
    SELECT s.id,'COMMITTED','','','',1,-1,
      json_array(s.source_type,s.capture_mode,s.item_id,s.pest_code,s.house_id,s.bed_id,s.zone_id,s.camera_id,
        s.started_at,s.created_at,
        (SELECT json_group_array(json_array(id,modality,object_key,size_bytes,created_at)) FROM
          (SELECT * FROM capture_assets WHERE capture_session_id=s.id ORDER BY id)),
        (SELECT json_group_array(json_array(id,modality,object_key,source_uri,camera_id,created_at)) FROM
          (SELECT * FROM video_assets WHERE capture_session_id=s.id ORDER BY id)))
      FROM context c, capture_sessions s WHERE s.farm_id=c.farm
      AND s.item_id IS NULLIF(json_extract(c.target,'$[0]'),'')
      AND ((c.op='photo' AND s.source_type='PERSONAL_CAPTURE' AND
        (s.pest_code=json_extract(c.target,'$[1]') OR (s.pest_code IS NULL AND EXISTS (
          SELECT 1 FROM capture_assets a WHERE a.capture_session_id=s.id AND a.modality IN ('LEAF_RGB','LEAF_THERMAL')))))
        OR (c.op='video' AND s.source_type='VIDEO_IMPORT' AND s.zone_id=json_extract(c.target,'$[3]')))
      AND NOT EXISTS (SELECT 1 FROM media_uploads u WHERE u.session_id=s.id)
  ) SELECT *,count(*) OVER () AS matches,
    (SELECT json_group_array(json_array(session_id,state,seq,revision)) FROM
      (SELECT session_id,state,seq,revision FROM candidates ORDER BY seq,session_id)) AS history,
    (sum(state='OPEN') OVER ()=1 AND seq=max(seq) OVER ()) AS uniqueLatestOpen,
    min(seq) OVER () AS oldest FROM candidates
    ORDER BY (state='OPEN') DESC,seq DESC LIMIT 1`;

export const mediaLedger: MediaLedger = {
  async ready() {
    const rows = await env.DB.prepare("SELECT sql FROM sqlite_master WHERE name GLOB 'media_*' ORDER BY name")
      .all<{ sql: string }>();
    const ddl = rows.results.map(row => row.sql.replace(/\s+/g, ' ').trim()).join('\n');
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ddl));
    if (Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, '0')).join('') !== schemaHash) return false;
    // SQLite permits creation of views before referenced columns exist.
    await env.DB.prepare(`SELECT session_id FROM media_verified UNION ALL SELECT object_key FROM media_retirements
      UNION ALL SELECT object_key FROM assets
      UNION ALL SELECT object_key FROM frames UNION ALL SELECT object_key FROM fruit_assessments
      UNION ALL SELECT source_uri FROM video_assets LIMIT 0`).all();
    return true;
  },
  async claim({ sessionId, farmId, memberId, operation, requestKey, fingerprint, assets, fields, predecessor }) {
    const scope = [farmId, memberId, operation, fingerprint];
    const insert = `INSERT INTO media_uploads
      (session_id,farm_id,member_id,operation,request_key,fingerprint,rgb_key,thermal_key,
       fields,rgb_id,thermal_id,state,created_at)`;
    const values = [sessionId, farmId, memberId, operation, requestKey, fingerprint, assets[0].key,
      assets[1]?.key ?? null, JSON.stringify(fields), assets[0].id, assets[1]?.id ?? null, new Date().toISOString()];

    if (predecessor?.action !== 'resume') {
      // Absent action and discovery require an empty slot. Explicit new
      // requires the same verified predecessor at the instant of insert.
      const expected = predecessor?.history ?? null;
      const result = await env.DB.prepare(`${insert} SELECT ?,?,?,?,?,?,?,?,?,?,?,'OPEN',?
        WHERE (SELECT CASE WHEN state='COMMITTED' AND verified=1 THEN history ELSE 0 END
          FROM (${candidates})) IS ?`)
        .bind(...values, ...scope, JSON.stringify(fields), expected).run();
      return result.meta.changes === 1;
    }

    // Retire and reserve together. Include tombstones in the comparison so
    // a stale resume cannot replace a newer attempt even after it failed.
    // A failed comparison produces a NULL primary key, aborting both writes.
    const expected = predecessor.sessionId;
    const fence = env.DB.prepare(`UPDATE media_uploads SET state='FENCED'
      WHERE session_id=? AND state='OPEN' AND farm_id=? AND member_id=? AND operation=? AND fingerprint=? AND request_key=?`)
      .bind(expected, ...scope, requestKey);
    const reserve = env.DB.prepare(`${insert}
      SELECT CASE WHEN (SELECT session_id FROM media_uploads
        WHERE farm_id=? AND member_id=? AND operation=? AND fingerprint=?
        ORDER BY rowid DESC LIMIT 1)=? AND EXISTS (SELECT 1 FROM media_uploads
        WHERE session_id=? AND request_key=? AND state='FENCED') THEN ? END,
        ?,?,?,?,?,?,?,?,?,?,'OPEN',?`)
      .bind(...scope, expected, expected, requestKey, ...values);
    const results = await env.DB.batch([fence, reserve]);
    return results[1].meta.changes === 1;
  },
  lookup({ farmId, memberId, operation, requestKey }) {
    return env.DB.prepare(`SELECT session_id,state,fingerprint,fields,request_key FROM media_uploads m
      WHERE farm_id=? AND member_id=? AND operation=? AND request_key=? AND ${validReceipt}
      ORDER BY (state='FENCED'), rowid DESC LIMIT 1`).bind(farmId, memberId, operation, requestKey).first<Receipt>();
  },
  async find({ farmId, memberId, operation }, fingerprint, fields) {
    const row = await env.DB.prepare(candidates).bind(farmId, memberId, operation, fingerprint, JSON.stringify(fields)).first<Receipt & { oldest: number }>();
    if (row && (row.oldest < 0 || (row.matches ?? 0) > 1)) {
      // Bind ambiguous consent to the exact ordered history without disclosing legacy IDs.
      const context = JSON.stringify([farmId, memberId, operation, fingerprint, fields, row.history]);
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(context));
      row.attempt = 'history-' + Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
    }
    return row;
  },
  async fence({ sessionId, farmId, memberId, operation, requestKey, fingerprint }, versions) {
    const result = await env.DB.prepare(`UPDATE media_uploads SET state='FENCED',rgb_version=?,thermal_version=?
      WHERE session_id=? AND state='OPEN' AND farm_id=? AND member_id=? AND operation=? AND request_key=? AND fingerprint=?`)
      .bind(versions[0] ?? null, versions[1] ?? null, sessionId, farmId, memberId, operation, requestKey, fingerprint).run();
    return result.meta.changes === 1;
  },
};

// Both statements belong to the SAME batch as all session and asset inserts.
// A missing/ignored transition yields NULL and aborts the proof insert.
export function commitMedia({ sessionId, farmId, memberId, operation, requestKey, fingerprint, assets, fields }: Claim) {
  return [
    env.DB.prepare(`UPDATE media_uploads SET state='COMMITTED' WHERE session_id=? AND state='OPEN'
      AND farm_id=? AND member_id=? AND operation=? AND request_key=? AND fingerprint=?
      AND fields=? AND rgb_id=? AND rgb_key=? AND thermal_id IS ? AND thermal_key IS ?
      AND EXISTS (SELECT 1 FROM farm_members WHERE id=? AND farm_id=? AND status='ACTIVE')
      AND EXISTS (SELECT 1 FROM farms f WHERE f.id=media_uploads.farm_id AND f.status='ACTIVE')
      AND (json_extract(fields,'$[0]')='' OR EXISTS (SELECT 1 FROM farm_items i
        WHERE i.id=json_extract(media_uploads.fields,'$[0]') AND i.farm_id=media_uploads.farm_id AND i.status='ACTIVE'))
      AND (operation='photo' OR EXISTS (SELECT 1 FROM zones z JOIN beds b ON b.id=z.bed_id
        JOIN houses h ON h.id=b.house_id WHERE h.farm_id=media_uploads.farm_id
        AND h.id=json_extract(media_uploads.fields,'$[1]') AND b.id=json_extract(media_uploads.fields,'$[2]')
        AND z.id=json_extract(media_uploads.fields,'$[3]')
        AND h.status<>'ARCHIVED' AND b.status<>'ARCHIVED' AND z.status<>'ARCHIVED'))`)
      .bind(sessionId, farmId, memberId, operation, requestKey, fingerprint, JSON.stringify(fields),
        assets[0].id, assets[0].key, assets[1]?.id ?? null, assets[1]?.key ?? null, memberId, farmId),
    env.DB.prepare(`INSERT INTO media_commits(session_id) VALUES ((SELECT session_id FROM media_uploads
      WHERE session_id=? AND state='COMMITTED' AND farm_id=? AND member_id=? AND request_key=? AND fingerprint=?))`)
      .bind(sessionId, farmId, memberId, requestKey, fingerprint),
  ];
}
