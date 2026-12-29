import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RevenueForecast, type RevenueForecastRecord, type ForecastJobRecord } from '../app/components/RevenueForecast';
import { GET } from '../app/api/farmer-dashboard/route';
import { ensureSchema } from '../db';

const sqlite = new DatabaseSync(':memory:');
const previous = Object.getOwnPropertyDescriptor(globalThis, 'nongtoriTestEnv');
after(() => {
  try {
    if (previous) Object.defineProperty(globalThis, 'nongtoriTestEnv', previous);
    else assert.ok(Reflect.deleteProperty(globalThis, 'nongtoriTestEnv'));
  } finally { sqlite.close(); }
});

const reads: number[] = [];
let batches = 0;
let afterList: (() => void) | undefined;
let afterProfile: (() => void) | undefined;
let afterFirstRead: (() => void) | undefined;

function prepare(sql: string) {
  let args: SQLInputValue[] = [];
  return {
    bind(...values: SQLInputValue[]) { args = values; return this; },
    async first() {
      const row = sqlite.prepare(sql).get(...args);
      if (sql.includes('SELECT phone_verified_at')) afterProfile?.();
      return row ?? null;
    },
    async all() {
      const results = sqlite.prepare(sql).all(...args);
      if (sql.includes('FROM farms f JOIN farm_members')) afterList?.();
      if (/FROM (revenue_forecasts|forecast_jobs)/.test(sql)) {
        reads.push(results.filter(row => row.id != null).length);
        if (reads.length === 1) afterFirstRead?.();
      }
      return { success: true, results };
    },
    async run() { return { success: true, meta: sqlite.prepare(sql).run(...args) }; },
  };
}

before(async () => {
  const DB = {
    prepare,
    async batch(statements: ReturnType<typeof prepare>[]) {
      batches++;
      sqlite.exec('SAVEPOINT binding_batch');
      try {
        const results = [];
        for (const statement of statements) results.push(await statement.all());
        sqlite.exec('RELEASE binding_batch');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK TO binding_batch; RELEASE binding_batch');
        throw error;
      }
    },
  };
  Object.defineProperty(globalThis, 'nongtoriTestEnv', { configurable: true, value: { DB } });
  sqlite.exec('PRAGMA foreign_keys=ON');
  const files = readdirSync('drizzle').filter(f => f.endsWith('.sql')).sort();
  const apply = (f: string) => sqlite.exec(readFileSync('drizzle/' + f, 'utf8'));
  files.filter(f => f < '0014').forEach(apply);
  await ensureSchema();
  files.filter(f => f >= '0014').forEach(apply);
  for (const id of ['a', 'b']) {
    sqlite.prepare("INSERT INTO farms(id,code,name,created_at,updated_at) VALUES(?,?,?,'t','t')").run(id, id, id);
    sqlite.prepare(`INSERT INTO farm_items(id,farm_id,crop_code,display_name,created_at,updated_at)
      VALUES(?,?,'STRAWBERRY','test','t','t')`).run(id, id);
    sqlite.prepare(`INSERT INTO harvest_runs(id,farm_id,item_id,status,started_at,created_at,updated_at)
      VALUES(?,?,?,'COMPLETED','t','t','t')`).run(id, id, id);
    sqlite.prepare(`INSERT INTO revenue_forecasts(id,harvest_run_id,grade_breakdown_json,estimated_gross_won,
      estimated_net_won,price_basis_date,price_model_name,price_model_version,status,generated_at)
      VALUES(?,?,'{}',100,90,'t','test','1','READY','t')`).run(id, id);
    sqlite.prepare(`INSERT INTO forecast_jobs(id,harvest_run_id,job_type,status,created_at,updated_at)
      VALUES(?,?,'test','PENDING','t','t')`).run(id, id);
  }
  sqlite.exec(`INSERT INTO farm_members(id,farm_id,login_id,identity_provider,identity_subject,email,role,created_at,updated_at)
    VALUES('backup','a','backup','SITES','backup',NULL,'OWNER','t','t'),
      ('m','a','user','SITES','a:user','test@example.invalid','OWNER','t','t')`);
});

beforeEach(() => {
  reads.length = batches = 0;
  afterList = afterProfile = afterFirstRead = undefined;
  sqlite.exec('BEGIN');
});
afterEach(() => { sqlite.exec('ROLLBACK'); });

function request(user = 'user', email = '', farm = 'a') {
  return GET(new Request('https://synthetic.invalid/api/farmer-dashboard?farmId=' + farm, {
    headers: { 'oai-authenticated-user-id': user, 'oai-authenticated-user-email': email },
  }));
}
async function authorized(response: Response) {
  assert.equal(response.status, 200);
  const body = await response.json() as {
    account: { permissions: { viewRevenue: boolean } };
    revenueForecasts: RevenueForecastRecord[];
    forecastJobs: ForecastJobRecord[];
  };
  assert.equal(body.account.permissions.viewRevenue, true);
  return body;
}
async function noRevenue(response: Response) {
  assert.equal(response.status, 200);
  const body = await response.json() as { account: { role: string; permissions: { viewRevenue: boolean } }; setupRequired: boolean };
  assert.equal(body.account.permissions.viewRevenue, false);
  assert.equal('revenueForecasts' in body, false);
  assert.equal('forecastJobs' in body, false);
  return body;
}
const revoke = () => sqlite.exec("UPDATE farm_members SET status='INACTIVE' WHERE id='m'");

