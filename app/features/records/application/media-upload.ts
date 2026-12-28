import { mediaFingerprint } from '../domain/media-fingerprint';

export type MediaAsset = { id: string; file: File; key: string; modality: string };
type Scope = { farmId: string; memberId: string; operation: 'photo' | 'video'; requestKey: string };
export type Receipt = { uniqueLatestOpen?: number; history: string; attempt?: string; matches?: number; verified?: number; fields: string; request_key: string; session_id: string; state: 'OPEN' | 'COMMITTED' | 'FENCED'; fingerprint: string };
export type Claim = Scope & { sessionId: string; fingerprint: string; assets: MediaAsset[]; fields: string[]; predecessor?: { action: 'resume'; sessionId: string } | { action: 'new'; history: string } };
export interface MediaLedger {
  ready(): Promise<boolean>;
  find(scope: Scope, fingerprint: string, fields: string[]): Promise<Receipt | null>;
  claim(input: Claim): Promise<boolean>;
  lookup(scope: Scope): Promise<Receipt | null>;
  fence(attempt: Scope & { sessionId: string; fingerprint: string }, versions: (string | null)[]): Promise<boolean>;
}
export interface MediaStorage {
  put(sessionId: string, asset: MediaAsset): Promise<string | undefined>;
}

const pending = { kind: 'unconfirmed' } as const;
const conflict = { kind: 'conflict' } as const;
const confirmed = (sessionId: string) => ({ kind: 'uploaded', sessionId } as const);

async function read(query: Promise<Receipt | null>) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(Error('Media lookup timeout')), 2000); });
  return Promise.race([query, timeout]).finally(() => clearTimeout(timer));
}

// After farm and member authorization, a retired target may still have a
// verified historical receipt. This path cannot reserve, upload or commit.
export async function historicalReceipt(ledger: MediaLedger, input: {
  farmId: string; memberId: string; operation: Scope['operation']; requestId: string | null;
  action: string; attempt: string; itemId: string; target: string;
  files: { file: File; modality: string }[];
}) {
  const { farmId, memberId, operation, requestId, files, action } = input;
  if (!requestId || !/^[a-zA-Z0-9_-]{16,100}$/.test(requestId) ||
    !['','discover','resume','new'].includes(action) || !await ledger.ready()) return null;
  const row = await read(ledger.lookup({ farmId, memberId, operation, requestKey: 'id:' + requestId }));
  if (row?.state !== 'COMMITTED' || (action === 'resume' && row.session_id !== input.attempt)) return null;
  const fields: string[] = JSON.parse(row.fields);
  if (fields[0] !== input.itemId || fields[operation === 'video' ? 3 : 1] !== input.target) return null;
  const digest = await mediaFingerprint([operation, farmId, ...fields, ...files.map(f => f.modality)], files.map(f => f.file), !row.fingerprint.startsWith('v2:'));
  return digest === row.fingerprint ? confirmed(row.session_id) : null;
}

