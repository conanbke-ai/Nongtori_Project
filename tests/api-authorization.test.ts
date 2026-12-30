import { checkReclamation } from './support/media-reclamation';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import {
  FIXED_TEST_IDENTITIES,
  testIdentityProvider,
  type TestIdentitySubject,
} from './support/test-identity-provider';

type AuthBoundary =
  | 'FARM_MEMBER'
  | 'FARM_PERMISSION'
  | 'MEMBER_SELF'
  | 'SERVICE_TOKEN';

const mutationContracts: Record<string, AuthBoundary> = {
  'account-profile#PATCH': 'MEMBER_SELF',
  'alert-reviews#POST': 'FARM_PERMISSION',
  'community-chat-messages#DELETE': 'FARM_MEMBER',
  'community-chat-messages#POST': 'FARM_MEMBER',
  'farm-chat-messages#DELETE': 'FARM_MEMBER',
  'farm-chat-messages#POST': 'FARM_MEMBER',
  'farm-members#DELETE': 'FARM_PERMISSION',
  'farm-members#PATCH': 'FARM_PERMISSION',
  'farm-members#POST': 'FARM_PERMISSION',
  'forecast-worker#POST': 'SERVICE_TOKEN',
  'forecast-worker#PUT': 'SERVICE_TOKEN',
  'fruit-assessments#POST': 'FARM_PERMISSION',
  'fruit-weights#POST': 'FARM_PERMISSION',
  'harvest-completion#POST': 'SERVICE_TOKEN',
  'harvest-runs#PATCH': 'FARM_PERMISSION',
  'harvest-runs#POST': 'FARM_PERMISSION',
  'mite-capture#POST': 'FARM_PERMISSION',
  'notification-worker#POST': 'SERVICE_TOKEN',
  'notifications#POST': 'FARM_MEMBER',
  'observations#POST': 'FARM_PERMISSION',
  'pest-capture#POST': 'FARM_PERMISSION',
  'phone-notifications#POST': 'MEMBER_SELF',
  'record-notes#DELETE': 'FARM_MEMBER',
  'record-notes#PATCH': 'FARM_MEMBER',
  'record-notes#POST': 'FARM_MEMBER',
  'scouting-actions#POST': 'FARM_PERMISSION',
  'scouting-field-check-corrections#POST': 'FARM_PERMISSION',
  'scouting-field-checks#POST': 'FARM_PERMISSION',
  'scouting-mutation-status#POST': 'FARM_PERMISSION',
  'scouting-observations#POST': 'FARM_PERMISSION',
  'scouting-resolve#POST': 'FARM_PERMISSION',
  'vendor/farm-import#POST': 'SERVICE_TOKEN',
  'video-sessions#POST': 'FARM_PERMISSION',
  'video-upload#POST': 'FARM_PERMISSION',
};

function mutationHandlers() {
  const apiRoot = path.resolve('app/api');
  const routeFiles: string[] = [];
  function collect(directory: string) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const target = path.join(directory, entry.name);
      if (entry.isDirectory()) collect(target);
      else if (entry.name === 'route.ts') routeFiles.push(target);
    }
  }
  collect(apiRoot);
  return routeFiles.flatMap((file) => {
    const route = path.relative(apiRoot, path.dirname(file)).replaceAll(path.sep, '/');
    return [...readFileSync(file, 'utf8').matchAll(/export async function (POST|PUT|PATCH|DELETE)\s*\(/g)]
      .map((match) => `${route}#${match[1]}`);
  }).sort();
}

const sqlite = new DatabaseSync(':memory:');
const previousEnv = Object.getOwnPropertyDescriptor(globalThis, 'nongtoriTestEnv');
after(() => {
  try {
    if (previousEnv) Object.defineProperty(globalThis, 'nongtoriTestEnv', previousEnv);
    else assert.ok(Reflect.deleteProperty(globalThis, 'nongtoriTestEnv'));
  } finally {
    sqlite.close();
  }
});
sqlite.exec('PRAGMA foreign_keys = ON');
for (const file of readdirSync('drizzle').filter((name) => name.endsWith('.sql') && name < '0014').sort()) {
  sqlite.exec(readFileSync(`drizzle/${file}`, 'utf8'));
}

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

const db = {
  prepare,
  async batch(statements: ReturnType<typeof prepare>[]) {
    sqlite.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      sqlite.exec('COMMIT');
      return results;
    } catch (error) {
      sqlite.exec('ROLLBACK');
      throw error;
    }
  },
} as unknown as D1Database;

const storedObjects = new Map<string, unknown>();
const testEnv = {
  DB: db,
  FILES: {
    async put(key: string, value: unknown) { storedObjects.set(key, value); return { key, version: 'original:' + key }; },
    async delete(key: string) { storedObjects.delete(key); },
  },
  FORECAST_WORKER_TOKEN: 'forecast-secret',
  NOTIFICATION_WORKER_TOKEN: 'notification-secret',
  ROBOT_INGEST_TOKEN: 'robot-secret',
  SMS_ALERT_TOKEN: 'sms-secret',
  SMS_ALERT_URL: 'https://sms.invalid.test',
  VENDOR_IMPORT_TOKEN: 'vendor-secret',
};
Object.defineProperty(globalThis, 'nongtoriTestEnv', previousEnv?.configurable === false
  ? { value: testEnv }
  : { value: testEnv, configurable: true, enumerable: true, writable: true });

const { ensureSchema } = await import('../db');
await ensureSchema();
for (const file of readdirSync('drizzle').filter((name) => name.endsWith('.sql') && name >= '0014').sort()) {
  sqlite.exec(readFileSync(`drizzle/${file}`, 'utf8'));
}

const accountProfile = await import('../app/api/account-profile/route');
const communityChat = await import('../app/api/community-chat-messages/route');
const farmAccess = await import('../app/api/_lib/farm-access');
const farmAuth = await import('../app/lib/farm-auth');
const farmChat = await import('../app/api/farm-chat-messages/route');
const farmerDashboard = await import('../app/api/farmer-dashboard/route');
const farmMembers = await import('../app/api/farm-members/route');
const forecastWorker = await import('../app/api/forecast-worker/route');
const fruitAssessments = await import('../app/api/fruit-assessments/route');
const harvestCompletion = await import('../app/api/harvest-completion/route');
const harvestRuns = await import('../app/api/harvest-runs/route');
const miteCapture = await import('../app/api/mite-capture/route');
const notificationWorker = await import('../app/api/notification-worker/route');
const notifications = await import('../app/api/notifications/route');
const observationsRoute = await import('../app/api/observations/route');
const phoneNotifications = await import('../app/api/phone-notifications/route');
const recordNotes = await import('../app/api/record-notes/route');
const scoutingActions = await import('../app/api/scouting-actions/route');
const scoutingFieldCheckCorrections = await import('../app/api/scouting-field-check-corrections/route');
const scoutingFieldChecks = await import('../app/api/scouting-field-checks/route');
const scoutingObservations = await import('../app/api/scouting-observations/route');
const scoutingResolve = await import('../app/api/scouting-resolve/route');
const vendorImport = await import('../app/api/vendor/farm-import/route');
const videoSessions = await import('../app/api/video-sessions/route');
const videoUpload = await import('../app/api/video-upload/route');

const stamp = '2026-10-28T00:00:00.000Z';

function insert(table: string, values: Record<string, string | number | null>) {
  const columns = sqlite.prepare(`PRAGMA table_info(${table})`).all() as {
    name: string;
    notnull: number;
    dflt_value: unknown;
    type: string;
  }[];
  for (const column of columns) {
    if (!(column.name in values) && column.notnull && column.dflt_value === null) {
      values[column.name] = column.type.toUpperCase().includes('INT') ? 0 : 'TEST_ONLY';
    }
  }
  const keys = Object.keys(values);
  sqlite.prepare(
    `INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`,
  ).run(...Object.values(values));
}

