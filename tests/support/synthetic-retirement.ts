import type { DatabaseSync } from 'node:sqlite';

// Test-only capability. The mock owns exactly these buckets and example.test
// is a distinct service. No such resolver or authority exists in production.
function resolveFixture(uri: unknown) {
  if (uri === null || uri === '/crops/strawberry-cover-v1.png') return '';
  if (typeof uri !== 'string') return '?';
  try {
    const url = new URL(uri);
    if (url.origin === 'https://example.test') return '';
    if (url.protocol === 'r2:' && ['host','bucket','mock'].includes(url.host)) {
      return decodeURIComponent(url.pathname.slice(1)) || '?';
    }
  } catch { /* Keep opaque references unresolved. */ }
  return '?';
}

const columns = [['video_assets','source_uri'],['crop_profiles','image_uri'],['forecast_model_registry','artifact_uri']];
type Job = { object_key:string; version:string; attempt:string | null };
type Store = {
  // 'closed' certifies the old attempt cannot have an effect, even later.
  reconcile?(key:string, version:string, attempt:string): Promise<'removed'|'closed'|'unknown'|'busy'>;
  retireVersion(key:string, version:string, attempt:string, permitted:()=>boolean): Promise<'removed'|'retained'>;
};

export function syntheticLedger(db:DatabaseSync) {
  if (db.prepare('PRAGMA database_list').all().some(row=>row.file)) throw Error('memory fixtures only');
  db.function('fixture_key', { deterministic:true }, resolveFixture);
  db.exec(`CREATE TABLE IF NOT EXISTS synthetic_jobs(
    object_key TEXT PRIMARY KEY REFERENCES media_retirements(object_key),
    attempt TEXT NOT NULL UNIQUE, state TEXT NOT NULL CHECK(state IN ('CLAIMED','HELD','DONE')))`);
  for (const [table,column] of columns) {
    for (const event of ['INSERT','UPDATE']) {
      db.exec(`CREATE TRIGGER IF NOT EXISTS fixture_${table}_${event} BEFORE ${event==='INSERT'?event:'UPDATE OF '+column} ON ${table}
        WHEN EXISTS (SELECT 1 FROM media_retirements WHERE object_key=fixture_key(NEW.${column}))
        BEGIN SELECT RAISE(ABORT,'fixture URI conflict'); END`);
    }
  }
  const clear = columns.map(([table,column])=>
    `NOT EXISTS (SELECT 1 FROM ${table} WHERE fixture_key(${column}) IN ('?',r.object_key))`).join(' AND ');
  const safe = `SELECT r.object_key,r.version FROM media_retirements r JOIN media_uploads m USING(session_id)
    WHERE r.session_id=? AND r.state='HELD' AND m.state='FENCED' AND m.fingerprint GLOB 'v2:*'
    AND r.object_key GLOB 'ntm2-*' AND length(r.version)>0
    AND ((r.object_key=m.rgb_key AND r.version=m.rgb_version) OR (r.object_key=m.thermal_key AND r.version=m.thermal_version))
    AND NOT EXISTS (SELECT 1 FROM capture_sessions WHERE id=r.session_id)
    AND ${['capture_assets','video_assets','assets','frames','fruit_assessments'].map(table=>
      `NOT EXISTS (SELECT 1 FROM ${table} WHERE object_key=r.object_key)`).join(' AND ')}
    AND ${clear}`;
  return {
    async retired(id:string) {
      return db.prepare(`SELECT s.*,j.attempt FROM (${safe}) s LEFT JOIN synthetic_jobs j USING(object_key)
        WHERE j.state IS NULL OR j.state='CLAIMED'`).all(id) as Job[];
    },
    claim(id:string, job:Job, token:string) {
      return db.prepare(`INSERT INTO synthetic_jobs SELECT object_key,?,'CLAIMED' FROM (${safe})
        WHERE object_key=? AND version=? ON CONFLICT(object_key) DO UPDATE SET attempt=excluded.attempt
        WHERE state='CLAIMED' AND attempt=?`).run(token,id,job.object_key,job.version,job.attempt).changes===1;
    },
    permitted(id:string,job:Job,token:string) {
      return !!db.prepare(`SELECT 1 FROM (${safe}) JOIN synthetic_jobs USING(object_key)
        WHERE object_key=? AND version=? AND attempt=? AND state='CLAIMED'`).get(id,job.object_key,job.version,token);
    },
    finish(key:string, token:string, state:'HELD'|'DONE') {
      return db.prepare("UPDATE synthetic_jobs SET state=? WHERE object_key=? AND attempt=? AND state='CLAIMED'")
        .run(state,key,token).changes===1;
    },
  };
}

// A synchronous fixture effect must check permitted() immediately before
// changing its Map. A claim alone never grants permission to retry.
export async function reclaimMedia(ledger:ReturnType<typeof syntheticLedger>, id:string, store:Store) {
  for (const job of await ledger.retired(id)) {
    const {object_key:key,version,attempt}=job;
    if (attempt) {
      const evidence=await store.reconcile?.(key,version,attempt);
      if (evidence==='busy' || !evidence) continue;
      if (evidence!=='closed') {
        ledger.finish(key,attempt,evidence==='removed'?'DONE':'HELD');
        continue;
      }
    }
    const token=crypto.randomUUID();
    if (!ledger.claim(id,job,token)) continue;
    const result=await store.retireVersion(key,version,token,()=>ledger.permitted(id,job,token));
    ledger.finish(key,token,result==='removed'?'DONE':'HELD');
  }
}
