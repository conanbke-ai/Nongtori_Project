import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { notificationLoadState } from '../app/features/notifications/presentation/notification-load-state';

test('notification load failure never claims a successful empty inbox', () => {
  assert.equal(notificationLoadState({ loading: false, failed: true, loaded: false, rowCount: 0 }), 'ERROR');
  assert.equal(notificationLoadState({ loading: true, failed: false, loaded: false, rowCount: 0 }), 'LOADING');
  assert.equal(notificationLoadState({ loading: false, failed: false, loaded: true, rowCount: 0 }), 'EMPTY');
  assert.equal(notificationLoadState({ loading: false, failed: true, loaded: true, rowCount: 1 }), 'STALE');
  assert.equal(notificationLoadState({ loading: false, failed: false, loaded: true, rowCount: 1 }), 'READY');
  const source = readFileSync('app/features/notifications/presentation/NotificationCenter.tsx', 'utf8');
  assert.ok(source.includes("viewState === 'EMPTY'"), 'empty copy must be gated by successful load state');
});

test('notification center is mounted in the app shell', () => {
  const page = readFileSync('app/page.tsx', 'utf8');
  assert.ok(page.includes("NotificationBridge"));
  assert.ok(page.includes('<FarmerDashboard />'));
  assert.ok(page.includes('<NotificationBridge />'));
});

test('notification bridge deep-links to the scouting case detail', () => {
  const bridge = readFileSync('app/features/notifications/presentation/NotificationBridge.tsx', 'utf8');
  assert.ok(bridge.includes("url.searchParams.set('screen', 'alerts')"));
  assert.ok(bridge.includes("url.searchParams.set('scoutingLocation', locationStateId)"));
  assert.ok(bridge.includes(".farm-select-wrap select"));
});

test('notification recipient state is separate from the underlying case', () => {
  const runtime = readFileSync('db/notification-runtime.ts', 'utf8');
  const api = readFileSync('app/api/notifications/route.ts', 'utf8');
  assert.ok(runtime.includes('app_notifications'));
  assert.ok(runtime.includes('app_notification_recipients'));
  assert.ok(runtime.includes('read_at'));
  assert.ok(runtime.includes('dismissed_at'));
  const repository = readFileSync('app/features/notifications/infrastructure/notification-inbox-repository.ts', 'utf8');
  assert.ok(api.includes('notificationInboxRepository.dismiss'));
  assert.ok(repository.includes('SET read_at = COALESCE(read_at, ?), dismissed_at = ?'));
  assert.ok(!repository.includes('DELETE FROM scouting_cases'));
  assert.ok(!repository.includes('DELETE FROM scouting_location_states'));
  assert.ok(!api.includes('DELETE FROM scouting_cases'));
  assert.ok(!api.includes('DELETE FROM scouting_location_states'));
});

test('suppressed scouting observations do not emit app notifications', () => {
  const service = readFileSync('app/features/pests/application/scouting-service.ts', 'utf8');
  assert.ok(service.includes("if (decision.alertDecision !== 'SUPPRESSED')"));
  assert.ok(service.includes('createScoutingAppNotification'));
});

