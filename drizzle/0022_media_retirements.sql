-- Apply after 0021 with old writers stopped. Never backfill old keys or
-- drop ownership rows on rollback. No production deletion worker.
CREATE TABLE IF NOT EXISTS media_retirements (
  object_key TEXT PRIMARY KEY NOT NULL,
  session_id TEXT NOT NULL REFERENCES media_uploads(session_id),
  version TEXT,
  state TEXT NOT NULL CHECK(state='HELD')
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS media_retired_session ON media_retirements(session_id,state);
--> statement-breakpoint
-- A single component is disjoint from the slash-delimited legacy writers.
CREATE TRIGGER IF NOT EXISTS media_private_claim BEFORE INSERT ON media_uploads
WHEN NEW.fingerprint NOT GLOB 'v2:*' OR NEW.session_id GLOB '*[^a-z0-9-]*'
 OR instr(NEW.rgb_key,'/') OR instr(NEW.thermal_key,'/')
 OR NEW.rgb_key NOT GLOB ('ntm2-'||NEW.operation||'-'||NEW.session_id||'-'||
    CASE NEW.operation WHEN 'photo' THEN 'LEAF_RGB-' ELSE 'RGB_VIDEO-' END||'*')
 OR NEW.thermal_key NOT GLOB ('ntm2-'||NEW.operation||'-'||NEW.session_id||'-'||
    CASE NEW.operation WHEN 'photo' THEN 'LEAF_THERMAL-' ELSE 'THERMAL_VIDEO-' END||'*')
BEGIN SELECT RAISE(ABORT,'invalid private key'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_retire AFTER UPDATE OF state ON media_uploads
WHEN NEW.state='FENCED' AND NEW.fingerprint GLOB 'v2:*'
BEGIN
  INSERT INTO media_retirements(object_key,session_id,version,state)
    SELECT rgb_key,NEW.session_id,rgb_version,'HELD'
      FROM media_uploads WHERE session_id=NEW.session_id
    UNION ALL
    SELECT thermal_key,NEW.session_id,thermal_version,'HELD'
      FROM media_uploads WHERE session_id=NEW.session_id AND thermal_key IS NOT NULL;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_retirement_owner BEFORE INSERT ON media_retirements
WHEN EXISTS(SELECT 1 FROM media_retirements WHERE object_key=NEW.object_key)
 OR NEW.state<>'HELD' OR NOT EXISTS (
   SELECT 1 FROM media_uploads WHERE session_id=NEW.session_id AND state='FENCED'
   AND fingerprint GLOB 'v2:*' AND ((rgb_key=NEW.object_key AND rgb_version IS NEW.version)
     OR (thermal_key=NEW.object_key AND thermal_version IS NEW.version)))
BEGIN SELECT RAISE(ABORT,'unowned retirement'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_retirement_terminal BEFORE UPDATE ON media_retirements
BEGIN SELECT RAISE(ABORT,'immutable retirement'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_retirement_keep BEFORE DELETE ON media_retirements
BEGIN SELECT RAISE(ABORT,'permanent retirement'); END;
-- Unknown URI ownership: never authorize cleanup. Only direct key equality
-- is meaningful without an authoritative bucket and URI resolver.
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_direct_crop_profiles_INSERT BEFORE INSERT ON crop_profiles
WHEN EXISTS(SELECT 1 FROM media_retirements WHERE object_key=NEW.image_uri)
BEGIN SELECT RAISE(ABORT,'media URI conflict'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_direct_crop_profiles_UPDATE BEFORE UPDATE OF image_uri ON crop_profiles
WHEN EXISTS(SELECT 1 FROM media_retirements WHERE object_key=NEW.image_uri)
BEGIN SELECT RAISE(ABORT,'media URI conflict'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_direct_forecast_model_registry_INSERT BEFORE INSERT ON forecast_model_registry
WHEN EXISTS(SELECT 1 FROM media_retirements WHERE object_key=NEW.artifact_uri)
BEGIN SELECT RAISE(ABORT,'media URI conflict'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS media_direct_forecast_model_registry_UPDATE BEFORE UPDATE OF artifact_uri ON forecast_model_registry
WHEN EXISTS(SELECT 1 FROM media_retirements WHERE object_key=NEW.artifact_uri)
BEGIN SELECT RAISE(ABORT,'media URI conflict'); END;