export async function saveMedia(ledger: MediaLedger, storage: MediaStorage, input: {
  sessionId: string; farmId: string; memberId: string; operation: Scope['operation'];
  requestId: string | null; fields: string[]; assets: MediaAsset[]; action?: string; attempt?: string; commit: (claim: Claim) => Promise<void>;
}) {
  const { sessionId, farmId, memberId, operation, assets, requestId } = input;
  if (requestId !== null && !/^[a-zA-Z0-9_-]{16,100}$/.test(requestId)) return conflict;
  const action = input.action ?? '';
  if (!['','discover','resume','new'].includes(action) || (action && !requestId)) return conflict;
  if (!await ledger.ready().catch(() => false)) return { kind: 'unavailable' } as const;
  const fingerprint = await mediaFingerprint([operation, farmId, ...input.fields, ...assets.map(a => a.modality)],
    assets.map(a => a.file));
  const requestKey = requestId === null ? 'legacy:' + fingerprint : 'id:' + requestId;
  const scope = { farmId, memberId, operation, requestKey };
  const discover = action === 'discover' || requestId === null;
  const claim: Claim = { ...scope, sessionId, assets, fingerprint, fields: input.fields };
  async function replayLegacy(row: Receipt) {
    if (requestId === null || row.state !== 'COMMITTED' ||
      (action === 'resume' && input.attempt !== row.session_id)) return conflict;
    const old = await mediaFingerprint([operation, farmId, ...input.fields, ...assets.map(a => a.modality)],
      assets.map(a => a.file), true);
    return old === row.fingerprint ? confirmed(row.session_id) : conflict;
  }
  if (action) {
    const existing = await read(ledger.lookup(scope)).catch(() => undefined);
    if (existing === undefined) return pending;
    if (existing && !existing.fingerprint.startsWith('v2:')) return replayLegacy(existing);
    if (existing && existing.fingerprint !== fingerprint) return conflict;
    if (existing?.state === 'OPEN' && action === 'discover') {
      return { kind: 'choice', requestId: existing.request_key.slice(3), attempt: existing.session_id, canStartNew: false } as const;
    }
    if (existing?.state === 'COMMITTED' && action !== 'resume') return confirmed(existing.session_id);
  }
  if (action === 'new') {
    const source = await read(ledger.find(scope, fingerprint, input.fields)).catch(() => undefined);
    if (source === undefined || source?.verified === 0) return pending;
    if (!source || source.state !== 'COMMITTED' || (source.attempt ?? source.session_id) !== input.attempt || source.request_key === requestKey) return conflict;
    claim.predecessor = { action, history: source.history };
  }
  if (discover) {
    const previous = await read(ledger.find(scope, fingerprint, input.fields)).catch(() => undefined);
    if (previous === undefined || previous?.verified === 0) return pending;
    if (previous) {
      if (previous.state === 'OPEN') {
        if (!requestId || !previous.uniqueLatestOpen || !previous.request_key.startsWith('id:') ||
            previous.fingerprint !== fingerprint) return { kind: 'recovery-required' } as const;
        return { kind: 'choice', requestId: previous.request_key.slice(3), attempt: previous.session_id,
          canStartNew: false } as const;
      }
      if (requestId === null) return conflict;
      if (!previous.request_key.startsWith('id:') || previous.fingerprint !== fingerprint ||
          (previous.matches ?? 1) > 1) {
        if (previous.state !== 'COMMITTED') return conflict;
        return { kind: 'new-only', canStartNew: true, attempt: previous.attempt ?? previous.session_id } as const;
      }
      return { kind: 'choice', requestId: previous.request_key.slice(3), attempt: previous.session_id,
        canStartNew: previous.state === 'COMMITTED' } as const;
    }
  }
  async function recover(rejected = false) {
    const row = await read(ledger.lookup(scope)).catch(() => undefined);
    if (rejected && row === null) {
      // A corrupt receipt is filtered out by lookup. Never present it as
      // a new choice or a known conflict with another valid request.
      const other = await read(ledger.find(scope, fingerprint, input.fields)).catch(() => null);
      if (other?.verified && other.request_key !== requestKey) return conflict;
    }
    if (!row) return pending;
    if (!row.fingerprint.startsWith('v2:')) return replayLegacy(row);
    if (row.fingerprint !== fingerprint) return conflict;
    return row.state === 'COMMITTED' ? confirmed(row.session_id) : pending;
  }
  // Human-selected resume is tied to the observed attempt, not a lease.
  // A concurrently committed batch wins. A fenced attempt cannot commit later.
  if (action === 'resume') {
    const old = await read(ledger.lookup(scope)).catch(() => undefined);
    if (old === undefined) return pending;
    if (!old || old.fingerprint !== fingerprint || old.session_id !== input.attempt) return conflict;
    if (old.state === 'COMMITTED') return confirmed(old.session_id);
    claim.predecessor = { action, sessionId: old.session_id };
  }
  // Never take over a claim on a lost reply, including an identical UUID.
  const owned = await ledger.claim(claim).catch(() => undefined);
  // A known rejected reservation differs from a lost write acknowledgement.
  if (!owned) return requestId === null ? pending : recover(owned === false);
  const results = await Promise.allSettled(assets.map(async asset => storage.put(sessionId, asset)));
  if (results.every(result => result.status === 'fulfilled')) {
    try {
      await input.commit(claim);
      return confirmed(sessionId);
    } catch {
      // A failed reply is not proof of rollback. Only an atomic transition
      // from OPEN can disqualify a late batch and authorize reclamation.
    }
  }
  const versions = results.map(result => result.status === 'fulfilled' ? result.value ?? null : null);
  if (!await ledger.fence(claim, versions).catch(() => false)) return recover();
  return { kind: 'fenced' } as const;
}
