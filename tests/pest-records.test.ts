import { checkReclamation } from './support/media-reclamation';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { PestRepository } from '../app/features/pests/infrastructure/pest-repository';
import { loadPestDashboard } from '../app/features/pests/application/pest-service';
import { pestTargets } from '../app/features/pests/domain/catalog';

// In-memory, isolated fixture only: execute production SQL, no external farm data.
const sqlite = new DatabaseSync(':memory:');
sqlite.exec('PRAGMA foreign_keys = ON');
for (const file of readdirSync('drizzle').filter((name) => name.endsWith('.sql') && name < '0014').sort()) sqlite.exec(readFileSync(`drizzle/${file}`, 'utf8'));
function prepare(sql: string) {
  const statement = () => sqlite.prepare(sql);
  let args: (string | number | null)[] = [];
  return {
    bind(...values: (string | number | null)[]) { args = values; return this; },
    async all() { return { results: statement().all(...args), success: true, meta: {} }; },
    async first() { return statement().get(...args) ?? null; },
    async run() { const result = statement().run(...args); return { success: true, meta: { changes: Number(result.changes) } }; },
  };
}
const db = { prepare, async batch(statements: ReturnType<typeof prepare>[]) {
  sqlite.exec('BEGIN');
  try { const results = []; for (const statement of statements) results.push(await statement.run()); sqlite.exec('COMMIT'); return results; }
  catch (error) { sqlite.exec('ROLLBACK'); throw error; }
} } as unknown as D1Database;
const objects = new Map<string, unknown>();
(globalThis as unknown as { nongtoriTestEnv: unknown }).nongtoriTestEnv = {
  DB: db, FILES: { async put(key: string, body: unknown) { objects.set(key, body); return { key, version: 'original:' + key }; }, async delete(key: string) { objects.delete(key); } },
};
const { ensureSchema } = await import('../db');
await ensureSchema();
// Retained migration 0014 depends on joined_at from the legacy runtime bootstrap.
for (const file of readdirSync('drizzle').filter((name) => name.endsWith('.sql') && name >= '0014').sort()) sqlite.exec(readFileSync(`drizzle/${file}`, 'utf8'));
const notes = await import('../app/api/record-notes/route');
const oldNotes = await import('../app/api/mite-record-notes/route');
const capture = await import('../app/api/pest-capture/route');
const reviews = await import('../app/api/alert-reviews/route');
const dashboard = await import('../app/api/farmer-dashboard/route');
const history = await import('../app/api/operation-history/route');
const stamp = '2026-09-08T08:00:00.000Z';
function insert(table: string, values: Record<string, string | number | null>) {
  const rows = sqlite.prepare(`PRAGMA table_info(${table})`).all() as { name: string; notnull: number; dflt_value: unknown; type: string }[];
  for (const column of rows) if (!(column.name in values) && column.notnull && column.dflt_value === null) values[column.name] = column.type.toUpperCase().includes('INT') ? 0 : 'TEST_ONLY';
  const keys = Object.keys(values);
  sqlite.prepare(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`).run(...Object.values(values));
}
for (const farmId of ['test-a', 'test-b']) insert('farms', { id: farmId, code: farmId, name: farmId, status: 'ACTIVE', created_at: stamp, updated_at: stamp });
for (const [id, role, farm] of [['owner', 'OWNER', 'test-a'], ['worker', 'WORKER', 'test-a'], ['outsider', 'OWNER', 'test-b']]) insert('farm_members', { id, farm_id: farm, login_id: id, role, identity_provider: 'SITES', identity_subject: id, status: 'ACTIVE', display_name: id, created_at: stamp, updated_at: stamp, joined_at: stamp });
function session(id: string, farm = 'test-a') { insert('capture_sessions', { id, farm_id: farm, capture_mode: 'VIDEO', source_type: 'VIDEO_IMPORT', processing_status: 'UPLOADED_AWAITING_MODEL', started_at: stamp, created_at: stamp }); }
session('pending'); session('pending-other'); session('foreign', 'test-b'); session('analyzed');
insert('video_assets', { id: 'video', capture_session_id: 'analyzed', modality: 'RGB_VIDEO', processing_status: 'COMPLETED', created_at: stamp });
let frameIndex = 0;
function prediction(id: string, label: string, task: string, track = id, confidence = 0.8) {
  if (!sqlite.prepare('SELECT id FROM inference_runs WHERE id = ?').get(task)) insert('inference_runs', { id: task, capture_session_id: 'analyzed', task, model_version: 'TEST_ONLY', status: 'COMPLETED', started_at: stamp, created_at: stamp });
  insert('frames', { id: `${id}-frame`, video_asset_id: 'video', capture_session_id: 'analyzed', frame_index: ++frameIndex, timestamp_ms: frameIndex * 1000, processing_status: 'COMPLETED', created_at: stamp });
  insert('frame_predictions', { id, inference_run_id: task, frame_id: `${id}-frame`, track_id: track, class_label: label, confidence, decision_status: 'REVIEW_REQUIRED', created_at: stamp });
}
prediction('mite', '응애의심', 'MITE_DETECTION', 'leaf');
prediction('mite-duplicate', 'MITE_SUSPECTED', 'MITE_DETECTION', 'leaf', 0.7);
prediction('mildew', 'POWDERY_MILDEW', 'DISEASE_DETECTION');
prediction('aphid', 'APHID', 'PEST_DETECTION');
prediction('other', 'PEST_UNLISTED', 'PEST_DETECTION');
prediction('fruit', 'RIPE_FRUIT', 'QUALITY');
function request(path: string, actor = 'owner', method = 'GET', body?: object) {
  return new Request(`https://nongtori.test/api/${path}`, { method, headers: { 'oai-authenticated-user-id': actor, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
}
const repo = new PestRepository(db);

test('paired photo failure waits for the delayed sibling upload before cleanup and allows a clean retry', async () => {
  const env = (globalThis as unknown as { nongtoriTestEnv: { FILES: unknown } }).nongtoriTestEnv;
  const originalFiles = env.FILES;
  const isolatedObjects = new Map<string, unknown>();
  let release!: () => void;
  let bothStarted!: () => void;
  const delayed = new Promise<void>(resolve => { release = resolve; });
  const started = new Promise<void>(resolve => { bothStarted = resolve; });
  let puts = 0;
  let fail = true;
  env.FILES = {
    async put(key: string, body: unknown) {
      if (++puts === 2) bothStarted();
      if (fail && key.includes('LEAF_THERMAL')) throw new Error('TEST_ONLY thermal storage failure');
      if (fail) await delayed;
      isolatedObjects.set(key, body);
      return { key, version: 'original:' + key };
    },
    async delete(key: string) { isolatedObjects.delete(key); },
  };
  const sessionsBefore = Number(sqlite.prepare('SELECT COUNT(*) AS n FROM capture_sessions').get()?.n);
  const assetsBefore = Number(sqlite.prepare('SELECT COUNT(*) AS n FROM capture_assets').get()?.n);
  const submit = () => {
    const body = new FormData();
    body.set('farmId', 'test-a'); body.set('pestCode', 'APHID');
    body.set('rgbImage', new File(['RGB_TEST_ONLY'], 'rgb.png', { type: 'image/png' }));
    body.set('thermalImage', new File(['THERMAL_TEST_ONLY'], 'thermal.png', { type: 'image/png' }));
    return capture.POST(new Request('https://nongtori.test/api/pest-capture', {
      method: 'POST', headers: { 'oai-authenticated-user-id': 'worker' }, body,
    }));
  };
  try {
    const pending = submit();
    await started;
    // Let the rejected sibling enter the catch path before completing RGB.
    await new Promise(resolve => setImmediate(resolve));
    release();
    assert.equal((await pending).status, 400);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(isolatedObjects.size, 1);
    await checkReclamation(sqlite, isolatedObjects, [...isolatedObjects.keys()]);
    assert.equal(isolatedObjects.size, 0, 'late upload must not survive failure cleanup');
    assert.equal(Number(sqlite.prepare('SELECT COUNT(*) AS n FROM capture_sessions').get()?.n), sessionsBefore);
    assert.equal(Number(sqlite.prepare('SELECT COUNT(*) AS n FROM capture_assets').get()?.n), assetsBefore);
    fail = false;
    const retry = await submit();
    assert.equal(retry.status, 201);
    assert.equal(isolatedObjects.size, 2);
    assert.equal(Number(sqlite.prepare('SELECT COUNT(*) AS n FROM capture_sessions').get()?.n), sessionsBefore + 1);
    assert.equal(Number(sqlite.prepare('SELECT COUNT(*) AS n FROM capture_assets').get()?.n), assetsBefore + 2);
  } finally { release(); env.FILES = originalFiles; }
});

test('capture removes stored photos when the session and assets roll back together', async () => {
  const sessionCount = () => sqlite.prepare('SELECT COUNT(*) AS n FROM capture_sessions').get()?.n;
  const assetCount = () => sqlite.prepare('SELECT COUNT(*) AS n FROM capture_assets').get()?.n;
  const baseline = { sessions: sessionCount(), assets: assetCount(), keys: [...objects.keys()] };
  const body = new FormData();
  body.set('farmId', 'test-a');
  body.set('requestId', 'synthetic-rollback-request');
  body.set('pestCode', 'APHID');
  body.set('rgbImage', new File(['RGB_ROLLBACK_TEST_ONLY'], 'rgb.png', { type: 'image/png' }));
  body.set('thermalImage', new File(['THERMAL_TEST_ONLY'], 'thermal.png', { type: 'image/png' }));

  sqlite.exec(`CREATE TEMP TRIGGER capture_asset_failure BEFORE INSERT ON capture_assets
    BEGIN SELECT RAISE(ABORT, 'TEST_ONLY capture asset write failure'); END`);
  try {
    const response = await capture.POST(new Request('https://nongtori.test/api/pest-capture', {
      method: 'POST', headers: { 'oai-authenticated-user-id': 'worker' }, body,
    }));
    assert.equal(response.status, 400);
    const failure = await response.json() as { code: string; error: string };
    assert.equal(failure.code, 'MEDIA_FENCED');
    assert.doesNotMatch(failure.error, /TEST_ONLY/);
    const retired = [...objects.keys()].filter(key => !baseline.keys.includes(key));
    assert.equal(retired.length, 2);
    await checkReclamation(sqlite, objects, retired);
    assert.equal(sessionCount(), baseline.sessions);
    assert.equal(assetCount(), baseline.assets);
    assert.deepEqual([...objects.keys()], baseline.keys);
  } finally {
    sqlite.exec('DROP TRIGGER capture_asset_failure');
  }
});

test('multiple pests have independent counts, filtering, deduplication and pagination', async () => {
  const all = await loadPestDashboard(repo, 'test-a', '', 'OPEN', 1);
  assert.equal(all.totalOpen, 4); assert.equal(all.rows.length, 4);
  assert.equal(all.breakdown.find((x) => x.code === 'MITE')?.openCount, 1);
  const filtered = await loadPestDashboard(repo, 'test-a', 'POWDERY_MILDEW', 'OPEN', 999);
  assert.equal(filtered.pagination.page, 1); assert.deepEqual(filtered.rows.map((x) => x.id), ['mildew']);
  assert.equal((await loadPestDashboard(repo, 'test-b', '', 'OPEN', 1)).totalOpen, 0);
  await assert.rejects(loadPestDashboard(repo, 'test-a', "'; DROP TABLE farms;", 'OPEN', 1));
  assert.equal((await loadPestDashboard(repo, 'test-a', 'GRAY_MOLD', 'OPEN', 1)).pagination.total, 0);
  const response = await dashboard.GET(request('farmer-dashboard?farmId=test-a&pestCode=APHID'));
  assert.equal(response.status, 200); const json = await response.json() as { summary: { alertCount: number }; alerts: { pest_code: string }[]; alertPagination: { total: number } };
  assert.equal(json.summary.alertCount, 4); assert.equal(json.alerts[0].pest_code, 'APHID');
  assert.equal(json.alertPagination.total, 1);
});

test('generic review resolves the correct pest; legacy mite verdicts cannot resolve another disease', async () => {
  const base = { farmId: 'test-a', predictionId: 'mildew', verdict: 'TARGET_CONFIRMED' };
  assert.equal((await reviews.POST(request('alert-reviews', 'worker', 'POST', base))).status, 201);
  const done = await loadPestDashboard(repo, 'test-a', 'POWDERY_MILDEW', 'DONE', 1);
  assert.equal(done.rows.length, 1); assert.equal(done.rows[0].review_verdict, 'TARGET_CONFIRMED');
  assert.equal((await reviews.POST(request('alert-reviews', 'worker', 'POST', { ...base, verdict: 'MITE_CONFIRMED' }))).status, 400);
  assert.equal((await reviews.POST(request('alert-reviews', 'outsider', 'POST', base))).status, 403);
  assert.equal((await reviews.GET(request('alert-reviews?farmId=test-a&predictionId=mildew', 'worker'))).status, 200);
});

test('owner and worker exchange durable replies on pending records; membership, author and target boundaries hold', async (context) => {
  // Synthetic UUIDs/time make the API's documented created_at,id tie-break
  // return the reply first. Parentage is a relation, not an array position.
  const fixtureIds = ['f0000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002'] as const;
  const randomUUID = crypto.randomUUID.bind(crypto); let generated = 0;
  const uuidMock = context.mock.method(crypto, 'randomUUID', () => fixtureIds[generated++] ?? randomUUID());
  const body = { farmId: 'test-a', sessionId: 'pending', content: '사진 확인 부탁드립니다.', languageHint: 'ko' };
  const created = await notes.POST(request('record-notes', 'owner', 'POST', body)); assert.equal(created.status, 201);
  const { id } = await created.json() as { id: string };
  const reply = await notes.POST(request('record-notes', 'worker', 'POST', { ...body, content: '현장에서 다시 확인하겠습니다.', parentNoteId: id })); assert.equal(reply.status, 201);
  const { id: replyId } = await reply.json() as { id: string };
  uuidMock.mock.restore();
  assert.equal(generated, 2); assert.equal(id, fixtureIds[0]); assert.equal(replyId, fixtureIds[1]);
  // Modify only this test's memory fixture, never application clocks or stored user data.
  sqlite.prepare('UPDATE mite_record_notes SET created_at=? WHERE id IN (?,?)').run(stamp, id, replyId);
  const { rows } = await (await notes.GET(request('record-notes?farmId=test-a&sessionId=pending', 'worker'))).json() as { rows: { id: string; created_at: string; parent_note_id: string | null; author_role_snapshot: string }[] };
  assert.equal(rows.length, 2);
  assert.ok(rows.every(row => row.created_at === stamp));
  assert.deepEqual(rows.map(row => row.id), [replyId, id], 'equal-time rows retain the existing UUID tie-break');
  const parentRow = rows.find(row => row.id === id), replyRow = rows.find(row => row.id === replyId);
  assert.ok(parentRow); assert.ok(replyRow);
  assert.equal(parentRow.parent_note_id, null); assert.equal(replyRow.parent_note_id, id);
  assert.equal(parentRow.author_role_snapshot, 'OWNER'); assert.equal(replyRow.author_role_snapshot, 'WORKER');
  assert.equal((await notes.PATCH(request('record-notes', 'worker', 'PATCH', { ...body, noteId: id, content: 'overwrite' }))).status, 403);
  assert.equal((await notes.PATCH(request('record-notes', 'owner', 'PATCH', { ...body, noteId: id, content: '사진 확인해 주세요.' }))).status, 200);
  assert.equal((await notes.POST(request('record-notes', 'worker', 'POST', { ...body, sessionId: 'pending-other', parentNoteId: id }))).status, 422);
  assert.equal((await notes.GET(request('record-notes?farmId=test-a&sessionId=foreign', 'worker'))).status, 403);
  assert.equal((await notes.POST(request('record-notes', 'outsider', 'POST', body))).status, 403);
  assert.equal((await oldNotes.GET(request('mite-record-notes?farmId=test-a&sessionId=pending', 'worker'))).status, 200);
  const list = await (await history.GET(request('operation-history?farmId=test-a'))).json() as { rows: { id: string; note_count: number }[] };
  assert.equal(list.rows.find((row: { id: string }) => row.id === 'pending')?.note_count, 2);
});

test('comments accept fruit and non-mite predictions, and forbid cross-frame replies', async () => {
  const body = { farmId: 'test-a', predictionId: 'fruit', content: '품질 확인했습니다.', languageHint: 'ko' };
  const created = await notes.POST(request('record-notes', 'worker', 'POST', body)); assert.equal(created.status, 201);
  const { id } = await created.json() as { id: string };
  assert.equal((await notes.POST(request('record-notes', 'owner', 'POST', { ...body, predictionId: 'mildew', content: '다시 확인합니다.' }))).status, 201);
  assert.equal((await notes.POST(request('record-notes', 'owner', 'POST', { ...body, predictionId: 'mildew', parentNoteId: id }))).status, 422);
  const frames = await notes.GET(request('record-notes?farmId=test-a&sessionId=analyzed&mode=frames'));
  assert.equal(frames.status, 200); assert.equal((await frames.json() as { frames: unknown[] }).frames.length, 6);
});

test('every catalog target can be captured without fabricating inference output; unauthorized uploads fail', async () => {
  for (const target of pestTargets) {
    const body = new FormData(); body.set('farmId', 'test-a'); body.set('pestCode', target.code);
    body.set('rgbImage', new File(['TEST_ONLY'], 'fixture.png', { type: 'image/png' }));
    const response = await capture.POST(new Request('https://nongtori.test/api/pest-capture', { method: 'POST', headers: { 'oai-authenticated-user-id': 'worker' }, body }));
    assert.equal(response.status, 201, await response.clone().text());
    const { sessionId } = await response.json() as { sessionId: string };
    const stored = sqlite.prepare('SELECT pest_code, processing_status FROM capture_sessions WHERE id = ?').get(sessionId);
    assert.equal(stored?.pest_code, target.code); assert.equal(stored?.processing_status, 'UPLOADED_AWAITING_MODEL');
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM inference_runs WHERE capture_session_id = ?').get(sessionId)?.count, 0);
  }
  const body = new FormData(); body.set('farmId', 'test-a'); body.set('pestCode', 'APHID'); body.set('rgbImage', new File(['TEST_ONLY'], 'fixture.png', { type: 'image/png' }));
  assert.equal((await capture.POST(new Request('https://nongtori.test/api/pest-capture', { method: 'POST', headers: { 'oai-authenticated-user-id': 'outsider' }, body }))).status, 403);
});

test('operation history retains farm scope, Korean date boundaries and pagination', async () => {
  sqlite.exec('BEGIN');
  try {
    for (let n = 0; n < 12; n += 1) {
      const id = `history-fixture-${n}`;
      const time = n === 0 ? '2026-10-01T14:59:59Z'
        : n === 1 ? '2026-10-01T15:00:00Z'
        : `2026-10-02T00:${String(n).padStart(2, '0')}:00Z`;
      session(id);
      sqlite.prepare('UPDATE capture_sessions SET started_at = ? WHERE id = ?').run(time, id);
    }
    for (const [id, farmId, sourceType, status] of [
      ['history-foreign', 'test-b', 'VIDEO_IMPORT', 'UPLOADED_AWAITING_MODEL'],
      ['history-robot', 'test-a', 'ROBOT', 'UPLOADED_AWAITING_MODEL'],
      ['history-manual', 'test-a', 'PERSONAL_CAPTURE', 'UPLOADED_AWAITING_MODEL'],
      ['history-complete', 'test-a', 'VIDEO_IMPORT', 'COMPLETED'],
    ]) {
      session(id, farmId);
      sqlite.prepare('UPDATE capture_sessions SET started_at = ?, source_type = ?, processing_status = ? WHERE id = ?')
        .run('2026-10-02T06:00:00Z', sourceType, status, id);
    }
    const filter = 'from=2026-10-02&to=2026-10-02&sourceType=VIDEO_IMPORT&status=UPLOADED_AWAITING_MODEL';
    const get = async (query: string, actor = 'owner') => {
      const res = await history.GET(request(`operation-history?${query}`, actor));
      return { status: res.status, body: await res.json() };
    };
    const pageOne = await get(`farmId=test-a&${filter}&limit=1&page=-2`);
    assert.equal(pageOne.status, 200);
    assert.equal(pageOne.body.page, 1);
    assert.equal(pageOne.body.limit, 10);
    assert.equal(pageOne.body.total, 11);
    assert.equal(pageOne.body.pageCount, 2);
    assert.deepEqual(pageOne.body.rows.map((row: { id: string }) => row.id),
      Array.from({ length: 10 }, (_, n) => `history-fixture-${11 - n}`));
    const pageTwo = await get(`farmId=test-a&${filter}&limit=10&page=2`);
    assert.deepEqual(pageTwo.body.rows.map((row: { id: string }) => row.id), ['history-fixture-1']);
    assert.equal(pageTwo.body.total, 11);
    assert.equal((await get(filter)).body.total, 11);
    assert.equal((await get(`farmId=test-b&${filter}`)).status, 403);
    assert.equal((await get(`farmId=test-a&${filter}`, 'outsider')).status, 403);
    assert.equal((await get('farmId=test-a&itemId=not-on-this-farm')).status, 400);
    assert.equal((await get('farmId=test-a&from=2026-10-03&to=2026-10-02')).status, 400);
    assert.equal((await get('farmId=test-a&from=invalid')).status, 400);
    assert.equal((await get('farmId=test-a&sourceType=ROBOT')).status, 400);
  } finally {
    sqlite.exec('ROLLBACK');
  }
});
