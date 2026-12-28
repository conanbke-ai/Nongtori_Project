import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { identifyMedia } from '../../app/features/records/presentation/media-request';
import { mediaLedger } from '../../app/features/records/infrastructure/media-ledger';
import { mediaFingerprint } from '../../app/features/records/domain/media-fingerprint';
import { mediaKey } from '../../app/features/records/domain/media-key';
import { reclaimMedia, syntheticLedger } from './synthetic-retirement';
import { saveMedia } from '../../app/features/records/application/media-upload';
import { GET, POST as registerVideo } from '../../app/api/video-sessions/route';
import { NextResponse } from 'next/server';

// Per test file, run the real POST, authorization, bootstrap and SQL in memory.
const sqlite = new DatabaseSync(':memory:');
sqlite.exec('PRAGMA foreign_keys=ON');
const migrations = readdirSync('drizzle').filter(name => name.endsWith('.sql')).sort();
for (const file of migrations.filter(name => name < '0014')) sqlite.exec(readFileSync('drizzle/' + file, 'utf8'));
let sample = '';
let item = '';
let action = '';
let attempt = '';
let fault = '';
let batches = 0;
let readFault = '';
let intent = '';
let puts = 0;
let lateWrite: () => Promise<unknown>;
let latePut: () => void;
function prepare(sql: string) {
  let args: (string | number | null)[] = [];
  return {
    sql,
    bind(...values: typeof args) { args = values; return this; },
    async first() {
      if (readFault && sql.includes('FROM media_uploads')) {
        if (readFault === 'timeout') return new Promise<never>(() => {});
        throw Error('TEST_ONLY read');
      }
      return sqlite.prepare(sql).get(...args) ?? null;
    },
    async all() {
      if (readFault && sql.includes('FROM capture_sessions cs')) {
        if (readFault === 'timeout') await new Promise(resolve => setTimeout(resolve, 5));
        throw Error('TEST_ONLY ' + readFault);
      }
      return { results: sqlite.prepare(sql).all(...args), success: true, meta: {} }; },
    async run() {
      if (sql.includes("UPDATE media_uploads SET state='COMMITTED'")) {
        if (fault === 'zero') args[0] = 'not-owned';
        if (fault === 'wrong-owner') args[2] = 'second';
        if (fault === 'revoked') sqlite.exec("UPDATE farm_members SET status='INACTIVE' WHERE id='owner'");
      }
      if (sql.includes('INSERT INTO capture_sessions') && fault === 'wrong-item') args[2] = 'other-item';
      if (sql.includes('INSERT INTO capture_assets') || sql.includes('INSERT INTO video_assets')) {
        if (fault === 'missing' && String(args[2]).includes('THERMAL')) return { success: true, meta: { changes: 0 } };
        if (fault === 'wrong-modality') args[2] = 'THERMAL_VIDEO';
        if (fault === 'wrong-key') args[3] = 'different/' + args[3];
        if (fault === 'extra' && String(args[2]).includes('RGB')) sqlite.prepare(sql).run('extra', args[1], args[2], 'extra-key', ...args.slice(4));
      }
      const changes = Number(sqlite.prepare(sql).run(...args).changes);
      if (fault === 'claim-ack' && sql.includes('INSERT INTO media_uploads')) throw Error('TEST_ONLY lost claim receipt');
      return { success: true, meta: { changes } };
    },
  };
}
const DB = { prepare, async batch(statements: ReturnType<typeof prepare>[]) {
  if (fault === 'late') {
    lateWrite = () => DB.batch(statements);
    throw Error('TEST_ONLY in flight');
  }
  if (statements.some(statement => statement.sql.includes('INSERT INTO capture_sessions'))) batches++;
  sqlite.exec('BEGIN');
  try {
    const results = [];
    for (const statement of statements) results.push(await statement.run());
    if (fault === 'rollback') throw Error('TEST_ONLY rollback');
    sqlite.exec('COMMIT');
    if (fault === 'lost') throw Error('TEST_ONLY lost reply');
    return results;
  } catch (error) {
    if (sqlite.isTransaction) sqlite.exec('ROLLBACK');
    throw error;
  }
} };
const objects = new Map<string, string>();
let deletes = 0;
let release: () => void;
let started: () => void;
const FILES = {
  async put(key: string, stream: ReadableStream, options: { onlyIf?: Headers }) {
    puts++;
    if (fault === 'occupied') objects.set(key, 'PREEXISTING');
    if (objects.has(key) && options.onlyIf?.get('if-none-match') === '*') return null;
    if (fault === 'concurrent' && key.includes('RGB')) {
      await new Promise<void>(resolve => { release = resolve; started(); });
    }
    if (fault === 'partial' || fault === 'other' || fault === 'partial-rgb') {
      if (key.includes(fault === 'partial-rgb' ? 'RGB' : 'THERMAL')) throw Error('TEST_ONLY thermal');
      await new Promise<void>(resolve => { release = resolve; started(); });
    }
    const content = await new Response(stream).text();
    if (fault === 'late-put' && key.includes('THERMAL')) {
      latePut = () => objects.set(key, content);
      throw Error('TEST_ONLY uncertain put');
    }
    objects.set(key, content);
    if (fault === 'other') {
      const video = key.startsWith('ntm2-video-');
      const target = video ? 'video_assets' : 'capture_assets';
      assert.equal(sqlite.prepare('SELECT id FROM ' + target + ' WHERE object_key=?').get(key), undefined);
      insert('capture_sessions', { id: 'other', farm_id: 'a', capture_mode: video ? 'COMBINED_VIDEO' : 'SINGLE_CAPTURE', source_type: video ? 'VIDEO_IMPORT' : 'PERSONAL_CAPTURE', processing_status: 'UPLOADED_AWAITING_MODEL' });
      insert(target, { id: 'other-asset', capture_session_id: 'other', object_key: key, modality: video ? 'RGB_VIDEO' : 'LEAF_RGB' });
    }
    if (fault === 'put-lost' && key.includes('THERMAL')) throw Error('TEST_ONLY put reply');
    if (fault === 'mismatch') return { key: 'other', version:'foreign' };
    if (fault === 'no-version') return { key };
    return { key, version: 'v-' + key };
  },
  async delete(key: string) { deletes++; objects.delete(key); },
};
Object.assign(globalThis, { nongtoriTestEnv: { DB, FILES } });
const { ensureSchema } = await import('../../db');
await ensureSchema();
for (const file of migrations.filter(name => name >= '0014' && name < '0021')) sqlite.exec(readFileSync('drizzle/' + file, 'utf8'));
function insert(table: string, values: Record<string, string | number>) {
  for (const col of sqlite.prepare('PRAGMA table_info(' + table + ')').all()) {
    const key = String(col.name);
    if (!(key in values) && col.notnull && col.dflt_value === null) values[key] = String(col.type).includes('INT') ? 0 : 'TEST_ONLY';
  }
  const keys = Object.keys(values);
  sqlite.prepare('INSERT INTO ' + table + '(' + keys.join(',') + ') VALUES (' + keys.map(() => '?').join(',') + ')').run(...Object.values(values));
}
insert('farms', { id: 'a', status: 'ACTIVE' });
insert('farm_members', { id: 'owner', farm_id: 'a', role: 'OWNER', login_id: 'owner', identity_provider: 'SITES', identity_subject: 'owner', status: 'ACTIVE' });
insert('crop_types', { code: 'TEST_ONLY' });
insert('farm_items', { id: 'crop', farm_id: 'a', status: 'ACTIVE' });
insert('houses', { id: 'house', farm_id: 'a', status: 'ACTIVE' });
insert('beds', { id: 'bed', house_id: 'house', status: 'ACTIVE' });
insert('zones', { id: 'zone', bed_id: 'bed', status: 'ACTIVE' });