for (const change of ["status='INACTIVE'", "role='WORKER'", "farm_id='b'", "identity_subject='other'", "identity_provider='OTHER'"]) {
  test('dashboard blocks both reads after ' + change, async () => {
    afterProfile = () => sqlite.exec(`UPDATE farm_members SET ${change} WHERE id='m'`);
    const response = await request();
    assert.deepEqual(reads, [0, 0]);
    await noRevenue(response);
  });
}

test('dashboard rechecks email and never matches an empty subject', async () => {
  afterProfile = () => sqlite.exec("UPDATE farm_members SET email=NULL, identity_subject='' WHERE id='m'");
  await noRevenue(await request('', 'TEST@example.invalid'));
  assert.deepEqual(reads, [0, 0]);
});

test('even a synthetic change inside the batch cannot leak half a response', async () => {
  // Stronger than an external writer: inject a change on the same SQLite connection.
  afterFirstRead = revoke;
  const response = await request();
  assert.deepEqual(reads, [1, 0]);
  await noRevenue(response);
});

test('authorized scoped owner and email admin get only their farm, including empty lists', async () => {
  const body = await authorized(await request());
  assert.deepEqual(body.revenueForecasts.map(r => r.id), ['a']);
  assert.deepEqual(body.forecastJobs.map(r => r.id), ['a']);
  assert.equal(batches, 1);
  sqlite.exec("UPDATE farm_members SET role='ADMIN' WHERE id='m'; DELETE FROM harvest_runs WHERE farm_id='a'");
  const empty = await authorized(await request('', 'TEST@example.invalid'));
  assert.deepEqual(empty.revenueForecasts, []);
  assert.deepEqual(empty.forecastJobs, []);
});

test('zero gross forecast, no forecast and withdrawn access remain distinct', async () => {
  sqlite.exec(`UPDATE harvest_runs SET completed_at='2026-09-09T09:00:00Z' WHERE id='a';
    UPDATE revenue_forecasts SET grade_breakdown_json='[]', price_basis_date='2026-09-10',
      estimated_gross_won=0, estimated_net_won=0, status='COMPLETED' WHERE id='a';
    DELETE FROM forecast_jobs WHERE id='a'`);
  const render = (data: Awaited<ReturnType<typeof authorized>>) => renderToStaticMarkup(
    createElement(RevenueForecast, { itemName: 'test', forecasts: data.revenueForecasts, jobs: data.forecastJobs }),
  );
  const zero = await authorized(await request());
  assert.equal(zero.revenueForecasts[0].estimated_gross_won, 0);
  assert.match(render(zero), /예상 매출<\/span><strong>0원<\/strong>/);
  sqlite.exec("DELETE FROM revenue_forecasts WHERE id='a'");
  const empty = await authorized(await request());
  assert.deepEqual(empty.revenueForecasts, []);
  assert.deepEqual(empty.forecastJobs, []);
  assert.match(render(empty), /automatic-forecast-empty/);
  afterProfile = revoke;
  const denied = await noRevenue(await request());
  assert.equal(denied.setupRequired, false);
});

test('new higher-priority scoped worker overrides a raw owner during the request', async () => {
  sqlite.exec("UPDATE farm_members SET identity_subject='user' WHERE id='m'");
  afterProfile = () => sqlite.exec(`INSERT INTO farm_members(id,farm_id,login_id,identity_provider,identity_subject,role,created_at,updated_at)
    VALUES('new','a','new','SITES','a:user','WORKER','t','t')`);
  await noRevenue(await request());
  assert.deepEqual(reads, [0, 0]);
});

test('an archived farm is no longer eligible even if its member is active', async () => {
  afterProfile = () => sqlite.exec("UPDATE farms SET status='ARCHIVED' WHERE id='a'");
  await noRevenue(await request());
  assert.deepEqual(reads, [0, 0]);
});

test('initial worker, blank identity, stranger and wrong farm never start revenue SQL', async () => {
  sqlite.exec("UPDATE farm_members SET role='WORKER', email='' WHERE id='m'");
  afterProfile = () => sqlite.exec("UPDATE farm_members SET role='OWNER' WHERE id='m'");
  const worker = await noRevenue(await request());
  assert.equal(worker.account.role, 'WORKER');
  for (const response of [await request(' '), await request('stranger'), await request('user', '', 'b')]) {
    assert.equal((await noRevenue(response)).setupRequired, true);
  }
  assert.deepEqual(reads, []);
});

test('revocation before member lookup still returns 403 without revenue SQL', async () => {
  afterList = revoke;
  assert.equal((await request()).status, 403);
  assert.deepEqual(reads, []);
});

test('batch failure propagates and the next request is independent', async () => {
  afterFirstRead = () => { throw new Error('synthetic failure'); };
  await assert.rejects(request(), /synthetic failure/);
  afterFirstRead = undefined;
  assert.equal((await authorized(await request())).forecastJobs.length, 1);
});