for (const farmId of ['farm-a', 'farm-b']) {
  insert('farms', {
    id: farmId,
    code: farmId.toUpperCase(),
    name: farmId,
    status: 'ACTIVE',
    created_at: stamp,
    updated_at: stamp,
  });
}
for (const identity of Object.values(FIXED_TEST_IDENTITIES)) {
  insert('farm_members', {
    id: identity.subject,
    farm_id: identity.farmId,
    login_id: identity.subject,
    identity_provider: 'SITES',
    identity_subject: identity.subject,
    display_name: identity.displayName,
    role: identity.role,
    status: 'ACTIVE',
    approved_at: stamp,
    created_at: stamp,
    updated_at: stamp,
    joined_at: stamp,
  });
}
insert('houses', {
  id: 'house-a', farm_id: 'farm-a', code: 'H1', name: 'H1', status: 'ACTIVE',
  created_at: stamp, updated_at: stamp,
});
insert('beds', {
  id: 'bed-a', house_id: 'house-a', code: 'B1', name: 'B1', status: 'ACTIVE',
  created_at: stamp, updated_at: stamp,
});
insert('zones', {
  id: 'zone-a', bed_id: 'bed-a', code: 'Z1', name: 'Z1', status: 'ACTIVE',
  created_at: stamp, updated_at: stamp,
});
insert('farm_items', {
  id: 'item-a', farm_id: 'farm-a', crop_code: 'STRAWBERRY', cultivar_code: 'SEOLHYANG',
  display_name: 'fixture item',
  status: 'ACTIVE', created_at: stamp, updated_at: stamp,
});
insert('forecast_model_registry', {
  id: 'forecast-model-a', model_name: 'fixture-model', model_version: 'v1',
  algorithm: 'FIXTURE_ONLY', status: 'ACTIVE', deployed_at: stamp, created_at: stamp,
});

function authenticatedRequest(
  actor: TestIdentitySubject | null,
  input: string,
  init: RequestInit = {},
) {
  return testIdentityProvider.authenticate(actor, new Request(input, init));
}

function jsonRequest(
  pathname: string,
  method: string,
  actor: TestIdentitySubject | null,
  body: object,
) {
  return testIdentityProvider.requestAs(actor, `/api/${pathname}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function bearerRequest(pathname: string, method: string, token = 'wrong-secret', body: object = {}) {
  return new Request(`https://nongtori.test/api/${pathname}`, {
    method,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function loopbackRequest(
  pathname: string,
  method = 'GET',
  headers: Record<string, string> = {},
) {
  return new Request(`http://localhost/api/${pathname}`, { method, headers });
}

function uploadRequest(actor: TestIdentitySubject | null) {
  const body = new FormData();
  body.set('farmId', 'farm-a');
  body.set('zoneId', 'zone-a');
  body.set('rgbVideo', new File(['TEST_ONLY'], 'fixture.mp4', { type: 'video/mp4' }));
  return testIdentityProvider.requestAs(actor, '/api/video-upload', { method: 'POST', body });
}

function count(table: string) {
  return Number((sqlite.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get() as { count: number }).count);
}

test('every mutating API handler is assigned to an explicit authorization boundary', () => {
  assert.deepEqual(Object.keys(mutationContracts).sort(), mutationHandlers());
});

test('member administration rejects unauthenticated, worker, and cross-farm owners without writes', async () => {
  const body = {
    farmId: 'farm-a',
    email: 'new-worker@example.test',
    displayName: 'new worker',
    role: 'WORKER',
  };
  const memberCount = count('farm_members');
  const eventCount = count('farm_member_events');
  for (const actor of [null, 'worker-a', 'owner-b'] as const) {
    const response = await farmMembers.POST(jsonRequest('farm-members', 'POST', actor, body));
    assert.equal(response.status, 403);
  }
  assert.equal(count('farm_members'), memberCount);
  assert.equal(count('farm_member_events'), eventCount);
});

test('authorized member administration updates and deletes one scoped fixture member', async () => {
  const eventsBefore = count('farm_member_events');
  const invited = await farmMembers.POST(jsonRequest('farm-members', 'POST', 'admin-a', {
    farmId: 'farm-a',
    email: 'managed-member@example.test',
    displayName: 'managed member',
    role: 'WORKER',
  }));
  assert.equal(invited.status, 201);
  const memberId = (await invited.json() as { id: string }).id;

  const updated = await farmMembers.PATCH(jsonRequest('farm-members', 'PATCH', 'admin-a', {
    farmId: 'farm-a',
    memberId,
    displayName: 'managed owner',
    role: 'OWNER',
  }));
  assert.equal(updated.status, 200);
  const updatedMember = sqlite.prepare(
    'SELECT display_name, role, status FROM farm_members WHERE id = ?',
  ).get(memberId) as { display_name: string; role: string; status: string };
  assert.equal(updatedMember.display_name, 'managed owner');
  assert.equal(updatedMember.role, 'OWNER');
  assert.equal(updatedMember.status, 'ACTIVE');
  const updatedEvent = sqlite.prepare(`SELECT event_type, actor_member_id, target_member_id
    FROM farm_member_events WHERE event_type = 'MEMBER_UPDATED' AND target_member_id = ?`)
    .get(memberId) as { event_type: string; actor_member_id: string; target_member_id: string };
  assert.equal(updatedEvent.event_type, 'MEMBER_UPDATED');
  assert.equal(updatedEvent.actor_member_id, 'admin-a');
  assert.equal(updatedEvent.target_member_id, memberId);

  insert('notification_outbox', {
    id: 'managed-member-pending-notification',
    farm_id: 'farm-a',
    recipient_member_id: memberId,
    recipient_phone: '01000000000',
    notification_type: 'TEST_ONLY',
    status: 'PENDING',
    created_at: stamp,
  });
  const deleted = await farmMembers.DELETE(authenticatedRequest(
    'admin-a',
    `https://nongtori.test/api/farm-members?farmId=farm-a&memberId=${memberId}`,
    { method: 'DELETE' },
  ));
  assert.equal(deleted.status, 200);
  assert.equal(sqlite.prepare('SELECT id FROM farm_members WHERE id = ?').get(memberId), undefined);
  const canceledNotification = sqlite.prepare(`SELECT status, last_error, recipient_member_id
    FROM notification_outbox WHERE id = 'managed-member-pending-notification'`).get() as {
      status: string;
      last_error: string;
      recipient_member_id: string | null;
    };
  assert.equal(canceledNotification.status, 'CANCELED');
  assert.equal(canceledNotification.last_error, '사용자 계정 삭제로 발송 취소');
  assert.equal(canceledNotification.recipient_member_id, null);
  const deletedEvent = sqlite.prepare(`SELECT event_type, actor_member_id, target_name_snapshot
    FROM farm_member_events WHERE event_type = 'MEMBER_DELETED'
    AND target_name_snapshot = 'managed owner'`).get() as {
      event_type: string;
      actor_member_id: string;
      target_name_snapshot: string;
    };
  assert.equal(deletedEvent.event_type, 'MEMBER_DELETED');
  assert.equal(deletedEvent.actor_member_id, 'admin-a');
  assert.equal(deletedEvent.target_name_snapshot, 'managed owner');
  assert.equal(count('farm_member_events'), eventsBefore + 3);
});

test('profile updates cannot cross farm or run without a member identity', async () => {
  const before = sqlite.prepare("SELECT display_name FROM farm_members WHERE id = 'owner-a'").get() as {
    display_name: string;
  };
  const body = { farmId: 'farm-a', displayName: 'unauthorized change', preferredLanguage: 'ko' };
  for (const actor of [null, 'owner-b'] as const) {
    const response = await accountProfile.PATCH(jsonRequest('account-profile', 'PATCH', actor, body));
    assert.equal(response.status, 404);
  }
  const after = sqlite.prepare("SELECT display_name FROM farm_members WHERE id = 'owner-a'").get() as {
    display_name: string;
  };
  assert.equal(after.display_name, before.display_name);
});

test('video upload denies unauthenticated and cross-farm actors before R2 or session writes', async () => {
  const sessionCount = count('capture_sessions');
  for (const actor of [null, 'owner-b'] as const) {
    const response = await videoUpload.POST(uploadRequest(actor));
    assert.equal(response.status, 403);
  }
  assert.equal(storedObjects.size, 0);
  assert.equal(count('capture_sessions'), sessionCount);
});

test('service workers reject wrong tokens before database mutation or external delivery', async () => {
  const farmCount = count('farms');
  const outboxCount = count('notification_outbox');
  let externalCalls = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    externalCalls += 1;
    throw new Error('external delivery must not run in authorization tests');
  }) as typeof fetch;
  try {
    assert.equal((await forecastWorker.POST(bearerRequest('forecast-worker', 'POST'))).status, 401);
    assert.equal((await forecastWorker.PUT(bearerRequest('forecast-worker', 'PUT'))).status, 401);
    assert.equal((await harvestCompletion.POST(bearerRequest('harvest-completion', 'POST'))).status, 401);
    assert.equal((await notificationWorker.POST(bearerRequest('notification-worker', 'POST'))).status, 401);
    assert.equal((await vendorImport.POST(bearerRequest('vendor/farm-import', 'POST'))).status, 401);
    assert.equal((await forecastWorker.POST(loopbackRequest('forecast-worker', 'POST', {
      authorization: 'Bearer wrong-secret',
    }))).status, 401);
    assert.equal((await harvestCompletion.POST(loopbackRequest('harvest-completion', 'POST', {
      authorization: 'Bearer wrong-secret',
    }))).status, 401);
    assert.equal((await notificationWorker.POST(loopbackRequest('notification-worker', 'POST', {
      authorization: 'Bearer wrong-secret',
    }))).status, 401);
    assert.equal((await vendorImport.POST(loopbackRequest('vendor/farm-import', 'POST', {
      authorization: 'Bearer wrong-secret',
    }))).status, 401);
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.equal(externalCalls, 0);
  assert.equal(count('farms'), farmCount);
  assert.equal(count('notification_outbox'), outboxCount);
});

test('missing service-token bindings fail closed before writes or external delivery', async () => {
  const bindings = testEnv as unknown as Record<string, unknown>;
  const tokenNames = [
    'FORECAST_WORKER_TOKEN',
    'NOTIFICATION_WORKER_TOKEN',
    'ROBOT_INGEST_TOKEN',
    'VENDOR_IMPORT_TOKEN',
  ];
  const saved = Object.fromEntries(tokenNames.map((name) => [name, bindings[name]]));
  const farmCount = count('farms');
  const harvestCount = count('harvest_runs');
  const outboxCount = count('notification_outbox');
  let externalCalls = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    externalCalls += 1;
    throw new Error('external delivery must not run in authorization tests');
  }) as typeof fetch;
  try {
    for (const name of tokenNames) bindings[name] = undefined;
    assert.equal(
      (await forecastWorker.POST(bearerRequest('forecast-worker', 'POST', 'forecast-secret'))).status,
      401,
    );
    assert.equal(
      (await forecastWorker.PUT(bearerRequest('forecast-worker', 'PUT', 'forecast-secret'))).status,
      401,
    );
    assert.equal(
      (await harvestCompletion.POST(bearerRequest('harvest-completion', 'POST', 'robot-secret'))).status,
      503,
    );
    assert.equal(
      (await notificationWorker.POST(bearerRequest('notification-worker', 'POST', 'notification-secret'))).status,
      401,
    );
    assert.equal(
      (await vendorImport.POST(bearerRequest('vendor/farm-import', 'POST', 'vendor-secret'))).status,
      503,
    );
    assert.equal(
      (await forecastWorker.POST(loopbackRequest('forecast-worker', 'POST', {
        authorization: 'Bearer forecast-secret',
      }))).status,
      401,
    );
    assert.equal(
      (await harvestCompletion.POST(loopbackRequest('harvest-completion', 'POST', {
        authorization: 'Bearer robot-secret',
      }))).status,
      503,
    );
    assert.equal(
      (await notificationWorker.POST(loopbackRequest('notification-worker', 'POST', {
        authorization: 'Bearer notification-secret',
      }))).status,
      401,
    );
    assert.equal(
      (await vendorImport.POST(loopbackRequest('vendor/farm-import', 'POST', {
        authorization: 'Bearer vendor-secret',
      }))).status,
      503,
    );
  } finally {
    for (const name of tokenNames) bindings[name] = saved[name];
    globalThis.fetch = originalFetch;
  }
  assert.equal(externalCalls, 0);
  assert.equal(count('farms'), farmCount);
  assert.equal(count('harvest_runs'), harvestCount);
  assert.equal(count('notification_outbox'), outboxCount);
});