insert('farms', { id: 'b', code: 'b', status: 'ACTIVE' });
insert('farm_members', { id: 'second', farm_id: 'a', role: 'OWNER', login_id: 'second', identity_provider: 'SITES', identity_subject: 'second', status: 'ACTIVE' });
const originalMigration = readFileSync('drizzle/0021_media_uploads.sql', 'utf8');
const upgrade = readFileSync('drizzle/0022_media_retirements.sql', 'utf8');
const migration = originalMigration + '\n' + upgrade;
insert('capture_sessions', { id: 'legacy', farm_id: 'a', capture_mode: 'SINGLE_CAPTURE', source_type: 'PERSONAL_CAPTURE', processing_status: 'UPLOADED_AWAITING_MODEL' });
insert('capture_assets', { id: 'legacy-a', capture_session_id: 'legacy', object_key: 'legacy/key', modality: 'LEAF_RGB' });
const old = () => sqlite.prepare("SELECT * FROM capture_assets WHERE id='legacy-a'").get();
const previous = old();
assert.equal(await mediaLedger.ready(), false);
sqlite.exec('BEGIN');
sqlite.exec(originalMigration);
assert.equal(await mediaLedger.ready(), false);
sqlite.exec(upgrade);
assert.equal(await mediaLedger.ready(), true);
assert.deepEqual(old(), previous);
sqlite.exec('ROLLBACK');
assert.deepEqual(old(), previous);
assert.equal(sqlite.prepare("SELECT name FROM sqlite_master WHERE name='media_uploads'").get(), undefined);
sqlite.exec(migration.split('--> statement-breakpoint')[0]);
assert.equal(await mediaLedger.ready(), false);
sqlite.exec(migration);
sqlite.exec(migration);
assert.equal(await mediaLedger.ready(), true);
assert.deepEqual(old(), previous);

