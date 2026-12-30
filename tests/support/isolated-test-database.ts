import { after, afterEach, beforeEach } from 'node:test';
import { DatabaseSync } from 'node:sqlite';

// One connection per serial test file keeps the cached schema bootstrap valid.
export function isolatedTestDatabase() {
  const sqlite = new DatabaseSync(':memory:');
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'nongtoriTestEnv');
  function restoreEnv() {
    if (previous) Object.defineProperty(globalThis, 'nongtoriTestEnv', previous);
    else Reflect.deleteProperty(globalThis, 'nongtoriTestEnv');
  }
  after(() => {
    try { restoreEnv(); } finally { sqlite.close(); }
  });

  function prepare(sql: string) {
    const statement = () => sqlite.prepare(sql);
    let args: (string | number | null)[] = [];
    return {
      bind(...values: (string | number | null)[]) { args = values; return this; },
      async all<T>() { return { results: statement().all(...args) as T[], success: true, meta: {} }; },
      async first<T>() { return (statement().get(...args) as T | undefined) ?? null; },
      async run() {
        const result = statement().run(...args);
        return { success: true, meta: { changes: Number(result.changes) } };
      },
    };
  }

  // A batch can run during bootstrap or inside the test's rollback boundary.
  async function batch(statements: ReturnType<typeof prepare>[]) {
    sqlite.exec('SAVEPOINT d1_batch');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      sqlite.exec('RELEASE d1_batch');
      return results;
    } catch (error) {
      sqlite.exec('ROLLBACK TO d1_batch; RELEASE d1_batch');
      throw error;
    }
  }

  const db = { prepare, batch } as unknown as D1Database;
  function installEnv() {
    (globalThis as unknown as { nongtoriTestEnv: unknown }).nongtoriTestEnv = {
      DB: db,
      FILES: { async put() {}, async delete() {} },
    };
  }
  installEnv();
  beforeEach(() => {
    installEnv();
    sqlite.exec('BEGIN');
  });
  afterEach(() => {
    try { sqlite.exec('ROLLBACK'); } finally { restoreEnv(); }
  });
  return { sqlite, db };
}
