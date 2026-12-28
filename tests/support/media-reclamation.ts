import assert from 'node:assert/strict';
import type { DatabaseSync } from 'node:sqlite';
import { reclaimMedia, syntheticLedger } from './synthetic-retirement';

// Synthetic conditional store only. Production R2 has no compare-and-delete.
export async function checkReclamation(sqlite: DatabaseSync, objects: Map<string, unknown>, keys: string[]) {
  const mediaLedger=syntheticLedger(sqlite);
  assert.ok(keys.length);
  const row = sqlite.prepare('SELECT * FROM media_uploads WHERE rgb_key=? OR thermal_key=?').get(keys[0],keys[0]);
  assert.equal(row?.state, 'FENCED');
  const id = String(row?.session_id);
  const jobs = await mediaLedger.retired(id);
  assert.deepEqual(jobs.map(j => j.object_key).sort(), [...keys].sort());
  const versions = new Map(keys.map(key => [key, 'original:' + key]));
  const removed = new Map<string,string>();
  const conditional = {
    async reconcile(key:string, version:string, attempt:string) {
      return removed.get(key) === version+attempt && !objects.has(key) ? 'removed' as const : 'unknown' as const;
    },
    async retireVersion(key: string, version: string, token:string, permitted:()=>boolean) {
      if (!permitted() || !objects.has(key)) return 'retained' as const;
      if (versions.get(key) !== version) return 'retained' as const;
      assert.ok(!removed.has(key));
      removed.set(key,version+token);
      versions.delete(key);
      objects.delete(key);
      return 'removed' as const;
    },
  };
  await assert.rejects(reclaimMedia(mediaLedger, id, {
    async retireVersion(key, version, token, permitted) {
      await conditional.retireVersion(key, version, token, permitted);
      throw Error('TEST_ONLY lost deletion response');
    },
  }), /lost deletion response/);
  await reclaimMedia(mediaLedger, id, conditional);
  assert.equal((await mediaLedger.retired(id)).length, 0);
  assert.equal(sqlite.prepare("SELECT count(*) n FROM synthetic_jobs JOIN media_retirements USING(object_key) WHERE session_id=? AND synthetic_jobs.state='DONE'").get(id)?.n, keys.length);
  assert.ok(keys.every(key => !objects.has(key)));
  versions.set(keys[0], 'replacement');
  await reclaimMedia(mediaLedger, id, conditional);
  assert.equal(versions.get(keys[0]), 'replacement');
}