export function checkUploads(route: 'pest-capture' | 'video-upload', post: (request: Request) => Promise<Response>) {
  const photo = route === 'pest-capture';
  const table = photo ? 'capture_assets' : 'video_assets';
  function submit(content = 'TEST_ONLY', actor = 'owner', farm = 'a', name = sample, mime = photo ? 'image/png' : 'video/mp4') {
    const body = new FormData();
    if (item) body.set('itemId', item);
    if (action) body.set('mediaAction', action);
    if (attempt) body.set('mediaAttempt', attempt);
    if (intent) body.set('requestId', intent);
    body.set('farmId', farm); body.set('pestCode', 'APHID'); body.set('zoneId', farm === 'b' ? 'zone-b' : 'zone');
    for (const channel of ['rgb', 'thermal']) {
      body.set(channel + (photo ? 'Image' : 'Video'), new File([sample + ':' + content], name + (photo ? '.png' : '.mp4'), { type: mime }));
    }
    return post(new Request('https://nongtori.test/api/' + route, { method: 'POST', body, headers: { 'oai-authenticated-user-id': actor } }));
  }
  function snapshot() {
    const rows = sqlite.prepare('SELECT object_key FROM ' + table).all();
    return [sqlite.prepare('SELECT COUNT(*) n FROM capture_sessions').get()?.n, rows.length, objects.size,
      rows.filter(row => !objects.has(String(row.object_key))).length, deletes, batches];
  }
  function readSessions() {
    return GET(new Request('https://nongtori.test/api/video-sessions', { headers: { 'oai-authenticated-user-id': 'owner' } }));
  }
  function reset(scenario: string) {
    sqlite.exec('DELETE FROM capture_assets; DELETE FROM video_assets; DELETE FROM capture_sessions');
    objects.clear();
    puts = batches = deletes = 0;
    sample = scenario;
    action = attempt = '';
    intent = 'synthetic-intent-' + scenario;
    fault = scenario;
  }
  test(route + ' missing or partial schema blocks all puts before claim, retry after provisioning', async () => {
    reset('schema');
    for (const ddl of ['DROP TABLE media_uploads', 'DROP TRIGGER media_terminal',
      'DROP TRIGGER media_terminal; CREATE TRIGGER media_terminal BEFORE UPDATE ON media_uploads BEGIN SELECT 1; END']) {
      sqlite.exec('BEGIN;' + ddl);
      try {
        await ensureSchema();
        const unavailable = await submit();
        assert.equal(unavailable.status, 503);
        assert.equal((await unavailable.json() as { code: string }).code, 'MEDIA_SCHEMA_UNAVAILABLE');
        assert.equal(puts, 0);
      } finally { sqlite.exec('ROLLBACK'); }
    }
    assert.equal((await submit()).status, 201);
  });

  if (!photo) test('recovery schema alone preserves unknown URI objects without enabling cleanup', async () => {
    reset('rollback');
    sample='preserve';
    intent=crypto.randomUUID();
    assert.equal((await submit()).status,400);
    fault='';
    const key=String(sqlite.prepare('SELECT rgb_key FROM media_uploads WHERE request_key=?').get('id:'+intent)?.rgb_key);
    assert.equal(sqlite.prepare("SELECT name FROM sqlite_master WHERE name LIKE 'fixture_%' OR name='synthetic_jobs'").get(),undefined);
    for (const sourceUri of ['https://example.test/video', 'r2://unverified/'+key]) {
      const response=await registerVideo(new Request('https://nongtori.test/api/video-sessions',{
        method:'POST',headers:{'oai-authenticated-user-id':'owner'},
        body:JSON.stringify({farmId:'a',sourceType:'VIDEO_IMPORT',videos:[{modality:'RGB_VIDEO',sourceUri}]}),
      }));
      assert.equal(response.status,201);
    }
    assert.equal(sqlite.prepare('SELECT state FROM media_retirements WHERE object_key=?').get(key)?.state,'HELD');
    assert.throws(()=>sqlite.prepare("UPDATE media_retirements SET state='DONE' WHERE object_key=?").run(key),/immutable/);
    assert.equal(objects.size,2);
    assert.equal(deletes,0);
  });

  for (const scenario of ['zero','wrong-owner','revoked','wrong-item','missing','extra','wrong-modality','wrong-key']) {
    test(route + ' atomic rollback ' + scenario, async () => {
      reset(scenario);
      assert.equal((await submit()).status, 400);
      assert.deepEqual(snapshot(), [0, 0, 2, 0, 0, 1]);
      assert.equal(sqlite.prepare("SELECT state FROM media_uploads WHERE request_key=?").get('id:' + intent)?.state, 'FENCED');
      assert.throws(() => sqlite.prepare("INSERT OR REPLACE INTO media_uploads SELECT session_id,farm_id,member_id,operation,request_key,fingerprint,fields,rgb_id,thermal_id,rgb_key,thermal_key,'OPEN',NULL,NULL,created_at FROM media_uploads WHERE request_key=?").run('id:' + intent), /conflicting media claim/);
    });
  }
  test(route + ' corrupted modality, missing row and additional row cannot be replayed', async () => {
    reset('corrupt');
    assert.equal((await submit()).status, 201);
    for (const sql of ["UPDATE " + table + " SET modality='INVALID'", 'DELETE FROM ' + table,
      "UPDATE " + table + " SET object_key='other/'||object_key"]) {
      sqlite.exec('BEGIN');
      try {
        sqlite.exec(sql);
        assert.equal((await submit()).status, 400);
        assert.equal(puts, 2);
      } finally { sqlite.exec('ROLLBACK'); }
    }
  });
  test(route + ' legacy ambiguity requires user choice, no silent receipt reuse', async () => {
    reset('legacy');
    intent = '';
    assert.equal((await submit()).status, 201);
    assert.equal((await submit()).status, 409);
    assert.deepEqual(snapshot(), [1,2,2,0,0,1]);
  });

  for (const scenario of ['lost', 'response', 'rollback', 'partial', 'partial-rgb', 'other', 'put-lost', 'collision', 'read-error', 'timeout', 'late', 'retry']) {
    test(route + ' ' + scenario, async t => {
      reset(scenario);
      if (scenario === 'response') {
        const json = NextResponse.json;
        t.mock.method(NextResponse, 'json', (body: unknown, init?: ResponseInit) => {
          if (init?.status === 201) throw Error('TEST_ONLY response');
          return json(body, init);
        });
      }
      if (scenario === 'collision') {
        let id = 0;
        t.mock.method(crypto, 'randomUUID', () => 'test-' + ++id);
        assert.equal((await submit()).status, 201);
        id = 0;
        intent += '-another';
        assert.equal((await submit('DIFFERENT')).status, 400);
        assert.deepEqual(snapshot(), [1, 2, 2, 0, 0, 1]);
        assert.deepEqual([...objects.values()], ['collision:TEST_ONLY', 'collision:TEST_ONLY']);
        return;
      }
      if (scenario === 'partial' || scenario === 'partial-rgb' || scenario === 'other') {
        const waiting = new Promise<void>(resolve => { started = resolve; });
        let finished = false;
        const pending = submit().finally(() => { finished = true; });
        await waiting;
        await new Promise(resolve => setImmediate(resolve));
        release();
        assert.equal(finished, false);
        assert.equal((await pending).status, 400);
        t.diagnostic('delayed sibling ' + snapshot().join('/'));
        assert.deepEqual(snapshot(), scenario === 'other' ? [1, 1, 1, 0, 0, 0] : [0, 0, 1, 0, 0, 0]);
        fault = '';
        assert.equal((await submit()).status, scenario === 'other' ? 400 : 201);
        assert.deepEqual(snapshot(), scenario === 'other' ? [1, 1, 1, 0, 0, 0] : [1, 2, 3, 0, 0, 1]);
        return;
      }
      if (['retry', 'read-error', 'timeout'].includes(scenario)) fault = 'lost';
      if (scenario === 'read-error' || scenario === 'timeout') readFault = scenario;
      const reply = await submit();
      const recovered = scenario === 'lost' || scenario === 'retry';
      assert.equal(reply.status, recovered ? 201 : 400);
      const receipt = await reply.json() as { sessionId?: string; error?: string };
      if (recovered) assert.equal(receipt.sessionId, sqlite.prepare('SELECT id FROM capture_sessions').get()?.id);
      else if (['late','rollback','put-lost'].includes(scenario)) assert.equal((receipt as { code?: string }).code, 'MEDIA_FENCED');
      else assert.match(receipt.error ?? '', /확인이 보류/);
      t.diagnostic('sessions/assets/objects/dangling/deletes/batches ' + snapshot().join('/'));
      if (scenario === 'rollback') {
        assert.deepEqual(snapshot(), [0, 0, 2, 0, 0, 1]);
        const row = sqlite.prepare('SELECT * FROM media_uploads WHERE request_key=?').get('id:' + intent);
        assert.equal(row?.state, 'FENCED');
        assert.ok(row?.rgb_version && row?.thermal_version);
        fault = '';
        assert.equal((await submit()).status, 201);
        assert.deepEqual(snapshot(), [1, 2, 4, 0, 0, 2]);
        return;
      }
      if (scenario === 'put-lost') return assert.deepEqual(snapshot(), [0, 0, 2, 0, 0, 0]);
      if (scenario === 'read-error' || scenario === 'timeout') {
        readFault = scenario;
        try { await assert.rejects(readSessions(), new RegExp('TEST_ONLY ' + scenario)); }
        finally { readFault = ''; }
        fault = '';
        assert.equal((await submit()).status, 201);
        assert.equal(puts, 2);
      }
      if (scenario === 'late') {
        const before = await (await readSessions()).json() as { sessions: unknown[] };
        assert.equal(before.sessions.length, 0);
        fault = '';
        await assert.rejects(lateWrite(), /media reference conflict/);
        const after = await (await readSessions()).json() as { sessions: unknown[] };
        assert.equal(after.sessions.length, 0);
        assert.deepEqual(snapshot(), [0, 0, 2, 0, 0, 1]);
        assert.equal((await submit()).status, 201);
        assert.deepEqual(snapshot(), [1, 2, 4, 0, 0, 2]);
        return;
      }
      if (scenario === 'retry') {
        fault = '';
        const replay = await submit();
        assert.equal(replay.status, 201);
        assert.deepEqual(await replay.json(), receipt);
        assert.equal(puts, 2);
        t.diagnostic('manual replay sessions ' + snapshot()[0]);
        assert.equal(snapshot()[0], 1, 'manual replay still duplicates a committed upload');
      }
      assert.deepEqual(snapshot(), [1, 2, 2, 0, 0, 1]);
    });
  }
  test(route + ' simultaneous replay, altered content, farm and member isolation', async () => {
    reset('concurrent');
    const waiting = new Promise<void>(resolve => { started = resolve; });
    const first = submit();
    await waiting;
    try {
      assert.equal((await submit()).status, 400);
      assert.equal((await submit('DIFFERENT')).status, 409);
      assert.equal((await submit('TEST_ONLY', 'owner', 'b')).status, 403);
      assert.equal(puts, 2);
    } finally { release(); }
    const receipt = await (await first).json();
    fault = '';
    assert.deepEqual(await (await submit()).json(), receipt);
    assert.equal((await submit('DIFFERENT')).status, 409);
    assert.deepEqual(snapshot(), [1, 2, 2, 0, 0, 1]);
    assert.equal((await submit('TEST_ONLY', 'second')).status, 201);
    assert.deepEqual(snapshot(), [2, 4, 4, 0, 0, 2]);
  });

  for (const mode of ['resume', 'new']) {
    test(route + ' atomic reservation ' + mode, async t => {
      reset('reservation-' + mode);
      intent = crypto.randomUUID();
      const original = intent;
      action = 'discover';
      if (mode === 'resume') fault = 'claim-ack';
      assert.equal((await submit()).status, mode === 'resume' ? 400 : 201);
      fault = '';
      intent = crypto.randomUUID();
      const choice = await submit();
      assert.equal(choice.status, 409);
      const source = await choice.json() as { attempt: string; canStartNew: boolean };
      assert.equal(source.canStartNew, mode === 'new');
      attempt = source.attempt;
      action = mode;
      intent = mode === 'resume' ? original : crypto.randomUUID();
      const claim = mediaLedger.claim;
      let competitor = 0;
      let entered = false;
      // Both pass their preflight. Run the competing tab to completion
      // immediately before the first tab's reservation statement.
      t.mock.method(mediaLedger, 'claim', async (input: Parameters<typeof claim>[0]) => {
        if (!entered) {
          entered = true;
          intent = crypto.randomUUID();
          action = mode === 'resume' ? 'discover' : 'new';
          competitor = (await submit()).status;
        }
        return claim(input);
      });
      const first = await submit();
      const count = mode === 'resume' ? 1 : 2;
      t.diagnostic(JSON.stringify({ first: first.status, competitor, puts, snapshot: snapshot() }));
      assert.deepEqual([first.status, competitor], mode === 'resume' ? [201,409] : [409,201]);
      assert.equal(puts, count * 2);
      assert.deepEqual(snapshot(), [count,count*2,count*2,0,0,count]);
      assert.equal(sqlite.prepare("SELECT count(*) n FROM media_uploads m JOIN capture_sessions s ON s.id=m.session_id WHERE m.state='COMMITTED'").get()?.n, count);
      action = 'discover';
      intent = crypto.randomUUID();
      const latest = await (await submit()).json() as { attempt: string; canStartNew: boolean };
      assert.equal(latest.canStartNew, true);
      assert.notEqual(latest.attempt, attempt);
      action = 'new';
      attempt = latest.attempt;
      assert.equal((await submit()).status, 201);
      assert.equal(puts, (count+1)*2);
    });
  }

  test(route + ' failed replacement rolls back fence, successor blocks discovery before PUT', async t => {
    reset('claim-ack');
    sample = 'replace-collision';
    intent = crypto.randomUUID();
    const owner = intent;
    assert.equal((await submit()).status, 400);
    fault = '';
    const prior = sqlite.prepare('SELECT * FROM media_uploads WHERE request_key=?').get('id:' + owner)!;
    action = 'resume';
    attempt = String(prior.session_id);
    const claim = mediaLedger.claim;
    let collision = true;
    let blocked: Response | undefined;
    t.mock.method(mediaLedger, 'claim', async (input: Parameters<typeof claim>[0]) => {
      if (collision) {
        input.assets[0].key = String(prior.rgb_key);
        return claim(input);
      }
      const reserved = await claim(input);
      if (input.requestKey === 'id:' + owner) {
        intent = crypto.randomUUID();
        action = 'discover';
        blocked = await submit();
      }
      return reserved;
    });
    assert.equal((await submit()).status, 400);
    assert.deepEqual(sqlite.prepare('SELECT * FROM media_uploads WHERE session_id=?').get(attempt), prior);
    assert.equal(puts, 0);
    collision = false;
    const winner = await submit();
    assert.equal(winner.status, 201);
    assert.equal(blocked?.status, 409);
    const choice = await blocked.json() as { attempt: string; canStartNew: boolean };
    assert.equal(choice.canStartNew, false);
    assert.equal(choice.attempt, (await winner.json() as { sessionId: string }).sessionId);
    assert.equal(puts, 2);
    assert.deepEqual(snapshot(), [1,2,2,0,0,1]);
  });

  test(route + ' actionless ID cannot bypass discovery', async () => {
    reset('actionless');
    const receipt = await submit();
    assert.equal(receipt.status, 201);
    assert.deepEqual(await (await submit()).json(), await receipt.json());
    intent = crypto.randomUUID();
    assert.equal((await submit()).status, 409);
    assert.equal(puts, 2);
    assert.deepEqual(snapshot(), [1,2,2,0,0,1]);
  });

  for (const target of photo ? ['farms','farm_items'] : ['farms','farm_items','zones','houses','beds']) {
    test(route + ' archive during PUT ' + target, async () => {
      reset('concurrent');
      sample = 'archive-' + target;
      intent = crypto.randomUUID();
      item = 'crop';
      const waiting = new Promise<void>(resolve => { started = resolve; });
      const uploading = submit();
      await waiting;
      const id = { farms: 'a', farm_items: 'crop', zones: 'zone', houses: 'house', beds: 'bed' }[target]!;
      const status = sqlite.prepare('UPDATE ' + target + ' SET status=? WHERE id=?');
      try {
        status.run('ARCHIVED', id);
        fault = '';
        release();
        const result = await uploading;
        assert.equal(result.status, 400);
        assert.equal((await result.json() as { code: string }).code, 'MEDIA_FENCED');
        assert.deepEqual(snapshot(), [0,0,2,0,0,1]);
        assert.equal((await submit()).status, 422);
        assert.equal(puts, 2);
        status.run('ACTIVE', id);
        const success = await submit();
        assert.equal(success.status, 201);
        status.run('ARCHIVED', id);
        if (target === 'farms') assert.equal((await submit()).status, 422);
        else {
          assert.deepEqual(await (await submit()).json(), await success.json());
          assert.equal((await submit('CHANGED')).status, 422);
          assert.equal((await submit('TEST_ONLY','second')).status, 422);
          assert.equal((await submit('TEST_ONLY','owner','b')).status, 403);
        }
        assert.equal(puts, 4);
      } finally { status.run('ACTIVE', id); item = ''; }
    });
  }

  test(route + ' lost claim, new tab discovers the ID and explicitly resumes with fresh keys', async () => {
    reset('claim-ack');
    sample = 'new-tab';
    intent = crypto.randomUUID();
    const previous = intent;
    assert.equal((await submit()).status, 400);
    fault = '';
    intent = crypto.randomUUID();
    action = 'discover';
    const response = await submit();
    assert.equal(response.status, 409);
    const choice = await response.json() as { requestId: string; attempt: string; canStartNew: boolean };
    assert.equal(choice.requestId, previous);
    assert.equal(choice.canStartNew, false);
    assert.equal(puts, 0);
    attempt = choice.attempt;
    action = 'new';
    assert.equal((await submit()).status, 409);
    action = 'resume';
    intent = previous;
    assert.equal((await submit('DIFFERENT')).status, 409);
    assert.equal((await submit('TEST_ONLY', 'second')).status, 409);
    assert.equal((await submit('TEST_ONLY', 'owner', 'b')).status, 403);
    assert.equal(puts, 0);
    const resumed = await submit();
    assert.equal(resumed.status, 201);
    const receipt = await resumed.json() as { sessionId: string };
    assert.notEqual(receipt.sessionId, choice.attempt);
    const rows = sqlite.prepare('SELECT * FROM media_uploads WHERE request_key=? ORDER BY rowid').all('id:' + previous);
    assert.deepEqual(rows.map(r => r.state), ['FENCED','COMMITTED']);
    assert.notEqual(rows[0].rgb_key, rows[1].rgb_key);
    assert.notEqual(rows[0].thermal_key, rows[1].thermal_key);
    assert.equal((await submit()).status, 409, 'stale attempt cannot fence its successor');
    attempt = receipt.sessionId;
    assert.deepEqual(await (await submit()).json(), receipt);
    assert.deepEqual(snapshot(), [1,2,2,0,0,1]);
    intent = crypto.randomUUID();
    action = 'new';
    const separate = await submit();
    assert.equal(separate.status, 201);
    assert.deepEqual(await (await submit()).json(), await separate.json());
    assert.deepEqual(snapshot(), [2,4,4,0,0,2]);
  });

  test(route + ' old writer cannot attach delayed PUT after confirmed takeover', async () => {
    const sandbox=syntheticLedger(sqlite);
    reset('concurrent');
    sample = 'old-writer';
    intent = crypto.randomUUID();
    const waiting = new Promise<void>(resolve => { started = resolve; });
    const first = submit();
    await waiting;
    try {
      fault = '';
      action = 'discover';
      const choice = await (await submit()).json() as { attempt: string };
      attempt = choice.attempt;
      action = 'resume';
      assert.equal((await submit()).status, 201);
    } finally { release(); }
    await first;
    assert.deepEqual(snapshot(), [1,2,4,0,0,2]);
    assert.equal((await sandbox.retired(attempt)).length, 0);
    assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM ' + table + ' WHERE capture_session_id=?').get(attempt)?.n, 0);
  });

  test(route + ' member revocation blocks lookup and recovery', async () => {
    reset('revoked-lookup');
    assert.equal((await submit()).status, 201);
    sqlite.exec("UPDATE farm_members SET status='INACTIVE' WHERE id='owner'");
    try {
      action = 'discover';
      assert.equal((await submit()).status, 403);
      action = 'resume';
      assert.equal((await submit()).status, 403);
      assert.equal(puts, 2);
    } finally { sqlite.exec("UPDATE farm_members SET status='ACTIVE' WHERE id='owner'"); }
  });

  test(route + ' new and resumed actions require the correct fingerprint and attempt', async () => {
    reset('choice');
    action = 'discover';
    const original = await submit();
    assert.equal(original.status, 201);
    assert.deepEqual(await (await submit()).json(), await original.clone().json());
    assert.equal((await submit('REVISED')).status, 409);
    intent = crypto.randomUUID();
    const choice = await (await submit()).json() as { canStartNew: boolean; requestId: string; attempt: string };
    assert.equal(choice.canStartNew, true);
    assert.equal(choice.attempt, (await original.json() as { sessionId: string }).sessionId);
    action = 'new';
    attempt = crypto.randomUUID();
    assert.equal((await submit()).status, 409);
    assert.deepEqual(snapshot(), [1,2,2,0,0,1]);
  });

  test(route + ' conditional put collision never acquires a cleanup version', async () => {
    reset('occupied');
    assert.equal((await submit()).status, 400);
    assert.deepEqual([...objects.values()], ['PREEXISTING', 'PREEXISTING']);
    assert.deepEqual(snapshot(), [0, 0, 2, 0, 0, 0]);
    const row = sqlite.prepare('SELECT * FROM media_uploads WHERE request_key=?').get('id:' + intent);
    assert.equal(row?.state, 'FENCED');
    assert.equal(row?.rgb_version, null);
    assert.equal(row?.thermal_version, null);
    assert.equal((await submit('DIFFERENT')).status, 409);
  });

  test(route + ' synthetic version-conditional cleanup, terminal fence and replacement safety', async () => {
    const sandbox=syntheticLedger(sqlite);
    reset('guard');
    const keys = (photo ? ['LEAF_RGB','LEAF_THERMAL'] : ['RGB_VIDEO','THERMAL_VIDEO'])
      .map(modality => mediaKey(photo ? 'photo' : 'video', 'guard', modality, 'bin'));
    const assets = keys.map(key => ({ id: key, key, modality: key, file: new File(['TEST_ONLY'], key) }));
    const result = await saveMedia(mediaLedger, {
      async put(_id, asset) {
        objects.set(asset.key, 'original');
        return 'original';
      },
    }, {
      sessionId: 'guard', farmId: 'a', memberId: 'owner', operation: photo ? 'photo' : 'video',
      requestId: intent, fields: [], assets, async commit() { throw Error('TEST_ONLY'); },
    });
    assert.equal(result.kind, 'fenced');
    assert.equal(objects.size, 2);
    sqlite.exec('SAVEPOINT synthetic_seals');
    await reclaimMedia(sandbox, 'guard', {
      async retireVersion(key, version, _token, permitted) {
        assert.ok(permitted());
        assert.equal(sqlite.prepare("SELECT state FROM media_uploads WHERE session_id='guard'").get()?.state, 'FENCED');
        if (key === keys[1]) objects.set(key, 'replacement');
        if (objects.get(key) !== version) return 'retained';
        objects.delete(key);
        return 'removed';
      },
    });
    assert.deepEqual([...objects.entries()], [[keys[1], 'replacement']]);
    assert.equal(sqlite.prepare('SELECT state FROM media_retirements WHERE object_key=?').get(keys[1])?.state, 'HELD');
    assert.throws(() => sqlite.exec("UPDATE media_uploads SET state='COMMITTED' WHERE session_id='guard'"), /invalid media transition/);
    for (const target of ['capture_assets','video_assets','frames','assets','fruit_assessments']) {
      assert.throws(() => insert(target, { id: 'late', object_key: keys[0] }), /media reference conflict/);
    }
    assert.throws(()=>insert('video_assets',{id:'encoded',source_uri:'r2://host/%6E'+keys[0].slice(1)}),/URI/);
    sqlite.exec('ROLLBACK TO synthetic_seals; RELEASE synthetic_seals');
  });

  test(route + ' lost claim acknowledgement stays OPEN without another writer', async () => {
    reset('claim-ack');
    assert.equal((await submit()).status, 400);
    fault = '';
    assert.equal((await submit()).status, 400);
    assert.equal(puts, 0);
    assert.equal(sqlite.prepare('SELECT state FROM media_uploads WHERE request_key=?').get('id:' + intent)?.state, 'OPEN');
  });

  test(route + ' late put cannot replace a retry or acquire a cleanup version', async () => {
    reset('late-put');
    assert.equal((await submit()).status, 400);
    const row = sqlite.prepare('SELECT * FROM media_uploads WHERE request_key=?').get('id:' + intent);
    assert.equal(row?.state, 'FENCED');
    assert.equal(row?.thermal_version, null);
    assert.equal(sqlite.prepare('SELECT state FROM media_retirements WHERE object_key=?').get(String(row?.thermal_key))?.state, 'HELD');
    assert.ok(row?.rgb_version);
    fault = '';
    assert.equal((await submit('REVISED')).status, 409);
    assert.equal((await submit()).status, 201);
    latePut();
    assert.deepEqual(snapshot(), [1, 2, 4, 0, 0, 1]);
    assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM ' + table + ' WHERE object_key=?').get(String(row?.thermal_key))?.n, 0);
  });

  for (const scenario of ['mismatch','no-version']) {
    test(route + ' uncertain storage acknowledgement ' + scenario, async () => {
      const sandbox=syntheticLedger(sqlite);
      reset(scenario);
      assert.equal((await submit()).status, 400);
      assert.deepEqual(snapshot(), [0,0,2,0,0,0]);
      const id = sqlite.prepare('SELECT session_id FROM media_uploads WHERE request_key=?').get('id:' + intent)?.session_id;
      assert.equal(sqlite.prepare("SELECT count(*) n FROM media_retirements WHERE session_id=? AND state='HELD'").get(String(id))?.n, 2);
      await reclaimMedia(sandbox,String(id),{ async retireVersion() { throw Error('unknown owner'); } });
    });
  }

  test(route + ' bytes determine identity within scope; metadata still needs valid format', async () => {
    reset('bytes');
    action = 'discover';
    const first = await submit();
    assert.equal(first.status, 201);
    const receipt = await first.json();
    const renamed = () => submit('TEST_ONLY','owner','a','renamed',photo ? 'image/jpeg' : 'video/webm');
    assert.deepEqual(await (await renamed()).json(), receipt);
    assert.equal((await submit('TEST_ONLY','owner','a','renamed','text/plain')).status, 422);
    assert.equal((await submit('different')).status, 409);
    assert.ok([...objects.keys()].every(k => k.startsWith(photo ? 'ntm2-photo-' : 'ntm2-video-') && !k.includes('/')));
    intent = crypto.randomUUID();
    const prompt = await renamed();
    assert.equal(prompt.status, 409);
    const choice = await prompt.json() as { attempt: string; kind: string };
    assert.equal(choice.kind, 'choice');
    assert.equal(puts, 2);
    action = 'new';
    attempt = choice.attempt;
    assert.equal((await renamed()).status, 201);
    intent = crypto.randomUUID();
    action = 'discover';
    const multiple = await (await submit()).json() as { kind: string; requestId?: string };
    assert.equal(multiple.kind, 'new-only');
    assert.equal(multiple.requestId, undefined);
    assert.equal(puts, 4);
    assert.equal((await submit('different')).status, 201);
    intent = crypto.randomUUID();
    item = 'crop';
    try { assert.equal((await submit()).status, 201); } finally { item = ''; }
    assert.equal(puts, 8);
  });

  test(route + ' anonymous duplicate requires explicit separate intent, never infer a receipt', async () => {
    reset('anonymous');
    intent = '';
    assert.equal((await submit()).status, 201);
    assert.equal((await submit()).status, 409);
    action = 'discover';
    intent = crypto.randomUUID();
    const choice = await (await submit()).json() as { kind: string; attempt: string; requestId?: string };
    assert.equal(choice.kind, 'new-only');
    assert.equal(choice.requestId, undefined);
    action = 'resume';
    attempt = choice.attempt;
    assert.equal((await submit()).status, 409);
    assert.equal(puts, 2);
    action = 'new';
    assert.equal((await submit()).status, 201);
    assert.equal(puts, 4);
  });

  function historical(id: string) {
    insert('capture_sessions', { id, farm_id:'a', capture_mode:photo?'SINGLE_CAPTURE':'COMBINED_VIDEO',
      source_type:photo?'PERSONAL_CAPTURE':'VIDEO_IMPORT', processing_status:'REGISTERED',
      ...(photo ? { pest_code:'APHID' } : { zone_id:'zone', bed_id:'bed', house_id:'house' }) });
  }

  if (photo) test('mite legacy NULL target must not silently duplicate', async () => {
    reset('null-target');
    historical('old');
    sqlite.exec("UPDATE capture_sessions SET pest_code=NULL WHERE id='old'");
    insert('capture_assets', {id:'old-image',capture_session_id:'old',modality:'LEAF_RGB',object_key:'old/key'});
    objects.set('old/key','SYNTHETIC');
    const body = new FormData();
    body.set('farmId','a');
    body.set('rgbImage', new File(['SYNTHETIC'],'old.png',{type:'image/png'}));
    const mite = await import('../../app/api/mite-capture/route');
    const response = await mite.POST(new Request('https://nongtori.test/api/mite-capture',
      {method:'POST',body,headers:{'oai-authenticated-user-id':'owner'}}));
    assert.equal(response.status,409);
    assert.equal(puts,0);
    assert.deepEqual(snapshot(),[1,1,1,0,0,0]);
  });

  for (const change of ['member','history','during claim','payload']) {
    test(route + ' stale consent ' + change, async t => {
      reset('consent-' + change.replace(' ','-'));
      historical('h1');
      action='discover';
      const prompt = await submit();
      assert.equal(prompt.status,409);
      attempt=(await prompt.json() as {attempt:string}).attempt;
      action='new';
      if (change==='history') historical('h2');
      if (change==='during claim') {
        const reserve=mediaLedger.claim;
        t.mock.method(mediaLedger,'claim',async (input:Parameters<typeof reserve>[0])=>{
          historical('h2');
          return reserve(input);
        });
      }
      const stale=await submit(change==='payload'?'OTHER':'TEST_ONLY',change==='member'?'second':'owner');
      assert.equal(stale.status,409);
      assert.equal(puts,0);
      assert.equal(sqlite.prepare("SELECT count(*) n FROM media_uploads WHERE request_key=?").get('id:'+intent)?.n,0);
    });
  }

  test(route + ' lost ID guidance for newest identified open request', async () => {
    reset('ambiguous');
    assert.equal((await submit()).status,201);
    const original=intent=crypto.randomUUID();
    action='discover';
    attempt=(await (await submit()).json() as {attempt:string}).attempt;
    action='new';
    fault='claim-ack';
    assert.equal((await submit()).status,400);
    fault='';
    action='discover';
    intent=crypto.randomUUID();
    const blocked=await submit();
    assert.equal(blocked.status,409);
    const choice=await blocked.json() as {requestId:string; attempt:string; kind:string; canStartNew:boolean};
    assert.equal(choice.kind,'choice');
    assert.equal(choice.requestId,original);
    assert.equal(choice.canStartNew,false);
    assert.equal(puts,2);
    intent=original;
    attempt=choice.attempt;
    action='resume';
    assert.equal((await submit()).status,201);
    assert.deepEqual(snapshot(),[2,4,4,0,0,2]);
  });

  test(route + ' lost ID guidance for anonymous OPEN without takeover', async () => {
    reset('claim-ack');
    sample='anonymous-open';
    intent='';
    assert.equal((await submit()).status,400);
    fault='';
    for (const id of ['',crypto.randomUUID()]) {
      intent=id;
      action=id?'discover':'';
      const blocked=await submit();
      assert.equal(blocked.status,409);
      const detail=await blocked.json() as Record<string,string>;
      assert.equal(detail.code,'MEDIA_RECOVERY_REQUIRED');
      assert.match(detail.error,/기존 탭/);
      assert.equal(detail.requestId,undefined);
      assert.equal(detail.attempt,undefined);
    }
    assert.equal(puts,0);
  });

  for (const mutation of [...(photo ? ['target'] : ['uri']), 'key', 'during']) {
    test(route + ' semantic change ' + mutation, async t => {
      reset('semantic-' + mutation);
      historical('h');
      if (photo) sqlite.exec("UPDATE capture_sessions SET pest_code=NULL WHERE id='h'");
      insert(table,{id:'asset',capture_session_id:'h',modality:photo?'LEAF_RGB':'RGB_VIDEO',object_key:'old/key'});
      action='discover';
      const prompt=await submit();
      assert.equal(prompt.status,409);
      const choice=await prompt.json() as {attempt:string};
      assert.match(choice.attempt,/^history-[a-f0-9]{64}$/);
      attempt=choice.attempt;
      const change=()=>sqlite.exec(mutation==='target' ? "UPDATE capture_sessions SET pest_code='APHID' WHERE id='h'" :
        mutation==='uri' ? "UPDATE video_assets SET source_uri='https://example.test/new' WHERE id='asset'" :
        "UPDATE "+table+" SET object_key='new/key' WHERE id='asset'");
      if (mutation==='during') {
        const reserve=mediaLedger.claim;
        t.mock.method(mediaLedger,'claim',async(input:Parameters<typeof reserve>[0])=>{
          change();
          return reserve(input);
        });
      } else change();
      action='new';
      assert.equal((await submit()).status,409);
      assert.equal(puts,0);
      action='discover';
      const fresh=await (await submit()).json() as {attempt:string};
      assert.notEqual(fresh.attempt,attempt);
      assert.match(fresh.attempt,/^history-[a-f0-9]{64}$/);
    });
  }

  if (!photo) test('unrelated URI writers across farms during and after retirement', async () => {
    const sandbox=syntheticLedger(sqlite);
    reset('rollback');
    sample='uri-scope';
    intent=crypto.randomUUID();
    assert.equal((await submit()).status,400);
    fault='';
    const id=String(sqlite.prepare('SELECT session_id FROM media_uploads WHERE request_key=?').get('id:'+intent)?.session_id);
    insert('farm_members',{id:'uri-member',farm_id:'b',role:'OWNER',login_id:'uri-b',
      identity_provider:'SITES',identity_subject:'uri-b',status:'ACTIVE'});
    let cycle=0;
    async function normal() {
      const url='https://example.test/video/'+ ++cycle;
      for (const farmId of ['a','b']) {
        const response=await registerVideo(new Request('https://nongtori.test/api/video-sessions',{
          method:'POST', headers:{'oai-authenticated-user-id':farmId==='a'?'owner':'uri-b'},
          body:JSON.stringify({farmId,sourceType:'VIDEO_IMPORT',videos:[{modality:'RGB_VIDEO',sourceUri:url}]}),
        }));
        assert.equal(response.status,201);
      }
      assert.equal(sqlite.prepare('UPDATE video_assets SET source_uri=? WHERE source_uri=?').run(url+'/edit',url).changes,2);
      insert('crop_types',{code:'u'+cycle});
      insert('crop_profiles',{crop_code:'u'+cycle,image_uri:url});
      insert('forecast_model_registry',{id:'m'+cycle,model_version:'v'+cycle,artifact_uri:url});
      for (const [name,column] of [['crop_profiles','image_uri'],['forecast_model_registry','artifact_uri']]) {
        assert.equal(sqlite.prepare('UPDATE '+name+' SET '+column+'=? WHERE '+column+'=?').run(url+'/edit',url).changes,1);
      }
    }
    let checks=0;
    await normal();
    await reclaimMedia(sandbox,id,{async retireVersion(key,version,_attempt,permitted){
      checks++;
      await normal();
      assert.ok(permitted());
      if (checks===1 && version==='v-'+key && objects.delete(key)) return 'removed';
      return 'retained';
    }});
    assert.equal(checks,2);
    await normal();
    assert.equal(objects.size,1);
    assert.equal(sqlite.prepare("SELECT count(*) n FROM media_retirements WHERE session_id=? AND state='HELD'").get(id)?.n,2);
    assert.deepEqual(sqlite.prepare(`SELECT j.state FROM synthetic_jobs j JOIN media_retirements r USING(object_key)
      WHERE r.session_id=? ORDER BY j.state`).all(id).map(row=>row.state),['DONE','HELD']);
  });

  if (photo) test('confirmed no effect permits one new attempt', async () => {
    const sandbox=syntheticLedger(sqlite);
    reset('rollback');
    sample='retry-known';
    intent=crypto.randomUUID();
    assert.equal((await submit()).status,400);
    const id=String(sqlite.prepare('SELECT session_id FROM media_uploads WHERE request_key=?').get('id:'+intent)?.session_id);
    let calls=0;
    const store={
      async reconcile(){return 'closed' as const;},
      async retireVersion(){
        if (++calls===1) throw Error('before effect');
        return 'retained' as const;
      },
    };
    await assert.rejects(reclaimMedia(sandbox,id,store),/before effect/);
    await reclaimMedia(syntheticLedger(sqlite),id,store);
    await reclaimMedia(sandbox,id,store);
    assert.equal(calls,3);
    assert.equal(objects.size,2);
  });

  if (photo) test('ambiguous effect never retries and invalidates late permission', async () => {
    const sandbox=syntheticLedger(sqlite);
    reset('rollback');
    sample='unknown-attempt';
    intent=crypto.randomUUID();
    assert.equal((await submit()).status,400);
    const id=String(sqlite.prepare('SELECT session_id FROM media_uploads WHERE request_key=?').get('id:'+intent)?.session_id);
    let late!:()=>boolean;
    await assert.rejects(reclaimMedia(sandbox,id,{async retireVersion(_key,_version,_attempt,permitted){
      late=permitted;
      throw Error('uncertain');
    }}),/uncertain/);
    const restarted=syntheticLedger(sqlite);
    let count=0;
    await reclaimMedia(restarted,id,{
      async reconcile(){return 'unknown';},
      async retireVersion(){count++;return 'retained';},
    });
    assert.equal(count,1,'only the untouched sibling may run');
    assert.equal(late(),false);
    assert.equal(objects.size,2);
    assert.equal((await restarted.retired(id)).length,0);
    assert.equal(sqlite.prepare(`SELECT count(*) n FROM synthetic_jobs j JOIN media_retirements r USING(object_key)
      WHERE r.session_id=? AND j.state='HELD' AND r.state='HELD'`).get(id)?.n,2);
  });

  test(route + ' URI race before and after retirement reservation', async t => {
    const sandbox=syntheticLedger(sqlite);
    reset('rollback');
    sample='uri-race';
    intent=crypto.randomUUID();
    assert.equal((await submit()).status,400);
    const id=String(sqlite.prepare('SELECT session_id FROM media_uploads WHERE request_key=?').get('id:'+intent)?.session_id);
    historical('uri');
    const alias=(key:string)=>insert('video_assets',{id:'reference',capture_session_id:'uri',modality:'RGB_VIDEO',source_uri:'r2://bucket/'+key});
    const list=sandbox.retired;
    const key=(await list(id))[0].object_key;
    const register=(sourceUri:string)=>registerVideo(new Request('https://nongtori.test/api/video-sessions',{
      method:'POST', headers:{'oai-authenticated-user-id':'owner'},
      body:JSON.stringify({farmId:'a',sourceType:'VIDEO_IMPORT',videos:[{modality:'RGB_VIDEO',sourceUri}]}),
    }));
    assert.equal((await register('r2://mock/'+key)).status,400);
    assert.equal(sandbox.finish(key,'stale','DONE'),false);
    assert.throws(()=>sqlite.prepare("UPDATE media_retirements SET state='DONE' WHERE object_key=?").run(key),/immutable/);
    t.mock.method(sandbox,'retired',async (session:string)=>{
      const rows=await list(session);
      insert('video_assets',{id:'reference',capture_session_id:'uri',modality:'RGB_VIDEO',source_uri:'r2://unknown/opaque'});
      return rows;
    });
    await reclaimMedia(sandbox,id,{async retireVersion(){assert.fail('stale READY used');}});
    assert.equal(sqlite.prepare("SELECT count(*) n FROM media_retirements WHERE session_id=? AND state='HELD'").get(id)?.n,2);
    t.mock.restoreAll();
    sqlite.exec("DELETE FROM video_assets WHERE id='reference'");
    sqlite.exec('SAVEPOINT uri_seals');
    await reclaimMedia(sandbox,id,{async retireVersion(key,version){
      assert.equal(sandbox.claim(id,{object_key:key,version,attempt:null},crypto.randomUUID()),false);
      sqlite.exec(`INSERT OR IGNORE INTO crop_profiles(crop_code,image_uri,updated_at)
        VALUES ('STRAWBERRY','/crops/strawberry-cover-v1.png','TEST_ONLY')`);
      assert.throws(()=>alias('%6E'+key.slice(1)),/URI/);
      assert.throws(()=>alias(key),/URI/);
      return 'retained';
    }});
    assert.equal(objects.size,2);
    assert.equal((await list(id)).length,0);
    assert.throws(()=>alias('%6E'+key.slice(1)),/URI/);
    sqlite.exec('ROLLBACK TO uri_seals; RELEASE uri_seals');
  });

  test(route + ' unlinked historical sessions never grant recovery rights', async () => {
    reset('unlinked');
    insert('capture_sessions', { id: 'pre-ledger', farm_id: 'a',
      ...(photo ? { pest_code:'APHID' } : { zone_id:'zone', bed_id:'bed', house_id:'house' }),
      capture_mode: photo ? 'SINGLE_CAPTURE' : 'COMBINED_VIDEO',
      source_type: photo ? 'PERSONAL_CAPTURE' : 'VIDEO_IMPORT', processing_status:'REGISTERED' });
    assert.equal((await submit()).status, 409);
    action = 'discover';
    const prompt = await submit();
    assert.equal(prompt.status, 409);
    const choice = await prompt.json() as { kind: string; attempt: string; requestId?: string };
    assert.equal(choice.kind, 'new-only');
    assert.match(choice.attempt, /^history-[a-f0-9]{64}$/);
    assert.equal(choice.requestId, undefined);
    assert.equal(puts, 0);
    action = 'new';
    attempt = choice.attempt;
    assert.equal((await submit()).status, 201);
    assert.equal(puts, 2);
  });

  test(route + ' retirement requires authority and writer closure, aliases stop recovery', async () => {
    const sandbox=syntheticLedger(sqlite);
    reset('rollback');
    sample = 'retire';
    intent = crypto.randomUUID();
    assert.equal((await submit()).status, 400);
    const row = sqlite.prepare('SELECT * FROM media_uploads WHERE request_key=?').get('id:' + intent)!;
    const id = String(row.session_id);
    assert.equal((await sandbox.retired(id)).length, 2);
    insert('capture_sessions', { id:'alias', farm_id:'a', capture_mode:'VIDEO', source_type:'VIDEO_IMPORT', processing_status:'REGISTERED' });
    insert('video_assets', { id:'alias-file', capture_session_id:'alias', modality:'RGB_VIDEO', source_uri:'r2://test/opaque' });
    await reclaimMedia(sandbox, id, { async retireVersion() { throw Error('alias passed'); } });
    sqlite.exec("DELETE FROM video_assets WHERE id='alias-file'");
    const busy = String(row.thermal_key);
    const authorities = new Set([busy]);
    const writers = new Set([busy]);
    let calls = 0;
    const store = {
      async retireVersion(key: string,_v:string,_attempt:string,permitted:()=>boolean) {
        assert.ok(permitted());
        calls++;
        assert.throws(() => insert(table, { id:'late-ref',capture_session_id:'alias',object_key:key }), /media reference conflict/);
        if (!authorities.has(key) || writers.has(key)) return 'retained' as const;
        objects.delete(key);
        return 'removed' as const;
      },
    };
    await Promise.all([reclaimMedia(sandbox,id,store),reclaimMedia(sandbox,id,store)]);
    assert.equal(calls, 2);
    assert.equal(objects.size, 2);
    assert.equal((await sandbox.retired(id)).length, 0);
    assert.equal(sqlite.prepare("SELECT count(*) n FROM media_retirements WHERE state='HELD' AND session_id=?").get(id)?.n, 2);
    assert.throws(() => sqlite.prepare("UPDATE media_retirements SET state='READY' WHERE session_id=?").run(id), /immutable retirement/);
    assert.throws(() => sqlite.prepare('DELETE FROM media_retirements WHERE session_id=?').run(id), /permanent retirement/);
  });

  test(route + ' upgrade preserves old receipts and tombstones, unresolved legacy OPEN blocks writers', async () => {
    const sandbox=syntheticLedger(sqlite);
    reset('upgrade');
    item = 'crop';
    const kind = photo ? 'photo' : 'video';
    const fields = photo ? [item,'APHID'] : [item,'house','bed','zone'];
    const modalities = photo ? ['LEAF_RGB','LEAF_THERMAL'] : ['RGB_VIDEO','THERMAL_VIDEO'];
    const digest = await mediaFingerprint([kind,'a',...fields,...modalities],
      modalities.map(() => new File(['upgrade:TEST_ONLY'], photo ? 'upgrade.png' : 'upgrade.mp4',
        {type:photo ? 'image/png' : 'video/mp4'})), true);
    // Simulate the 0021 writer while the new application is offline.
    sqlite.exec('DROP TRIGGER media_private_claim; DROP TRIGGER media_retire');
    const oldId = crypto.randomUUID();
    const seed = (id: string, key: string) => insert('media_uploads', {
      session_id:id, farm_id:'a', member_id:'owner', operation:kind, request_key:key,
      fields:JSON.stringify(fields),fingerprint:digest,rgb_id:id+'-r',thermal_id:id+'-t',
      rgb_key:'old/'+id+'/r',thermal_key:'old/'+id+'/t',state:'OPEN',
    });
    seed('retired','legacy:old-retired');
    sqlite.exec("UPDATE media_uploads SET state='FENCED',rgb_version='old' WHERE session_id='retired'");
    seed(oldId,'id:'+intent);
    insert('capture_sessions', { id:oldId, farm_id:'a', item_id:item,
      ...(photo ? {pest_code:'APHID'} : {house_id:'house',bed_id:'bed',zone_id:'zone'}),
      capture_mode:photo ? 'SINGLE_CAPTURE' : 'COMBINED_VIDEO', source_type:photo ? 'PERSONAL_CAPTURE' : 'VIDEO_IMPORT',
      processing_status:'REGISTERED' });
    for (const [index, suffix] of ['r','t'].entries()) insert(table, {id:oldId+'-'+suffix,
      capture_session_id:oldId,object_key:'old/'+oldId+'/'+suffix,modality:modalities[index]});
    sqlite.prepare("UPDATE media_uploads SET state='COMMITTED' WHERE session_id=?").run(oldId);
    insert('media_commits', {session_id:oldId});
    const prior = () => sqlite.prepare('SELECT * FROM media_uploads WHERE session_id=?').get(oldId);
    const saved = prior();
    assert.equal((await submit()).status, 503);
    sqlite.exec(upgrade);
    sqlite.exec(upgrade);
    assert.deepEqual(prior(), saved);
    assert.equal((await sandbox.retired('retired')).length, 0);
    action = 'discover';
    assert.equal((await (await submit()).json() as { sessionId: string }).sessionId, oldId);
    assert.equal((await submit('TEST_ONLY','owner','a','renamed')).status, 409);
    intent = crypto.randomUUID();
    const uncertain = await submit('TEST_ONLY','owner','a','renamed');
    assert.equal(uncertain.status, 409);
    assert.equal((await uncertain.json() as {kind:string}).kind, 'new-only');
    sqlite.exec('DROP TRIGGER media_private_claim');
    seed('unresolved','legacy:old-open');
    sqlite.exec(upgrade);
    action = 'new';
    attempt = oldId;
    assert.equal((await submit()).status, 409);
    action = 'discover';
    assert.equal((await submit()).status, 409);
    assert.equal(puts, 0);
    assert.deepEqual(prior(), saved);
    item = '';
  });

  test(route + ' same identity and ID on two authorized farms never share a receipt', async () => {
    reset('two-farms');
    insert('farm_members', {id:'b-member',farm_id:'b',role:'WORKER',login_id:'owner-b',
      identity_provider:'SITES',identity_subject:'b:owner',status:'ACTIVE'});
    insert('houses',{id:'house-b',farm_id:'b',status:'ACTIVE'});
    insert('beds',{id:'bed-b',house_id:'house-b',status:'ACTIVE'});
    insert('zones',{id:'zone-b',bed_id:'bed-b',status:'ACTIVE'});
    action = 'discover';
    const a = await submit();
    const b = await submit('TEST_ONLY','owner','b');
    assert.equal(a.status, 201);
    assert.equal(b.status, 201);
    const receipt = await b.json();
    assert.notDeepEqual(await a.json(), receipt);
    assert.deepEqual(await (await submit('TEST_ONLY','owner','b')).json(), receipt);
    sqlite.exec("UPDATE farm_members SET status='INACTIVE' WHERE id='b-member'");
    assert.equal((await submit('TEST_ONLY','owner','b')).status, 403);
    assert.deepEqual(snapshot(), [2,4,4,0,0,2]);
  });

  test(route + ' browser form keeps only an opaque pending ID until receipt', async () => {
    const values = new Map<string, string>();
    const storage: Storage = {
      get length() { return values.size; },
      clear() { values.clear(); },
      key(index: number) { return [...values.keys()][index] ?? null; },
      getItem: (k: string) => values.get(k) ?? null,
      setItem: (k: string, v: string) => values.set(k, v),
      removeItem: (k: string) => values.delete(k),
    };
    const body = new FormData();
    body.set('farmId', 'TEST_ONLY_FARM');
    body.set(photo ? 'rgbImage' : 'rgbVideo', new File(['TEST_ONLY_CONTENT'], 'TEST_ONLY_NAME'));
    const kind = photo ? 'photo' : 'video';
    const finish = await identifyMedia(body, kind, storage);
    const id = body.get('requestId');
    body.set(photo ? 'rgbImage' : 'rgbVideo', new File(['TEST_ONLY_CONTENT'], 'RENAME', {type:photo ? 'image/png' : 'video/mp4'}));
    await identifyMedia(body, kind, storage);
    assert.equal(body.get('requestId'), id);
    assert.doesNotMatch(JSON.stringify([...values]), /TEST_ONLY/);
    finish();
    assert.equal(values.size, 0);
    await identifyMedia(body, kind, storage);
    assert.notEqual(body.get('requestId'), id);
  });
}