test('farm structure lists distinct active farms by scoped subject or normalized email in name order', async () => {
  const { GET } = await import('../app/api/farm-structure/route');
  const url = 'https://nongtori.test/api/farm-structure';
  sqlite.exec('SAVEPOINT farm_access');
  try {
    sqlite.exec("UPDATE farms SET name='zulu' WHERE id='farm-a'");
    insert('farm_members', {
      id: 'shared', login_id: 'shared', farm_id: 'farm-b', identity_provider: 'SITES',
      identity_subject: 'farm-b:worker-a', status: 'ACTIVE', role: 'WORKER',
    });
    sqlite.exec("UPDATE farm_members SET email='Shared@Example.test' WHERE id='owner-b'");
    const request = new Request(url, { headers: {
      'oai-authenticated-user-id': 'worker-a', 'oai-authenticated-user-email': 'SHARED@example.test',
    } });
    const response = await GET(request);
    assert.equal(response.status, 200);
    const body = await response.json() as { farms: { id: string }[]; setupRequired: boolean };
    assert.deepEqual(body.farms.map(farm => farm.id), ['farm-b', 'farm-a']);
    assert.equal(body.setupRequired, false);
    assert.deepEqual((await farmAccess.listAccessibleFarms(request)).map(farm => farm.id), ['farm-b', 'farm-a']);
    const subject = authenticatedRequest('worker-a', url);
    assert.deepEqual((await farmAccess.listAccessibleFarms(subject)).map(farm => farm.id), ['farm-b', 'farm-a']);
    sqlite.exec("UPDATE farm_members SET status='INACTIVE' WHERE id='shared'");
    assert.deepEqual((await farmAccess.listAccessibleFarms(subject)).map(farm => farm.id), ['farm-a']);
    const email = new Request(url, { headers: { 'oai-authenticated-user-email': 'SHARED@example.test' } });
    assert.deepEqual((await farmAccess.listAccessibleFarms(email)).map(farm => farm.id), ['farm-b']);
    sqlite.exec("UPDATE farms SET status='ARCHIVED' WHERE id='farm-b'");
    assert.deepEqual(await (await GET(email)).json(), { farms: [], setupRequired: true });
  } finally {
    sqlite.exec('ROLLBACK TO farm_access; RELEASE farm_access');
  }
});

test('loopback URLs require real identity and preserve farm scope', async () => {
  const remoteAnonymous = await farmAccess.listAccessibleFarms(
    new Request('https://nongtori.test/api/farmer-dashboard'),
  );
  assert.deepEqual(remoteAnonymous, []);
  for (const origin of ['http://localhost', 'http://127.0.0.1']) {
    const anonymous = new Request(`${origin}/api/farmer-dashboard`);
    assert.deepEqual(await farmAccess.listAccessibleFarms(anonymous), []);
    assert.equal(await farmAuth.getFarmMember(anonymous, 'farm-a'), null);
  }

  const localOwner = authenticatedRequest(
    'owner-a',
    'http://localhost/api/farmer-dashboard',
  );
  assert.deepEqual((await farmAccess.listAccessibleFarms(localOwner)).map((farm) => farm.id), ['farm-a']);
  assert.equal((await farmAuth.getFarmMember(localOwner, 'farm-a'))?.id, 'owner-a');
  assert.equal(await farmAuth.getFarmMember(localOwner, 'farm-b'), null);

  const dashboardResponse = await farmerDashboard.GET(loopbackRequest('farmer-dashboard'));
  assert.equal(dashboardResponse.status, 200);
  const dashboard = await dashboardResponse.json() as {
    farms: unknown[];
    account: { authenticated: boolean };
    selectedFarm: unknown;
  };
  assert.deepEqual(dashboard.farms, []);
  assert.equal(dashboard.account.authenticated, false);
  assert.equal(dashboard.selectedFarm, null);
});

