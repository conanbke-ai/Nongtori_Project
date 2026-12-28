import { translate, type Language } from '@/app/lib/i18n';
import { mediaFingerprint } from '../domain/media-fingerprint';

// Keep the user's chosen request ID across lost replies without retaining the form.
const pendingIds = new WeakMap<FormData, (next: string) => boolean>();

// Persist only an opaque pending ID indexed by a digest in this tab. Never
// send a second POST automatically or store file names, bodies or receipts.
export async function identifyMedia(body: FormData, kind: 'photo' | 'video', storage: Storage) {
  const fields = ['farmId', 'itemId', kind === 'photo' ? 'pestCode' : 'zoneId'];
  const files = (kind === 'photo' ? ['rgbImage','thermalImage'] : ['rgbVideo','thermalVideo'])
    .map(key => body.get(key)).filter((file): file is File => file instanceof File && file.size > 0);
  const hash = await mediaFingerprint([kind, ...fields.map(key => String(body.get(key) ?? ''))], files);
  const key = 'pending-media-v2:' + hash;
  let id = storage.getItem(key) ?? crypto.randomUUID();
  storage.setItem(key, id);
  body.set('requestId', id);
  pendingIds.set(body, next => {
    if (storage.getItem(key) !== id) return false;
    storage.setItem(key, next);
    id = next;
    return true;
  });
  return () => {
    try { if (storage.getItem(key) === id) storage.removeItem(key); }
    catch { /* A stale ID replays the original receipt. */ }
  };
}

export const receiptId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function sendMedia(url: string, body: FormData, current: () => boolean,
  choose: (canStartNew: boolean | 'new-only') => 'resume' | 'new' | null) {
  body.set('mediaAction', 'discover');
  const send = () => fetch(url, { method: 'POST', body });
  const select = (next: string) => {
    if (pendingIds.get(body)?.(next) === false) return false;
    body.set('requestId', next);
    return true;
  };
  const first = await send();
  if (!current() || first.status !== 409) return first;
  const choice = await first.clone().json() as Record<string, unknown>;
  if (!current()) return first;
  if (choice.kind === 'new-only') {
    if (typeof choice.attempt !== 'string' || !(/^history-[a-f0-9]{64}$/.test(choice.attempt) || receiptId.test(choice.attempt)) ||
      choose('new-only') !== 'new' || !current()) return first;
    body.set('mediaAction', 'new');
    if (!select(crypto.randomUUID())) return first;
    body.set('mediaAttempt', choice.attempt);
    return send();
  }
  if (choice.kind !== 'choice' || typeof choice.requestId !== 'string' ||
    !/^[a-zA-Z0-9_-]{16,100}$/.test(choice.requestId) ||
    typeof choice.attempt !== 'string' || !receiptId.test(choice.attempt)) return first;
  const action = choose(choice.canStartNew === true);
  if (!action || !current() || (action === 'new' && choice.canStartNew !== true)) return first;
  body.set('mediaAction', action);
  if (!select(action === 'resume' ? choice.requestId : crypto.randomUUID())) return first;
  body.set('mediaAttempt', choice.attempt);
  return send();
}

export function chooseMedia(language: Language, canStartNew: boolean | 'new-only') {
  if (canStartNew === 'new-only') {
    return window.confirm(translate(language, 'upload.conflict') + '\n' + translate(language, 'upload.separate')) ? 'new' : null;
  }
  if (window.confirm(translate(language, canStartNew ? 'upload.recall' : 'upload.resume'))) return 'resume';
  if (canStartNew && window.confirm(translate(language, 'upload.separate'))) return 'new';
  return null;
}