test('inbox route preserves membership, scope, order, counts and recipient-only updates', async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const sqlite = new DatabaseSync(':memory:');
  type Parameter = string | number | null;
  function prepare(sql: string) {
    let args: Parameter[] = [];
    return {
      bind(...values: Parameter[]) { args = values; return this; },
      async all<T>() { return { results: sqlite.prepare(sql).all(...args) as T[] }; },
      async first<T>() { return (sqlite.prepare(sql).get(...args) as T | undefined) ?? null; },
      async run() { sqlite.prepare(sql).run(...args); return { success: true }; },
    };
  }
  const runtime = globalThis as unknown as { nongtoriTestEnv?: unknown };
  runtime.nongtoriTestEnv = { DB: { prepare, async batch(stmts: ReturnType<typeof prepare>[]) {
    for (const stmt of stmts) await stmt.run();
  } } };
  const api = await import('../app/api/notifications/route');
  const request = (suffix = '', body?: object) => new Request('https://nongtori.test/api/notifications' + suffix, {
    method: body ? 'POST' : 'GET',
    headers: { 'oai-authenticated-user-id': 'reader-a' },
    body: body ? JSON.stringify(body) : undefined,
  });
  try {
    assert.equal((await api.GET(request())).status, 422);
    const stamp = '2026-11-20T00:00:00.000Z';
    const insertFarm = sqlite.prepare("INSERT INTO farms(id,code,name,status,created_at,updated_at) VALUES (?, ?, ?, 'ACTIVE', ?, ?)");
    for (const farm of ['a', 'b']) insertFarm.run(farm, farm, farm, stamp, stamp);
    const insertMember = sqlite.prepare("INSERT INTO farm_members(id,farm_id,login_id,identity_provider,identity_subject,display_name,role,status,created_at,updated_at) VALUES (?, 'a', ?, 'SITES', ?, ?, 'OWNER', 'ACTIVE', ?, ?)");
    for (const id of ['reader-a', 'someone-else']) insertMember.run(id, id, id, id, stamp, stamp);
    function add(id: string, farm: string, member: string, created: string) {
      sqlite.prepare("INSERT INTO app_notifications(id,farm_id,category,notification_type,title,body,created_at) VALUES (?, ?, 'PEST', 'TEST', ?, 'test', ?)").run(id, farm, id, created);
      sqlite.prepare('INSERT INTO app_notification_recipients(id,notification_id,recipient_member_id,created_at) VALUES (?, ?, ?, ?)').run(id, id, member, created);
    }
    add('old', 'a', 'reader-a', '2026-11-20T01:00:00.000Z');
    add('new', 'a', 'reader-a', '2026-11-20T02:00:00.000Z');
    add('other-member', 'a', 'someone-else', '2026-11-20T03:00:00.000Z');
    add('other-farm', 'b', 'reader-a', '2026-11-20T04:00:00.000Z');
    const get = async (suffix = '') => {
      const response = await api.GET(request('?farmId=a' + suffix));
      assert.equal(response.status, 200);
      return await response.json() as { rows: { notification_id: string }[]; unreadCount: number };
    };
    const update = (action: string, notificationId?: string) =>
      api.POST(request('', { farmId: 'a', action, notificationId }));
    const recent = await get('&limit=1');
    assert.deepEqual(recent.rows.map(row => row.notification_id), ['new']);
    assert.equal(recent.unreadCount, 2);
    assert.equal((await api.GET(request('?farmId=b'))).status, 403);
    assert.equal((await update('BAD', 'new')).status, 422);
    assert.equal((await update('READ', 'new')).status, 200);
    assert.equal((await get()).unreadCount, 1);
    assert.equal((await update('DISMISS', 'new')).status, 200);
    assert.deepEqual((await get()).rows.map(row => row.notification_id), ['old']);
    assert.equal((await update('READ_ALL')).status, 200);
    assert.equal((await get()).unreadCount, 0);
    const untouched = sqlite.prepare("SELECT read_at, dismissed_at FROM app_notification_recipients WHERE id LIKE 'other-%'").all();
    assert.equal(untouched.length, 2);
    assert.ok(untouched.every(row => row.read_at === null && row.dismissed_at === null));
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM app_notifications').get()?.count, 4);
  } finally {
    delete runtime.nongtoriTestEnv;
    sqlite.close();
  }
});