test('request host and proxy headers never grant farm or worker authorization', async () => {
  const requests = [
    new Request('https://nongtori.test/api/farmer-dashboard', {
      headers: { host: 'localhost' },
    }),
    new Request('https://nongtori.test/api/farmer-dashboard', {
      headers: { 'x-forwarded-host': 'localhost', 'x-forwarded-proto': 'http' },
    }),
    new Request('https://nongtori.test/api/farmer-dashboard', {
      headers: { forwarded: 'for=127.0.0.1;host=localhost;proto=http' },
    }),
    new Request('http://localhost/api/farmer-dashboard', {
      headers: { 'x-forwarded-host': 'nongtori.test', 'x-forwarded-proto': 'https' },
    }),
  ];
  for (const request of requests) {
    assert.deepEqual(await farmAccess.listAccessibleFarms(request), []);
    assert.equal(await farmAuth.getFarmMember(request, 'farm-a'), null);
  }
  assert.equal((await forecastWorker.POST(loopbackRequest('forecast-worker', 'POST'))).status, 401);
  assert.equal((await harvestCompletion.POST(loopbackRequest('harvest-completion', 'POST'))).status, 401);
  assert.equal((await notificationWorker.POST(loopbackRequest('notification-worker', 'POST'))).status, 401);
  assert.equal((await vendorImport.POST(loopbackRequest('vendor/farm-import', 'POST'))).status, 401);
  assert.equal((await forecastWorker.POST(loopbackRequest('forecast-worker', 'POST', {
    authorization: 'Bearer forecast-secret',
  }))).status, 204);
  assert.equal((await notificationWorker.POST(loopbackRequest('notification-worker', 'POST', {
    authorization: 'Bearer notification-secret',
  }))).status, 200);
  assert.equal((await harvestCompletion.POST(loopbackRequest('harvest-completion', 'POST', {
    authorization: 'Bearer robot-secret',
  }))).status, 400);
  assert.equal((await vendorImport.POST(loopbackRequest('vendor/farm-import', 'POST', {
    authorization: 'Bearer vendor-secret',
  }))).status, 400);
});

test('authorization sources do not derive trust from loopback hostnames', () => {
  for (const file of [
    'app/lib/farm-auth.ts',
    'app/api/_lib/farm-access.ts',
    'app/features/farms/application/farm-access-service.ts',
    'app/features/farms/infrastructure/farm-access-repository.ts',
    'app/api/_lib/service-token-auth.ts',
    'app/api/farmer-dashboard/route.ts',
    'app/api/forecast-worker/route.ts',
    'app/api/harvest-completion/route.ts',
    'app/api/notification-worker/route.ts',
    'app/api/vendor/farm-import/route.ts',
  ]) {
    const source = readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /localhost|127\.0\.0\.1|isLocalRequest/);
  }
});

test('authorized user boundaries perform only their scoped fixture writes', async () => {
  const profile = await accountProfile.PATCH(jsonRequest('account-profile', 'PATCH', 'owner-a', {
    farmId: 'farm-a', displayName: 'owner fixture', preferredLanguage: 'vi',
  }));
  assert.equal(profile.status, 200);
  const updatedProfile = sqlite.prepare(
    "SELECT display_name, preferred_language FROM farm_members WHERE id = 'owner-a'",
  ).get() as { display_name: string; preferred_language: string };
  assert.equal(updatedProfile.display_name, 'owner fixture');
  assert.equal(updatedProfile.preferred_language, 'vi');

  const membersBefore = count('farm_members');
  const eventsBefore = count('farm_member_events');
  const invite = await farmMembers.POST(jsonRequest('farm-members', 'POST', 'owner-a', {
    farmId: 'farm-a', email: 'allowed-worker@example.test', displayName: 'allowed worker', role: 'WORKER',
  }));
  assert.equal(invite.status, 201);
  assert.equal(count('farm_members'), membersBefore + 1);
  assert.equal(count('farm_member_events'), eventsBefore + 1);

  const chat = await farmChat.POST(jsonRequest('farm-chat-messages', 'POST', 'worker-a', {
    farmId: 'farm-a', content: 'fixture authorization message', languageHint: 'ko',
  }));
  assert.equal(chat.status, 201);
  const chatId = (await chat.json() as { row: { id: string } }).row.id;
  assert.equal(
    (sqlite.prepare('SELECT status FROM farm_chat_messages WHERE id = ?').get(chatId) as { status: string }).status,
    'ACTIVE',
  );
  const deleted = await farmChat.DELETE(authenticatedRequest(
    'worker-a',
    `https://nongtori.test/api/farm-chat-messages?farmId=farm-a&messageId=${chatId}`,
    { method: 'DELETE' },
  ));
  assert.equal(deleted.status, 200);
  assert.equal(
    (sqlite.prepare('SELECT status FROM farm_chat_messages WHERE id = ?').get(chatId) as { status: string }).status,
    'DELETED',
  );

  const sessionsBefore = count('capture_sessions');
  const objectsBefore = storedObjects.size;
  const uploaded = await videoUpload.POST(uploadRequest('worker-a'));
  assert.equal(uploaded.status, 201);
  assert.equal(count('capture_sessions'), sessionsBefore + 1);
  assert.equal(storedObjects.size, objectsBefore + 1);
});

test('authorized community and notification routes persist only member-scoped fixture state', async () => {
  let externalCalls = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    externalCalls += 1;
    throw new Error('external delivery must not run in authorization tests');
  }) as typeof fetch;
  try {
    const posted = await communityChat.POST(jsonRequest(
      'community-chat-messages',
      'POST',
      'worker-a',
      { farmId: 'farm-a', content: 'fixture community message', languageHint: 'ko' },
    ));
    assert.equal(posted.status, 201);
    const communityMessageId = (await posted.json() as { row: { id: string } }).row.id;
    assert.equal(
      (sqlite.prepare('SELECT status FROM community_chat_messages WHERE id = ?')
        .get(communityMessageId) as { status: string }).status,
      'ACTIVE',
    );
    const removed = await communityChat.DELETE(authenticatedRequest(
      'worker-a',
      `https://nongtori.test/api/community-chat-messages?farmId=farm-a&messageId=${communityMessageId}`,
      { method: 'DELETE' },
    ));
    assert.equal(removed.status, 200);
    assert.equal(
      (sqlite.prepare('SELECT status FROM community_chat_messages WHERE id = ?')
        .get(communityMessageId) as { status: string }).status,
      'DELETED',
    );

    insert('app_notifications', {
      id: 'member-notification-a',
      farm_id: 'farm-a',
      category: 'SYSTEM',
      notification_type: 'TEST_ONLY',
      severity: 'INFO',
      title: 'fixture notification',
      body: 'fixture notification body',
      created_at: stamp,
    });
    insert('app_notification_recipients', {
      id: 'member-notification-recipient-a',
      notification_id: 'member-notification-a',
      recipient_member_id: 'worker-a',
      created_at: stamp,
    });
    const read = await notifications.POST(jsonRequest('notifications', 'POST', 'worker-a', {
      farmId: 'farm-a', action: 'READ', notificationId: 'member-notification-a',
    }));
    assert.ok(read, 'authorized notification request must return a response');
    assert.equal(read.status, 200);
    assert.ok((sqlite.prepare(`SELECT read_at FROM app_notification_recipients
      WHERE id = 'member-notification-recipient-a'`).get() as { read_at: string | null }).read_at);

    sqlite.prepare("UPDATE farm_members SET notifications_enabled = 1 WHERE id = 'worker-a'").run();
    const toggled = await phoneNotifications.POST(jsonRequest('phone-notifications', 'POST', 'worker-a', {
      farmId: 'farm-a', action: 'toggle', enabled: false,
    }));
    assert.equal(toggled.status, 200);
    assert.equal(
      (sqlite.prepare("SELECT notifications_enabled FROM farm_members WHERE id = 'worker-a'")
        .get() as { notifications_enabled: number }).notifications_enabled,
      0,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.equal(externalCalls, 0);
});

