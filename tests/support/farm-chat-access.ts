import assert from 'node:assert/strict';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { GET } from '../../app/api/farm-chat-messages/route';
import { ensureSchema } from '../../db';
import { testIdentityProvider, type TestIdentitySubject } from './test-identity-provider';

export async function checkFarmChatAccess() {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'nongtoriTestEnv');
  const db = new DatabaseSync(':memory:');
  const paused = Promise.withResolvers<void>();
  const resume = Promise.withResolvers<void>();
  let reads = 0, failRead = false;

  function prepare(sql: string) {
    let args: SQLInputValue[] = [];
    const chat = /\bFROM\s+farm_chat_messages\b/i.test(sql);
    if (chat) reads++;
    return {
      bind(...values: SQLInputValue[]) { args = values; return this; },
      async run() { return { success: true, meta: db.prepare(sql).run(...args) }; },
      async first() {
        const row = db.prepare(sql).get(...args);
        if (row?.id === 'worker-a') {
          paused.resolve();
          await resume.promise;
        }
        return row ?? null;
      },
      async all() {
        if (chat && failRead) throw new Error('synthetic chat read failure');
        return { results: db.prepare(sql).all(...args) };
      },
    };
  }
  const binding = { prepare, async batch(statements: ReturnType<typeof prepare>[]) {
    for (const statement of statements) await statement.run();
  } };
  const request = (user: TestIdentitySubject | null, farm: string) =>
    GET(testIdentityProvider.requestAs(user, '/api/farm-chat-messages?farmId=' + farm));
  async function messages(response: Response) {
    assert.equal(response.status, 200);
    const body = await response.json() as { limit: number; rows: Record<string, unknown>[] };
    assert.equal(body.limit, 50);
    return body.rows;
  }

  try {
    const env: { DB?: typeof binding } = {};
    Object.defineProperty(globalThis, 'nongtoriTestEnv', { configurable: true, value: env });
    const missing = await request(null, 'farm-a');
    assert.equal(missing.status, 400);
    assert.deepEqual(await missing.json(), { error: 'Cloudflare D1 binding `DB` is unavailable.' });
    env.DB = binding;
    db.exec('PRAGMA foreign_keys=ON');
    await ensureSchema();
    for (const farm of ['farm-a', 'farm-b']) {
      db.prepare("INSERT INTO farms(id,code,name,created_at,updated_at) VALUES(?,?,?,'t','t')").run(farm, farm, farm);
    }
    for (const user of ['worker-a', 'owner-a', 'owner-b'] as const) {
      const { farmId, role } = testIdentityProvider.identity(user);
      db.prepare(`INSERT INTO farm_members(id,farm_id,login_id,identity_provider,identity_subject,role,created_at,updated_at)
        VALUES(?,?,?,'SITES',?,?,'t','t')`).run(user, farmId, user, user, role);
    }
    const insert = db.prepare(`INSERT INTO farm_chat_messages(id,farm_id,author_member_id,author_name_snapshot,
      author_role_snapshot,author_account_snapshot,content,status,created_at,updated_at)
      VALUES(?,?,?,'private@example.invalid',?,'private-login',?,?,?,?)`);
    const stamp = '2026-09-01T00:00:00Z';
    // 51 tied messages in A. The oldest ID must be dropped before ascending display.
    for (let n = 100; n <= 150; n++) {
      const own = n % 2 === 0;
      insert.run(String(n), 'farm-a', own ? 'worker-a' : 'owner-a', own ? 'WORKER' : 'OWNER',
        String(n), 'ACTIVE', stamp, stamp);
    }
    insert.run('997', 'farm-a', 'owner-a', 'OWNER', 'older', 'ACTIVE', '2026-08-01T00:00:00Z', stamp);
    insert.run('999', 'farm-a', 'owner-a', 'OWNER', 'deleted', 'DELETED', stamp, stamp);
    insert.run('998', 'farm-b', null, 'WORKER', 'other', 'ACTIVE', stamp, stamp);

    for (const user of [null, 'owner-b'] as const) {
      const denied = await request(user, 'farm-a');
      assert.equal(denied.status, 403);
      assert.deepEqual(await denied.json(), { error: '이 농장의 대화를 볼 권한이 없습니다.' });
    }
    assert.equal(reads, 0);
    failRead = true;
    const failed = await request('owner-a', 'farm-a');
    assert.equal(failed.status, 400);
    assert.deepEqual(await failed.json(), { error: 'synthetic chat read failure' });
    failRead = false;

    const first = request('worker-a', 'farm-a');
    try {
      await Promise.race([paused.promise, first.then(() => assert.fail('membership barrier missed'))]);
      const other = await messages(await request('owner-b', 'farm-b'));
      assert.deepEqual(other.map(r => [r.id, r.is_mine, r.can_delete]), [['998', false, true]]);
    } finally {
      resume.resolve();
      await first;
    }
    const rows = await messages(await first);
    assert.equal(reads, 3);
    assert.deepEqual(rows.map(r => r.id), Array.from({ length: 50 }, (_, i) => String(i + 101)));
    for (const row of rows) {
      const own = Number(row.id) % 2 === 0;
      assert.match(String(row.author_account_snapshot), own ? /^W-[A-Z0-9]{4}$/ : /^O-[A-Z0-9]{4}$/);
      assert.deepEqual(row, {
        id: row.id, author_name_snapshot: row.author_account_snapshot,
        author_role_snapshot: own ? 'WORKER' : 'OWNER', author_account_snapshot: row.author_account_snapshot,
        language: 'ko', content: row.id, status: 'ACTIVE', created_at: stamp, updated_at: stamp,
        is_mine: own, can_delete: own,
      });
    }
  } finally {
    try {
      if (previous) Object.defineProperty(globalThis, 'nongtoriTestEnv', previous);
      else assert.ok(Reflect.deleteProperty(globalThis, 'nongtoriTestEnv'));
    } finally { db.close(); }
  }
}