test('scouting alert emission preserves message, metadata and active recipient bindings', async () => {
  type Parameter = string | null;
  const writes: { sql: string; args: Parameter[] }[] = [];
  const reads: { sql: string; args: Parameter[] }[] = [];
  function prepare(sql: string) {
    let args: Parameter[] = [];
    return {
      bind(...values: Parameter[]) { args = values; return this; },
      async run() { writes.push({ sql, args }); },
      async all() { reads.push({ sql, args }); return { results: [{ id: 'active-a' }, { id: 'active-b' }] }; },
    };
  }
  const runtime = globalThis as unknown as { nongtoriTestEnv?: unknown };
  runtime.nongtoriTestEnv = { DB: { prepare, async batch(stmts: ReturnType<typeof prepare>[]) {
    for (const stmt of stmts) await stmt.run();
  } } };
  try {
    const { createScoutingAppNotification } = await import('../app/features/notifications/application/notification-service');
    const input = {
      farmId: 'farm-test', locationStateId: 'location-test', caseId: 'case-test', locationKey: 'H01:B02',
      issueCode: 'SPIDER_MITE', decision: 'ESCALATED', reason: 'POST_TREATMENT_REBOUND',
      observationId: 'observation-test', createdAt: '2026-12-09T00:00:00.000Z',
    };
    const result = await createScoutingAppNotification(input);
    assert.equal(result.recipientCount, 2);
    const alert = writes.find(row => row.sql.startsWith('INSERT INTO app_notifications'));
    assert.deepEqual(alert?.args, [
      result.notificationId, 'farm-test', 'CRITICAL', 'H01-B02 조치 후 다시 확인이 필요합니다',
      '응애 의심 · 조치 후 이상 신호가 다시 감지되었습니다.', 'case-test', 'location-test', 'case-test',
      JSON.stringify({ scoutingObservationId: 'observation-test', locationStateId: 'location-test',
        caseId: 'case-test', issueCode: 'SPIDER_MITE', decision: 'ESCALATED', reason: 'POST_TREATMENT_REBOUND' }),
      input.createdAt,
    ]);
    assert.deepEqual(reads.map(row => row.args), [['farm-test']]);
    assert.match(reads[0].sql, /status = 'ACTIVE' ORDER BY created_at/);
    assert.deepEqual(writes.filter(row => row.sql.startsWith('INSERT OR IGNORE')).map(row => row.args.slice(1)), [
      [result.notificationId, 'active-a', input.createdAt],
      [result.notificationId, 'active-b', input.createdAt],
    ]);
  } finally {
    delete runtime.nongtoriTestEnv;
  }
});

test('scouting notification application initializes and formats before calling the writer', async () => {
  const { createScoutingNotificationService } = await import('../app/features/notifications/application/create-scouting-notification');
  const steps: string[] = [];
  const create = createScoutingNotificationService({
    initialize: async () => { steps.push('initialize'); },
    newId: () => { steps.push('newId'); return 'synthetic-id'; },
    write: async (notification) => {
      steps.push('write');
      assert.equal(notification.notificationId, 'synthetic-id');
      assert.equal(notification.farmId, 'farm-test');
      assert.equal(notification.severity, 'WARNING');
      return 0;
    },
  });
  assert.deepEqual(await create({
    farmId: 'farm-test', locationStateId: 'loc', caseId: null, locationKey: 'H01:B02',
    issueCode: null, decision: 'RECHECK_REQUESTED', reason: 'STALE_PREVIOUS_CHECK',
    observationId: 'observation-test', createdAt: '2026-12-09T00:00:00.000Z',
  }), { notificationId: 'synthetic-id', recipientCount: 0 });
  assert.deepEqual(steps, ['initialize', 'newId', 'write']);
});

test('scouting initialization failure never generates an id or writes an alert', async () => {
  const { createScoutingNotificationService } = await import('../app/features/notifications/application/create-scouting-notification');
  const failure = new Error('synthetic initialization failure');
  const create = createScoutingNotificationService({
    initialize: async () => { throw failure; },
    newId: () => { assert.fail('unexpected id generation'); },
    write: async () => { assert.fail('unexpected write'); },
  });
  await assert.rejects(create({
    farmId: 'farm-test', locationStateId: 'loc', caseId: null, locationKey: 'H01:B02',
    issueCode: null, decision: 'RECHECK_REQUESTED', reason: 'STALE_PREVIOUS_CHECK',
    observationId: 'observation-test', createdAt: '2026-12-09T00:00:00.000Z',
  }), (err) => err === failure);
});