test('authorized media routes use only in-memory object storage and persist fixture records', async () => {
  let externalCalls = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    externalCalls += 1;
    throw new Error('external delivery must not run in authorization tests');
  }) as typeof fetch;
  try {
    const assessmentForm = new FormData();
    assessmentForm.set('farmId', 'farm-a');
    assessmentForm.set('cultivar', 'SEOLHYANG');
    assessmentForm.set('image', new File(['TEST_ONLY'], 'fruit.png', { type: 'image/png' }));
    const assessment = await fruitAssessments.POST(authenticatedRequest(
      'worker-a',
      'https://nongtori.test/api/fruit-assessments',
      { method: 'POST', body: assessmentForm },
    ));
    assert.equal(assessment.status, 201);
    const assessmentId = (await assessment.json() as { assessmentId: string }).assessmentId;
    const assessmentRow = sqlite.prepare(`SELECT object_key, processing_status
      FROM fruit_assessments WHERE id = ?`).get(assessmentId) as {
        object_key: string;
        processing_status: string;
      };
    assert.equal(assessmentRow.processing_status, 'UPLOADED_AWAITING_MODEL');
    assert.equal(storedObjects.has(assessmentRow.object_key), true);

    const observationForm = new FormData();
    for (const [key, value] of [
      ['farmId', 'farm-a'], ['cultivar', 'SEOLHYANG'], ['houseId', 'house-a'],
      ['bedId', 'bed-a'], ['zoneId', 'zone-a'], ['captureMethod', 'PAIRED_STILL'],
      ['pairingId', 'fixture-observation-pair'],
    ]) observationForm.set(key, value);
    observationForm.set('rgb', new File(['RGB_TEST_ONLY'], 'rgb.png', { type: 'image/png' }));
    observationForm.set('thermal', new File(['THERMAL_TEST_ONLY'], 'thermal.tiff', { type: 'image/tiff' }));
    const observation = await observationsRoute.POST(authenticatedRequest(
      'worker-a',
      'https://nongtori.test/api/observations',
      { method: 'POST', body: observationForm },
    ));
    assert.equal(observation.status, 201);
    const observationBody = await observation.json() as { observationId: string; assetCount: number };
    assert.equal(observationBody.assetCount, 2);
    assert.equal(
      (sqlite.prepare('SELECT processing_status FROM observations WHERE id = ?')
        .get(observationBody.observationId) as { processing_status: string }).processing_status,
      'UPLOADED',
    );
    const observationAssets = sqlite.prepare(
      'SELECT object_key FROM assets WHERE observation_id = ?',
    ).all(observationBody.observationId) as { object_key: string }[];
    assert.equal(observationAssets.length, 2);
    assert.equal(observationAssets.every((asset) => storedObjects.has(asset.object_key)), true);

    const miteForm = new FormData();
    miteForm.set('farmId', 'farm-a');
    miteForm.set('itemId', 'item-a');
    miteForm.set('rgbImage', new File(['MITE_TEST_ONLY'], 'mite.png', { type: 'image/png' }));
    const captured = await miteCapture.POST(authenticatedRequest(
      'worker-a',
      'https://nongtori.test/api/mite-capture',
      { method: 'POST', body: miteForm },
    ));
    assert.equal(captured.status, 201);
    const captureSessionId = (await captured.json() as { sessionId: string }).sessionId;
    const capturedSession = sqlite.prepare(`SELECT pest_code, processing_status
      FROM capture_sessions WHERE id = ?`).get(captureSessionId) as {
        pest_code: string;
        processing_status: string;
      };
    assert.equal(capturedSession.pest_code, 'MITE');
    assert.equal(capturedSession.processing_status, 'UPLOADED_AWAITING_MODEL');
    assert.equal(
      (sqlite.prepare('SELECT COUNT(*) AS count FROM inference_runs WHERE capture_session_id = ?')
        .get(captureSessionId) as { count: number }).count,
      0,
    );

    const session = await videoSessions.POST(jsonRequest('video-sessions', 'POST', 'worker-a', {
      farmId: 'farm-a', sourceType: 'PERSONAL_CAPTURE', videos: [],
    }));
    assert.equal(session.status, 201);
    const noteSessionId = (await session.json() as { sessionId: string }).sessionId;
    assert.equal(
      (sqlite.prepare('SELECT processing_status FROM capture_sessions WHERE id = ?')
        .get(noteSessionId) as { processing_status: string }).processing_status,
      'REGISTERED',
    );
    const note = await recordNotes.POST(jsonRequest('record-notes', 'POST', 'worker-a', {
      farmId: 'farm-a', sessionId: noteSessionId, content: 'fixture note for delete', languageHint: 'ko',
    }));
    assert.equal(note.status, 201);
    const noteId = (await note.json() as { id: string }).id;
    const deletedNote = await recordNotes.DELETE(authenticatedRequest(
      'worker-a',
      `https://nongtori.test/api/record-notes?farmId=farm-a&sessionId=${noteSessionId}&noteId=${noteId}`,
      { method: 'DELETE' },
    ));
    assert.equal(deletedNote.status, 200);
    assert.equal(
      (sqlite.prepare('SELECT status FROM mite_record_notes WHERE id = ?').get(noteId) as { status: string }).status,
      'DELETED',
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.equal(externalCalls, 0);
});

test('authorized harvest run routes persist start and completion state without external work', async () => {
  const started = await harvestRuns.POST(jsonRequest('harvest-runs', 'POST', 'worker-a', {
    farmId: 'farm-a', itemId: 'item-a', note: 'fixture harvest start',
  }));
  assert.equal(started.status, 201);
  const runId = (await started.json() as { id: string }).id;
  const activeRun = sqlite.prepare(`SELECT status, started_by_member_id, note
    FROM harvest_runs WHERE id = ?`).get(runId) as {
      status: string;
      started_by_member_id: string;
      note: string;
    };
  assert.equal(activeRun.status, 'IN_PROGRESS');
  assert.equal(activeRun.started_by_member_id, 'worker-a');
  assert.equal(activeRun.note, 'fixture harvest start');

  const completed = await harvestRuns.PATCH(jsonRequest('harvest-runs', 'PATCH', 'worker-a', {
    farmId: 'farm-a', runId, note: 'fixture harvest complete',
  }));
  assert.equal(completed.status, 200);
  const completedRun = sqlite.prepare(`SELECT status, completed_at, completed_by_member_id, note
    FROM harvest_runs WHERE id = ?`).get(runId) as {
      status: string;
      completed_at: string | null;
      completed_by_member_id: string;
      note: string;
    };
  assert.equal(completedRun.status, 'COMPLETED');
  assert.ok(completedRun.completed_at);
  assert.equal(completedRun.completed_by_member_id, 'worker-a');
  assert.equal(completedRun.note, 'fixture harvest complete');
});

test('valid service tokens reach isolated domain work without external delivery', async () => {
  let externalCalls = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    externalCalls += 1;
    throw new Error('external delivery must not run in authorization tests');
  }) as typeof fetch;
  try {
    assert.equal(
      (await forecastWorker.POST(bearerRequest('forecast-worker', 'POST', 'forecast-secret'))).status,
      204,
    );
    const imported = await vendorImport.POST(bearerRequest('vendor/farm-import', 'POST', 'vendor-secret', {
      source: { type: 'CSV_SNAPSHOT', checksum: 'fixture-only' },
      farm: { code: 'AUTHZ_IMPORT', name: 'authorization fixture' },
    }));
    assert.equal(imported.status, 201);
    assert.ok(sqlite.prepare("SELECT id FROM farms WHERE code = 'AUTHZ_IMPORT'").get());

    const harvested = await harvestCompletion.POST(bearerRequest(
      'harvest-completion',
      'POST',
      'robot-secret',
      {
        runId: 'authz-run-a', farmId: 'farm-a', itemId: 'item-a',
        startedAt: '2026-10-28T01:00:00.000Z', completedAt: '2026-10-28T01:05:00.000Z',
        grades: [{ gradeCode: 'A', fruitCount: 2, totalWeightG: 34, averageConfidence: 0.9 }],
      },
    ));
    assert.equal(harvested.status, 202);
    assert.ok(sqlite.prepare("SELECT id FROM harvest_runs WHERE id = 'authz-run-a'").get());
    assert.ok(sqlite.prepare("SELECT id FROM forecast_jobs WHERE harvest_run_id = 'authz-run-a'").get());

    const claimed = await forecastWorker.POST(
      bearerRequest('forecast-worker', 'POST', 'forecast-secret'),
    );
    assert.equal(claimed.status, 200);
    const claimedJob = await claimed.json() as { job: { id: string } };
    assert.equal(
      (sqlite.prepare("SELECT status FROM forecast_jobs WHERE harvest_run_id = 'authz-run-a'").get() as { status: string }).status,
      'PROCESSING',
    );

    const completedForecast = await forecastWorker.PUT(bearerRequest(
      'forecast-worker',
      'PUT',
      'forecast-secret',
      {
        jobId: claimedJob.job.id,
        harvestRunId: 'authz-run-a',
        targetDate: '2026-10-29',
        horizonDays: 7,
        modelName: 'fixture-model',
        modelVersion: 'v1',
        predictions: [{ gradeCode: 'A', p10: 9000, p50: 10000, p90: 11000 }],
      },
    ));
    assert.equal(completedForecast.status, 200);
    assert.deepEqual(await completedForecast.json(), { harvestRunId: 'authz-run-a', status: 'PRICE_ONLY' });
    assert.equal(
      (sqlite.prepare("SELECT status FROM forecast_jobs WHERE harvest_run_id = 'authz-run-a'").get() as { status: string }).status,
      'COMPLETED',
    );
    assert.equal(
      (sqlite.prepare("SELECT COUNT(*) AS count FROM price_forecasts WHERE model_name = 'fixture-model'").get() as { count: number }).count,
      1,
    );
    assert.equal(
      (sqlite.prepare("SELECT status FROM revenue_forecasts WHERE harvest_run_id = 'authz-run-a'").get() as { status: string }).status,
      'PRICE_ONLY',
    );

    const notification = await notificationWorker.POST(
      bearerRequest('notification-worker', 'POST', 'notification-secret'),
    );
    assert.equal(notification.status, 200);
    assert.deepEqual(await notification.json(), { processed: 0, sent: 0, failed: 0 });
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.equal(externalCalls, 0);
});

