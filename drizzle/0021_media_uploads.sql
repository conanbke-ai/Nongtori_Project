-- Additive. Roll back the application by stopping writers and retaining this
-- table and its guards. Dropping tombstones would make late writes unsafe.
CREATE TABLE IF NOT EXISTS media_uploads (
  session_id TEXT PRIMARY KEY NOT NULL,
  farm_id TEXT NOT NULL, member_id TEXT NOT NULL, operation TEXT NOT NULL,
  request_key TEXT NOT NULL, fingerprint TEXT NOT NULL,
  fields TEXT NOT NULL, rgb_id TEXT NOT NULL, thermal_id TEXT,
  rgb_key TEXT NOT NULL UNIQUE, thermal_key TEXT UNIQUE,
  state TEXT NOT NULL CHECK(state IN ('OPEN','COMMITTED','FENCED')),
  rgb_version TEXT, thermal_version TEXT, created_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS media_active_request ON media_uploads(farm_id,member_id,operation,request_key)
  WHERE state <> 'FENCED';
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS media_request_history ON media_uploads(farm_id,member_id,operation,request_key);
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_claim BEFORE INSERT ON media_uploads
WHEN NEW.state<>'OPEN' OR NEW.operation NOT IN ('photo','video')
 OR (NEW.thermal_id IS NULL)<>(NEW.thermal_key IS NULL)
 OR EXISTS (SELECT 1 FROM media_uploads WHERE session_id=NEW.session_id OR rgb_key=NEW.rgb_key OR thermal_key=NEW.thermal_key)
 OR EXISTS (SELECT 1 FROM media_uploads WHERE farm_id=NEW.farm_id AND member_id=NEW.member_id
 AND operation=NEW.operation AND request_key=NEW.request_key AND state<>'FENCED')
 OR EXISTS (SELECT 1 FROM media_uploads WHERE rgb_key=NEW.thermal_key OR thermal_key=NEW.rgb_key)
 OR NEW.rgb_key=NEW.thermal_key
 OR EXISTS (SELECT 1 FROM media_uploads WHERE farm_id=NEW.farm_id AND member_id=NEW.member_id
 AND operation=NEW.operation AND request_key=NEW.request_key AND fingerprint<>NEW.fingerprint)
 OR EXISTS (SELECT 1 FROM capture_sessions WHERE id=NEW.session_id)
BEGIN SELECT RAISE(ABORT,'conflicting media claim'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_terminal BEFORE UPDATE ON media_uploads
WHEN NEW.fields<>OLD.fields OR NEW.rgb_id<>OLD.rgb_id OR NEW.thermal_id IS NOT OLD.thermal_id
 OR NEW.created_at<>OLD.created_at OR OLD.state<>'OPEN' OR NEW.state='OPEN' OR NEW.session_id<>OLD.session_id
 OR NEW.rgb_key<>OLD.rgb_key OR NEW.thermal_key IS NOT OLD.thermal_key
 OR NEW.farm_id<>OLD.farm_id OR NEW.member_id<>OLD.member_id OR NEW.operation<>OLD.operation
 OR NEW.request_key<>OLD.request_key OR NEW.fingerprint<>OLD.fingerprint
BEGIN SELECT RAISE(ABORT,'invalid media transition'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_keep_fence BEFORE DELETE ON media_uploads
BEGIN SELECT RAISE(ABORT,'media ownership retained'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_claim_keys BEFORE INSERT ON media_uploads
WHEN (EXISTS (SELECT 1 FROM capture_assets WHERE object_key IN (NEW.rgb_key,NEW.thermal_key))
 OR EXISTS (SELECT 1 FROM video_assets WHERE object_key IN (NEW.rgb_key,NEW.thermal_key))
 OR EXISTS (SELECT 1 FROM frames WHERE object_key IN (NEW.rgb_key,NEW.thermal_key))
 OR EXISTS (SELECT 1 FROM assets WHERE object_key IN (NEW.rgb_key,NEW.thermal_key))
 OR EXISTS (SELECT 1 FROM fruit_assessments WHERE object_key IN (NEW.rgb_key,NEW.thermal_key))
 OR EXISTS (SELECT 1 FROM video_assets WHERE source_uri IN (NEW.rgb_key,NEW.thermal_key)))
BEGIN SELECT RAISE(ABORT,'media reference conflict'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_fence BEFORE UPDATE OF state ON media_uploads
WHEN NEW.state='FENCED' AND (EXISTS (SELECT 1 FROM capture_assets WHERE object_key IN (NEW.rgb_key,NEW.thermal_key))
 OR EXISTS (SELECT 1 FROM video_assets WHERE object_key IN (NEW.rgb_key,NEW.thermal_key))
 OR EXISTS (SELECT 1 FROM frames WHERE object_key IN (NEW.rgb_key,NEW.thermal_key))
 OR EXISTS (SELECT 1 FROM assets WHERE object_key IN (NEW.rgb_key,NEW.thermal_key))
 OR EXISTS (SELECT 1 FROM fruit_assessments WHERE object_key IN (NEW.rgb_key,NEW.thermal_key))
 OR EXISTS (SELECT 1 FROM video_assets WHERE source_uri IN (NEW.rgb_key,NEW.thermal_key))
 OR EXISTS (SELECT 1 FROM capture_sessions WHERE id=NEW.session_id))
BEGIN SELECT RAISE(ABORT,'media reference conflict'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_capture_assets_object_key_INSERT BEFORE INSERT ON capture_assets
WHEN NEW.object_key IS NOT NULL AND EXISTS (SELECT 1 FROM media_uploads
 WHERE state='FENCED' AND (rgb_key=NEW.object_key OR thermal_key=NEW.object_key))
BEGIN SELECT RAISE(ABORT,'media reference conflict'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_capture_assets_object_key_UPDATE BEFORE UPDATE OF object_key ON capture_assets
WHEN NEW.object_key IS NOT NULL AND EXISTS (SELECT 1 FROM media_uploads
 WHERE state='FENCED' AND (rgb_key=NEW.object_key OR thermal_key=NEW.object_key))
BEGIN SELECT RAISE(ABORT,'media reference conflict'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_video_assets_object_key_INSERT BEFORE INSERT ON video_assets
WHEN NEW.object_key IS NOT NULL AND EXISTS (SELECT 1 FROM media_uploads
 WHERE state='FENCED' AND (rgb_key=NEW.object_key OR thermal_key=NEW.object_key))
BEGIN SELECT RAISE(ABORT,'media reference conflict'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_video_assets_object_key_UPDATE BEFORE UPDATE OF object_key ON video_assets
WHEN NEW.object_key IS NOT NULL AND EXISTS (SELECT 1 FROM media_uploads
 WHERE state='FENCED' AND (rgb_key=NEW.object_key OR thermal_key=NEW.object_key))
BEGIN SELECT RAISE(ABORT,'media reference conflict'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_frames_object_key_INSERT BEFORE INSERT ON frames
WHEN NEW.object_key IS NOT NULL AND EXISTS (SELECT 1 FROM media_uploads
 WHERE state='FENCED' AND (rgb_key=NEW.object_key OR thermal_key=NEW.object_key))
BEGIN SELECT RAISE(ABORT,'media reference conflict'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_frames_object_key_UPDATE BEFORE UPDATE OF object_key ON frames
WHEN NEW.object_key IS NOT NULL AND EXISTS (SELECT 1 FROM media_uploads
 WHERE state='FENCED' AND (rgb_key=NEW.object_key OR thermal_key=NEW.object_key))
BEGIN SELECT RAISE(ABORT,'media reference conflict'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_assets_object_key_INSERT BEFORE INSERT ON assets
WHEN NEW.object_key IS NOT NULL AND EXISTS (SELECT 1 FROM media_uploads
 WHERE state='FENCED' AND (rgb_key=NEW.object_key OR thermal_key=NEW.object_key))
BEGIN SELECT RAISE(ABORT,'media reference conflict'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_assets_object_key_UPDATE BEFORE UPDATE OF object_key ON assets
WHEN NEW.object_key IS NOT NULL AND EXISTS (SELECT 1 FROM media_uploads
 WHERE state='FENCED' AND (rgb_key=NEW.object_key OR thermal_key=NEW.object_key))
BEGIN SELECT RAISE(ABORT,'media reference conflict'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_fruit_assessments_object_key_INSERT BEFORE INSERT ON fruit_assessments
WHEN NEW.object_key IS NOT NULL AND EXISTS (SELECT 1 FROM media_uploads
 WHERE state='FENCED' AND (rgb_key=NEW.object_key OR thermal_key=NEW.object_key))
BEGIN SELECT RAISE(ABORT,'media reference conflict'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_fruit_assessments_object_key_UPDATE BEFORE UPDATE OF object_key ON fruit_assessments
WHEN NEW.object_key IS NOT NULL AND EXISTS (SELECT 1 FROM media_uploads
 WHERE state='FENCED' AND (rgb_key=NEW.object_key OR thermal_key=NEW.object_key))
BEGIN SELECT RAISE(ABORT,'media reference conflict'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_video_assets_source_uri_INSERT BEFORE INSERT ON video_assets
WHEN NEW.source_uri IS NOT NULL AND EXISTS (SELECT 1 FROM media_uploads
 WHERE state='FENCED' AND (rgb_key=NEW.source_uri OR thermal_key=NEW.source_uri))
BEGIN SELECT RAISE(ABORT,'media reference conflict'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_video_assets_source_uri_UPDATE BEFORE UPDATE OF source_uri ON video_assets
WHEN NEW.source_uri IS NOT NULL AND EXISTS (SELECT 1 FROM media_uploads
 WHERE state='FENCED' AND (rgb_key=NEW.source_uri OR thermal_key=NEW.source_uri))
BEGIN SELECT RAISE(ABORT,'media reference conflict'); END;

--> statement-breakpoint
CREATE VIEW IF NOT EXISTS media_verified AS
SELECT m.session_id FROM media_uploads m JOIN capture_sessions s ON s.id=m.session_id
WHERE s.farm_id=m.farm_id AND s.item_id IS NULLIF(json_extract(m.fields,'$[0]'),'')
  AND s.camera_id IS NULL AND (
  (m.operation='photo' AND s.pest_code=json_extract(m.fields,'$[1]') AND s.source_type='PERSONAL_CAPTURE'
    AND s.capture_mode='SINGLE_CAPTURE' AND s.house_id IS NULL AND s.bed_id IS NULL AND s.zone_id IS NULL
    AND NOT EXISTS (SELECT 1 FROM video_assets WHERE capture_session_id=m.session_id)
    AND (SELECT count(*) FROM capture_assets WHERE capture_session_id=m.session_id)=1+(m.thermal_key IS NOT NULL)
    AND EXISTS (SELECT 1 FROM capture_assets a WHERE a.capture_session_id=m.session_id
      AND a.id=m.rgb_id AND a.object_key=m.rgb_key AND a.modality='LEAF_RGB')
    AND (m.thermal_key IS NULL OR EXISTS (SELECT 1 FROM capture_assets a WHERE a.capture_session_id=m.session_id
      AND a.id=m.thermal_id AND a.object_key=m.thermal_key AND a.modality='LEAF_THERMAL')))
  OR (m.operation='video' AND s.source_type='VIDEO_IMPORT' AND s.capture_mode='COMBINED_VIDEO'
    AND s.house_id=json_extract(m.fields,'$[1]') AND s.bed_id=json_extract(m.fields,'$[2]')
    AND s.zone_id=json_extract(m.fields,'$[3]') AND s.pest_code IS NULL
    AND NOT EXISTS (SELECT 1 FROM capture_assets WHERE capture_session_id=m.session_id)
    AND (SELECT count(*) FROM video_assets WHERE capture_session_id=m.session_id)=1+(m.thermal_key IS NOT NULL)
    AND EXISTS (SELECT 1 FROM video_assets a WHERE a.capture_session_id=m.session_id
      AND a.id=m.rgb_id AND a.object_key=m.rgb_key AND a.modality='RGB_VIDEO')
    AND (m.thermal_key IS NULL OR EXISTS (SELECT 1 FROM video_assets a WHERE a.capture_session_id=m.session_id
      AND a.id=m.thermal_id AND a.object_key=m.thermal_key AND a.modality='THERMAL_VIDEO')))
);
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_require_assets BEFORE UPDATE OF state ON media_uploads
WHEN OLD.state='OPEN' AND NEW.state='COMMITTED' AND NOT EXISTS
 (SELECT 1 FROM media_verified WHERE session_id=OLD.session_id)
BEGIN SELECT RAISE(ABORT,'incomplete media commit'); END;
--> statement-breakpoint
-- A failed UPDATE can be a successful D1 statement with zero changes.
-- Persist a unique proof in the SAME batch. A NULL scalar aborts that batch.
CREATE TABLE IF NOT EXISTS media_commits(session_id TEXT PRIMARY KEY NOT NULL);
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_commit_guard BEFORE INSERT ON media_commits
WHEN NOT EXISTS (SELECT 1 FROM media_uploads WHERE session_id=NEW.session_id AND state='COMMITTED')
 OR EXISTS (SELECT 1 FROM media_commits WHERE session_id=NEW.session_id)
BEGIN SELECT RAISE(ABORT,'missing media transition'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_keep_commit BEFORE DELETE ON media_commits
BEGIN SELECT RAISE(ABORT,'immutable media receipt'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_no_commit_update BEFORE UPDATE ON media_commits
BEGIN SELECT RAISE(ABORT,'immutable media receipt'); END;
--> statement-breakpoint
-- A fence is the durable work record. Only positively acknowledged, immutable
-- versions are candidates. Nothing schedules deletion on the R2 binding.
CREATE VIEW IF NOT EXISTS media_reclamation AS
 SELECT session_id,rgb_key AS object_key,rgb_version AS version FROM media_uploads
 WHERE state='FENCED' AND rgb_version IS NOT NULL
 UNION ALL
 SELECT session_id,thermal_key,thermal_version FROM media_uploads
 WHERE state='FENCED' AND thermal_key IS NOT NULL AND thermal_version IS NOT NULL;