test('a no-visible-evidence check leaving the attention queue remains correctable by its saved ID', async () => {
  const observed = await scoutingObservations.POST(jsonRequest('scouting-observations', 'POST', 'admin-a', {
    farmId: 'farm-a', houseId: 'house-a', bedId: 'bed-a', zoneId: 'zone-a',
    sourceType: 'FUSION', signals: { hasMeaningfulAnomaly: true, hasMeaningfulNewEvidence: true },
  }));
  assert.equal(observed.status, 201);
  const { locationStateId } = await observed.json() as { locationStateId: string };
  const checked = await scoutingFieldChecks.POST(jsonRequest('scouting-field-checks', 'POST', 'worker-a', {
    farmId: 'farm-a', locationStateId, evidenceCode: 'NO_VISIBLE_EVIDENCE',
  }));
  assert.equal(checked.status, 201);
  const { fieldCheckId } = await checked.json() as { fieldCheckId: string };
  const { GET } = await import('../app/api/scouting-locations/route');
  const queue = () => GET(authenticatedRequest('worker-a', 'https://nongtori.test/api/scouting-locations?farmId=farm-a&attention=1'));
  assert.equal((await (await queue()).json() as { rows: { id: string }[] }).rows.some(row => row.id === locationStateId), false);
  const corrected = await scoutingFieldCheckCorrections.POST(jsonRequest('scouting-field-check-corrections', 'POST', 'worker-a', {
    farmId: 'farm-a', fieldCheckId, correctionKind: 'REPLACE',
    replacementEvidenceCode: 'DIRECT_MITE_OR_EGG_CONFIRMED', reasonCode: 'MISCLICK',
  }));
  assert.equal(corrected.status, 201);
  assert.equal((await corrected.json() as { nextState: string }).nextState, 'CONFIRMED');
  assert.equal((await (await queue()).json() as { rows: { id: string }[] }).rows.some(row => row.id === locationStateId), true);
  assert.equal((sqlite.prepare('SELECT primary_evidence_code FROM scouting_field_checks WHERE id = ?').get(fieldCheckId) as { primary_evidence_code: string }).primary_evidence_code, 'NO_VISIBLE_EVIDENCE');
});

test('rejected field-check corrections preserve all evidence and allow one explicit valid void', async () => {
  const observed = await scoutingObservations.POST(jsonRequest('scouting-observations', 'POST', 'admin-a', {
    farmId: 'farm-a', houseId: 'house-a', bedId: 'bed-a', zoneId: 'zone-a',
    sourceType: 'FUSION', signals: { hasMeaningfulAnomaly: true, hasMeaningfulNewEvidence: true },
  }));
  assert.equal(observed.status, 201);
  const { locationStateId } = await observed.json() as { locationStateId: string };
  const checked = await scoutingFieldChecks.POST(jsonRequest('scouting-field-checks', 'POST', 'worker-a', {
    farmId: 'farm-a', locationStateId, evidenceCode: 'DIRECT_MITE_OR_EGG_CONFIRMED',
  }));
  assert.equal(checked.status, 201);
  const { fieldCheckId } = await checked.json() as { fieldCheckId: string };
  const original = sqlite.prepare('SELECT * FROM scouting_field_checks WHERE id = ?').get(fieldCheckId);
  const stateBefore = sqlite.prepare('SELECT state_version FROM scouting_location_states WHERE id = ?')
    .get(locationStateId) as { state_version: number };
  const correctionCount = count('scouting_field_check_corrections');
  const eventCount = count('scouting_case_events');
  const snapshot = () => Object.fromEntries([
    'scouting_field_checks', 'scouting_field_check_corrections', 'scouting_location_states',
    'scouting_cases', 'scouting_case_events', 'scouting_alert_events',
  ].map(table => [table, sqlite.prepare(`SELECT * FROM ${table} ORDER BY id`).all()]));
  const before = snapshot();
  const body = { farmId: 'farm-a', fieldCheckId, correctionKind: 'REPLACE', reasonCode: 'MISCLICK' };
  const rejected: { label: string; subject: TestIdentitySubject; patch: Record<string, unknown>; status: number }[] = [
    { label: 'missing replacement', subject: 'worker-a', patch: {}, status: 400 },
    { label: 'unknown replacement', subject: 'worker-a', patch: { replacementEvidenceCode: 'NOT_AN_EVIDENCE_CODE' }, status: 400 },
    { label: 'invalid correction kind', subject: 'worker-a', patch: { correctionKind: 'DELETE' }, status: 422 },
    { label: 'missing original', subject: 'worker-a', patch: { fieldCheckId: 'nonexistent-check' }, status: 400 },
    { label: 'oversized note', subject: 'worker-a', patch: { note: 'x'.repeat(301) }, status: 400 },
    { label: 'other farm member', subject: 'owner-b', patch: {}, status: 403 },
    { label: 'own farm with foreign original', subject: 'owner-b', patch: { farmId: 'farm-b' }, status: 400 },
  ];
  for (const scenario of rejected) {
    const response = await scoutingFieldCheckCorrections.POST(jsonRequest(
      'scouting-field-check-corrections', 'POST', scenario.subject, { ...body, ...scenario.patch },
    ));
    assert.equal(response.status, scenario.status, scenario.label);
    assert.ok((await response.json() as { error: string }).error, scenario.label);
    assert.deepEqual(snapshot(), before, `${scenario.label} must not mutate evidence, projection, or audit`);
  }

  // A definite rejection is safe to correct manually; this is not a lost-response replay test.
  const voided = await scoutingFieldCheckCorrections.POST(jsonRequest(
    'scouting-field-check-corrections', 'POST', 'worker-a', { ...body, correctionKind: 'VOID' },
  ));
  assert.equal(voided.status, 201);
  const result = await voided.json() as { correctionId: string; nextState: string; replacementEvidenceCode: string | null };
  assert.equal(result.nextState, 'WATCH');
  assert.equal(result.replacementEvidenceCode, null);
  assert.equal(count('scouting_field_check_corrections'), correctionCount + 1);
  assert.equal(count('scouting_case_events'), eventCount + 1);
  assert.deepEqual(sqlite.prepare('SELECT * FROM scouting_field_checks WHERE id = ?').get(fieldCheckId), original);
  assert.deepEqual({ ...sqlite.prepare(`SELECT correction_kind, actor_member_id, reason_code, field_check_id
    FROM scouting_field_check_corrections WHERE id = ?`).get(result.correctionId) }, {
    correction_kind: 'VOID', actor_member_id: 'worker-a', reason_code: 'MISCLICK', field_check_id: fieldCheckId,
  });
  assert.deepEqual({ ...sqlite.prepare('SELECT current_state, state_version FROM scouting_location_states WHERE id = ?')
    .get(locationStateId) }, { current_state: 'WATCH', state_version: stateBefore.state_version + 1 });
});

test('authorized scouting routes persist observation, review, correction, action, and resolution', async () => {
  const observationCount = count('scouting_observations');
  const fieldCheckCount = count('scouting_field_checks');
  const correctionCount = count('scouting_field_check_corrections');
  const actionCount = count('scouting_actions');

  const observed = await scoutingObservations.POST(jsonRequest(
    'scouting-observations',
    'POST',
    'admin-a',
    {
      farmId: 'farm-a', houseId: 'house-a', bedId: 'bed-a', zoneId: 'zone-a',
      observedAt: '2026-10-28T03:00:00.000Z', sourceType: 'FUSION',
      issueFamily: 'PEST', issueCode: 'SPIDER_MITE',
      signals: { hasMeaningfulAnomaly: true, hasMeaningfulNewEvidence: true },
      patternFingerprint: 'authz-scouting-route-fixture',
    },
  ));
  assert.equal(observed.status, 201);
  const observation = await observed.json() as {
    observationId: string;
    locationStateId: string;
    caseId: string;
    nextState: string;
  };
  assert.equal(observation.nextState, 'FIELD_CHECK_REQUIRED');
  assert.equal(count('scouting_observations'), observationCount + 1);
  assert.ok(sqlite.prepare(
    'SELECT id FROM scouting_observations WHERE id = ? AND farm_id = ? AND location_state_id = ?',
  ).get(observation.observationId, 'farm-a', observation.locationStateId));

  const checked = await scoutingFieldChecks.POST(jsonRequest(
    'scouting-field-checks',
    'POST',
    'worker-a',
    {
      farmId: 'farm-a', locationStateId: observation.locationStateId,
      observationId: observation.observationId,
      evidenceCode: 'WEBBING_OR_MITE_TRACE_SUSPECTED',
      checkedAt: '2026-10-28T03:05:00.000Z', note: 'fixture field check',
    },
  ));
  assert.equal(checked.status, 201);
  const fieldCheck = await checked.json() as { fieldCheckId: string; nextState: string };
  assert.equal(fieldCheck.nextState, 'SUSPECTED');
  assert.equal(count('scouting_field_checks'), fieldCheckCount + 1);
  const originalEvidence = (sqlite.prepare(
    'SELECT primary_evidence_code FROM scouting_field_checks WHERE id = ?',
  ).get(fieldCheck.fieldCheckId) as { primary_evidence_code: string }).primary_evidence_code;
  assert.equal(originalEvidence, 'WEBBING_OR_MITE_TRACE_SUSPECTED');

  const corrected = await scoutingFieldCheckCorrections.POST(jsonRequest(
    'scouting-field-check-corrections',
    'POST',
    'worker-a',
    {
      farmId: 'farm-a', fieldCheckId: fieldCheck.fieldCheckId, correctionKind: 'REPLACE',
      replacementEvidenceCode: 'DIRECT_MITE_OR_EGG_CONFIRMED', reasonCode: 'MISCLICK',
      correctedAt: '2026-10-28T03:06:00.000Z', note: 'fixture correction',
    },
  ));
  assert.equal(corrected.status, 201);
  const correction = await corrected.json() as { correctionId: string; nextState: string };
  assert.equal(correction.nextState, 'CONFIRMED');
  assert.equal(count('scouting_field_check_corrections'), correctionCount + 1);
  assert.equal(
    (sqlite.prepare('SELECT primary_evidence_code FROM scouting_field_checks WHERE id = ?')
      .get(fieldCheck.fieldCheckId) as { primary_evidence_code: string }).primary_evidence_code,
    originalEvidence,
    'the correction must not rewrite the original field check',
  );

  const acted = await scoutingActions.POST(jsonRequest(
    'scouting-actions',
    'POST',
    'worker-a',
    {
      farmId: 'farm-a', locationStateId: observation.locationStateId,
      actionCode: 'TREATMENT_APPLIED', actionAt: '2026-10-28T03:10:00.000Z',
      note: 'fixture action',
    },
  ));
  assert.equal(acted.status, 201);
  assert.equal((await acted.json() as { nextState: string }).nextState, 'POST_TREATMENT');
  assert.equal(count('scouting_actions'), actionCount + 1);

  const resolved = await scoutingResolve.POST(jsonRequest(
    'scouting-resolve',
    'POST',
    'worker-a',
    {
      farmId: 'farm-a', locationStateId: observation.locationStateId,
      reasonCode: 'TREATMENT_COMPLETED', resolvedAt: '2026-10-28T03:15:00.000Z',
    },
  ));
  assert.equal(resolved.status, 200);
  assert.equal((await resolved.json() as { state: string }).state, 'RESOLVED');
  const closedCase = sqlite.prepare(
    'SELECT status, close_reason FROM scouting_cases WHERE id = ?',
  ).get(observation.caseId) as { status: string; close_reason: string };
  assert.equal(closedCase.status, 'RESOLVED');
  assert.equal(closedCase.close_reason, 'TREATMENT_COMPLETED');
  assert.equal(
    (sqlite.prepare('SELECT current_state FROM scouting_location_states WHERE id = ?')
      .get(observation.locationStateId) as { current_state: string }).current_state,
    'RESOLVED',
  );
});

test('paired video storage failure cleans up delayed sibling puts and permits a clean retry', async () => {
  const originalFiles = testEnv.FILES;
  let predecessor = '';
  for (const failedModality of ['THERMAL_VIDEO', 'RGB_VIDEO']) {
    const objects = new Map<string, unknown>();
    let release!: () => void;
    let bothStarted!: () => void;
    const delayed = new Promise<void>(resolve => { release = resolve; });
    const started = new Promise<void>(resolve => { bothStarted = resolve; });
    let puts = 0;
    let fail = true;
    testEnv.FILES = {
      async put(key: string, value: unknown) {
        if (++puts === 2) bothStarted();
        if (fail && key.includes(failedModality)) throw new Error('TEST_ONLY video storage failure');
        if (fail) await delayed;
        objects.set(key, value);
        return { key, version: 'original:' + key };
      },
      async delete(key: string) { objects.delete(key); },
    };
    const sessionsBefore = count('capture_sessions');
    const videosBefore = count('video_assets');
    const submit = (separate = true) => {
      const body = new FormData();
      body.set('farmId', 'farm-a'); body.set('zoneId', 'zone-a'); body.set('itemId', 'item-a');
      body.set('requestId', 'synthetic-paired-' + failedModality);
      if (separate && predecessor) {
        body.set('mediaAction', 'new');
        body.set('mediaAttempt', predecessor);
      }
      body.set('rgbVideo', new File(['RGB_TEST_ONLY'], 'rgb.mp4', { type: 'video/mp4' }));
      body.set('thermalVideo', new File(['THERMAL_TEST_ONLY'], 'thermal.mp4', { type: 'video/mp4' }));
      return videoUpload.POST(authenticatedRequest('worker-a', 'https://nongtori.test/api/video-upload', { method: 'POST', body }));
    };
    try {
      if (predecessor) {
        assert.equal((await submit(false)).status, 409);
        assert.equal(puts, 0);
      }
      const pending = submit();
      await started;
      await new Promise(resolve => setImmediate(resolve));
      release();
      const failed = await pending;
      assert.equal(failed.status, 400);
      await new Promise(resolve => setImmediate(resolve));
      assert.equal((await failed.json() as { code: string }).code, 'MEDIA_FENCED');
      assert.equal(objects.size, 1);
      await checkReclamation(sqlite, objects, [...objects.keys()]);
      assert.equal(objects.size, 0, `${failedModality}: late sibling must not survive cleanup`);
      assert.equal(count('capture_sessions'), sessionsBefore);
      assert.equal(count('video_assets'), videosBefore);
      fail = false;
      const retry = await submit();
      assert.equal(retry.status, 201);
      const result = await retry.json() as { sessionId: string; processingStatus: string; pairedModalities: string[] };
      predecessor = result.sessionId;
      assert.equal(result.processingStatus, 'UPLOADED_AWAITING_FRAME_EXTRACTION');
      assert.deepEqual(result.pairedModalities, ['RGB_VIDEO', 'THERMAL_VIDEO']);
      assert.equal(objects.size, 2);
      assert.equal(count('capture_sessions'), sessionsBefore + 1);
      assert.equal(count('video_assets'), videosBefore + 2);
      const session = sqlite.prepare('SELECT zone_id, processing_status FROM capture_sessions WHERE id = ?').get(result.sessionId);
      assert.equal(session?.zone_id, 'zone-a');
      assert.equal(session?.processing_status, 'UPLOADED_AWAITING_FRAME_EXTRACTION');
      const assets = sqlite.prepare('SELECT object_key FROM video_assets WHERE capture_session_id = ?').all(result.sessionId) as { object_key: string }[];
      assert.equal(assets.length, 2);
      assert.ok(assets.every(asset => objects.has(asset.object_key)));
    } finally { release(); testEnv.FILES = originalFiles; }
  }
});

for (const missing of ['email', 'subject'] as const) {
  test(`missing ${missing} cannot match an empty farm credential`, async () => {
    const structure = await import('../app/api/farm-structure/route');
    const history = await import('../app/api/operation-history/route');
    sqlite.exec('SAVEPOINT empty_credential');
    try {
      insert('farm_members', {
        id: 'empty-owner', farm_id: 'farm-a', login_id: 'empty-owner', identity_provider: 'SITES',
        identity_subject: missing === 'subject' ? '' : 'other-owner',
        email: missing === 'email' ? '' : 'other@example.test',
        role: 'OWNER', status: 'ACTIVE', display_name: 'Private owner',
      });
      insert('capture_sessions', {
        id: 'private-session', farm_id: 'farm-a', source_type: 'VIDEO_IMPORT',
        capture_mode: 'VIDEO', processing_status: 'REGISTERED', started_at: stamp, created_at: stamp,
      });
      const headers = new Headers();
      if (missing === 'email') headers.set('oai-authenticated-user-id', 'outsider');
      else headers.set('oai-authenticated-user-email', 'outsider@example.test');
      const request = (path: string) => new Request(`https://example.test/api/${path}?farmId=farm-a`, { headers });
      const farms = await structure.GET(request('farm-structure'));
      const dashboard = await farmerDashboard.GET(request('farmer-dashboard'));
      const records = await history.GET(request('operation-history'));
      const videos = await videoSessions.GET(request('video-sessions'));
      assert.deepEqual([farms.status, dashboard.status, records.status, videos.status], [200, 200, 403, 200]);
      assert.deepEqual((await farms.json() as { farms: unknown[] }).farms, []);
      const summary = await dashboard.json() as {
        farms: unknown[]; selectedFarm: unknown; account: { memberId: string | null; permissions: Record<string, boolean> };
      };
      assert.deepEqual(summary.farms, []);
      assert.equal(summary.selectedFarm, null);
      assert.equal(summary.account.memberId, null);
      assert.ok(Object.values(summary.account.permissions).every(value => value === false));
      assert.deepEqual(await records.json(), { error: '조회할 수 없는 농장입니다.' });
      assert.deepEqual((await videos.json() as { sessions: unknown[] }).sessions, []);
      assert.equal(await farmAuth.getFarmMember(request('farmer-dashboard'), 'farm-a'), null);
      headers.set(missing === 'email' ? 'oai-authenticated-user-id' : 'oai-authenticated-user-email',
        missing === 'email' ? 'other-owner' : 'OTHER@example.test');
      assert.equal((await farmAuth.getFarmMember(request('farmer-dashboard'), 'farm-a'))?.id, 'empty-owner');
    } finally {
      sqlite.exec('ROLLBACK TO empty_credential; RELEASE empty_credential');
    }
  });
}

test('farm structure GET nests only visible rows in display order and preserves the setup contract', async () => {
  const { GET } = await import('../app/api/farm-structure/route');
  const url = 'https://nongtori.test/api/farm-structure';
  sqlite.exec('SAVEPOINT structure_rows');
  try {
    for (const [code, name, order, status] of [
      ['late', 'Alpha', 2, 'ACTIVE'], ['early', 'Zulu', 1, 'ACTIVE'], ['hidden', 'Hidden', 0, 'ARCHIVED'],
    ] as const) {
      const row = { code, name, display_order: order, status };
      insert('houses', { ...row, id: code, farm_id: 'farm-a' });
      insert('beds', { ...row, id: code, house_id: 'house-a' });
      insert('zones', { ...row, id: code, bed_id: 'bed-a' });
      insert('cameras', { id: code, farm_id: 'farm-a', code, name, status, camera_type: 'RGB', source_type: 'ROBOT' });
      insert('cultivars', { code, display_name_ko: name, operational_status: 'ACTIVE' });
      insert('farm_cultivars', { id: code, farm_id: 'farm-a', cultivar_code: code, status });
    }
    const response = await GET(authenticatedRequest('worker-a', url));
    assert.equal(response.status, 200);
    const body = await response.json() as {
      setupRequired: boolean; inputPolicy: string;
      farms: {
        id: string; cultivars: { code: string }[]; cameras: { id: string }[];
        houses: { id: string; beds: { id: string; zones: { id: string }[] }[] }[];
      }[];
    };
    assert.equal(body.setupRequired, false);
    assert.equal(body.inputPolicy, 'VENDOR_CONFIGURES_STRUCTURE_USERS_NEVER_TYPE_INTERNAL_IDS');
    const ids = (rows: { id: string }[]) => rows.map(row => row.id);
    assert.deepEqual(ids(body.farms), ['farm-a']);
    const [farm] = body.farms;
    assert.deepEqual(farm.cultivars, [
      { code: 'late', name: 'Alpha', status: 'ACTIVE' },
      { code: 'early', name: 'Zulu', status: 'ACTIVE' },
    ]);
    assert.deepEqual(ids(farm.cameras), ['late', 'early']);
    assert.deepEqual(ids(farm.houses), ['house-a', 'early', 'late']);
    const [house] = farm.houses;
    assert.deepEqual(ids(house.beds), ['bed-a', 'early', 'late']);
    assert.deepEqual(ids(house.beds[0].zones), ['zone-a', 'early', 'late']);
    assert.deepEqual(farm.houses[1].beds, []);
    assert.deepEqual(await (await GET(new Request(url))).json(), { farms: [], setupRequired: true });
  } finally {
    sqlite.exec('ROLLBACK TO structure_rows; RELEASE structure_rows');
  }
});

test('farm member list GET restricts active rows and management flags to the requested farm', async () => {
  const farmId = 'member-list';
  const url = `https://nongtori.test/api/farm-members?farmId=%20${farmId}%20`;
  sqlite.exec('SAVEPOINT member_list');
  try {
    insert('farms', { id: farmId, code: farmId, name: farmId, status: 'ACTIVE' });
    for (const subject of ['admin-a', 'owner-a', 'worker-a'] as const) {
      const { role, displayName } = FIXED_TEST_IDENTITIES[subject];
      insert('farm_members', {
        id: `list-${subject}`, login_id: `list-${subject}`, farm_id: farmId,
        identity_provider: 'SITES', identity_subject: `${farmId}:${subject}`,
        display_name: displayName, role, status: 'ACTIVE',
        phone_verified_at: role === 'WORKER' ? stamp : null,
        notifications_enabled: role === 'WORKER' ? 1 : 0,
      });
    }
    insert('farm_members', {
      id: 'list-inactive', login_id: 'list-inactive', farm_id: farmId, identity_provider: 'SITES',
      identity_subject: 'list-inactive', role: 'WORKER', status: 'INACTIVE',
    });
    for (const actor of [null, 'worker-a', 'owner-b'] as const) {
      const response = await farmMembers.GET(authenticatedRequest(actor, url));
      assert.equal(response.status, 403);
      assert.deepEqual(await response.json(), { error: '사용자 정보를 관리할 권한이 없습니다.' });
    }
    for (const actor of ['admin-a', 'owner-a'] as const) {
      const response = await farmMembers.GET(authenticatedRequest(actor, url));
      assert.equal(response.status, 200);
      const { rows } = await response.json() as { rows: Array<Record<string, unknown>> };
      assert.deepEqual(rows.map(row => row.id), ['list-admin-a', 'list-owner-a', 'list-worker-a']);
      assert.deepEqual(rows.map(row => row.can_manage), [false, actor === 'admin-a', true]);
      assert.deepEqual(rows.map(row => row.role_label), ['관리자', '사업주', '작업자']);
      assert.equal(rows[2].phone_verified, true);
      assert.equal(rows[2].notifications_enabled, true);
      assert.ok(rows.every(row => row.farm_id === farmId && !('identity_subject' in row)));
    }
  } finally {
    sqlite.exec('ROLLBACK TO member_list; RELEASE member_list');
  }
});
