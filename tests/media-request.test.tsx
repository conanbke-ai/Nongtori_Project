import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import type { ReactElement } from 'react';
import { identifyMedia, sendMedia } from '../app/features/records/presentation/media-request';

test('no automatic resubmission, consent and scope required for recovered IDs', async t => {
  const id = crypto.randomUUID(), attempt = crypto.randomUUID();
  const choice = { kind: 'choice', requestId: id, attempt, canStartNew: false };
  const seen: FormDataEntryValue[][] = [];
  t.mock.method(globalThis, 'fetch', async (_url: string, { body }: { body: FormData }) => {
    seen.push([body.get('mediaAction')!,body.get('requestId')!,body.get('mediaAttempt')!]);
    return Response.json(choice, { status: 409 });
  });
  const send = (action: 'resume' | 'new' | null, current = true) =>
    sendMedia('/api/video-upload', new FormData(), () => current, () => action);
  await send(null);
  await send('resume', false);
  await send('new');
  assert.equal(seen.length, 3);
  await send('resume');
  assert.deepEqual(seen[4], ['resume', id, attempt]);
  choice.canStartNew = true;
  await send('new');
  assert.equal(seen[6][0], 'new');
  assert.notEqual(seen[6][1], id);
  choice.attempt = 'invalid';
  await send('resume');
  assert.equal(seen.length, 8);
});

test('video form rejects stale farm/item work, handles preflight errors and validates receipts', async t => {
  let state = { kind: '', message: '' };
  let cleanup = () => {};
  let resets = 0, refreshes = 0, posts = 0;
  const hooks = {
    state(initial: unknown) { return [initial, (value: typeof state) => { state = value; }]; },
    layout(effect: () => () => void) { cleanup = effect(); },
  };
  Object.assign(globalThis, { syntheticMediaHooks: hooks });
  const hook = registerHooks({
    resolve(specifier, context, next) {
      if (specifier === 'react' && context.parentURL?.endsWith('/VideoUploadForm.tsx')) return { url:'test:media',shortCircuit:true };
      return next(specifier,context);
    },
    load(url, context, next) {
      if (url === 'test:media') return { format:'module', shortCircuit:true, source:
        'export const useState=globalThis.syntheticMediaHooks.state,useLayoutEffect=globalThis.syntheticMediaHooks.layout,useRef=v=>({current:v}),useEffect=()=>{};' };
      return next(url,context);
    },
  });
  const Form = globalThis.FormData;
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  let blocked = true;
  Object.defineProperty(globalThis, 'window', { configurable:true, value: {
    get sessionStorage() {
      if (blocked) throw Error('TEST_ONLY storage');
      return { getItem: () => null, setItem() {}, removeItem() {} };
    },
  } });
  globalThis.FormData = class extends Form {
    constructor() { super(); this.set('rgbVideo', new File(['TEST_ONLY'], 'test.mp4',{ type:'video/mp4' })); }
  };
  let complete!: (response: Response) => void;
  t.mock.method(globalThis, 'fetch', () => {
    posts++;
    return new Promise<Response>(resolve => { complete = resolve; });
  });
  try {
    const { VideoUploadForm } = await import('../app/components/VideoUploadForm');
    const render = (farmId: string, itemId: string) => VideoUploadForm({
      farmId,itemId,language:'ko',onUploaded() { refreshes++; },
    });
    type Tree = ReactElement<{ onSubmit(event: unknown): Promise<void> }>;
    const run = () => {
      const element = render('a','i');
      const tree = element.type(element.props) as Tree;
      return tree.props.onSubmit({ preventDefault() {}, currentTarget: { reset() { resets++; } } });
    };
    const start = async () => {
      const count = posts;
      const pending = run();
      for (let i=0; i<100 && count===posts; i++) await new Promise(resolve => setTimeout(resolve, 1));
      assert.equal(posts, count + 1);
      return { pending };
    };
    await run();
    assert.equal(posts, 0);
    assert.match(state.message, /전송을 시작하지/);
    blocked = false;
    const stale = run();
    cleanup();
    await stale;
    assert.equal(posts, 0);
    const success = () => Response.json({sessionId: crypto.randomUUID(), processingStatus:'UPLOADED_AWAITING_FRAME_EXTRACTION'}, { status:201 });
    for (const [farm,item] of [['b','i'],['a','j']]) {
      const { pending } = await start();
      assert.notEqual(render('a','i').key, render(farm,item).key);
      cleanup();
      complete(success());
      await pending;
      assert.deepEqual([resets,refreshes],[0,0]);
    }
    for (const [status, expected] of [[403,/실패/],[409,/접수 번호/],[201,/확인할 수 없/]] as const) {
      const { pending } = await start();
      complete(Response.json({ sessionId:'bad',processingStatus:'UPLOADED_AWAITING_FRAME_EXTRACTION' },{status}));
      await pending;
      assert.match(state.message, expected);
      assert.deepEqual([resets,refreshes],[0,0]);
    }
    const hold = await start();
    complete(Response.json({code:'MEDIA_RECOVERY_REQUIRED'},{status:409}));
    await hold.pending;
    assert.match(state.message,/기존 탭.*다시 제출하지/);
    assert.deepEqual([resets,refreshes],[0,0]);
    const { pending } = await start();
    complete(success());
    await pending;
    assert.deepEqual([resets, refreshes],[1,1]);
  } finally {
    hook.deregister();
    globalThis.FormData = Form;
    Reflect.deleteProperty(globalThis,'syntheticMediaHooks');
    if (oldWindow) Object.defineProperty(globalThis, 'window', oldWindow);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('ambiguous history can only be submitted as an explicitly separate request', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (_url: string, { body }: { body: FormData }) => {
    calls++;
    if (body.get('mediaAction') === 'new') {
      assert.equal(body.get('mediaAttempt'), 'history-' + 'a'.repeat(64));
      return Response.json({}, { status: 201 });
    }
    return Response.json({ kind:'new-only', attempt:'history-' + 'a'.repeat(64) }, { status:409 });
  });
  for (const answer of [null, 'resume', 'new'] as const) {
    const result = await sendMedia('/api/pest-capture', new FormData(), () => true, mode => {
      assert.equal(mode, 'new-only');
      return answer;
    });
    assert.equal(result.status, answer === 'new' ? 201 : 409);
  }
  assert.equal(calls, 4);
});

test('lost explicit new reply keeps the selected ID instead of the discovery ID', async t => {
  const entries = new Map<string,string>();
  const storage = {
    getItem(key: string) { return entries.get(key) ?? null; },
    setItem(key: string, value: string) { entries.set(key,value); },
    removeItem(key: string) { entries.delete(key); },
  } as Storage;
  const form = new FormData();
  form.set('rgbVideo', new File(['TEST_ONLY'], 'a.mp4'));
  await identifyMedia(form, 'video', storage);
  const prior = form.get('requestId');
  t.mock.method(globalThis, 'fetch', async () => {
    if (form.get('mediaAction') === 'new') throw Error('lost response');
    return Response.json({kind:'new-only',attempt:'history-' + 'a'.repeat(64)}, {status:409});
  });
  await assert.rejects(sendMedia('/api/video-upload', form, () => true, () => 'new'), /lost response/);
  const selected = form.get('requestId');
  assert.notEqual(selected, prior);
  const retry = new FormData();
  retry.set('rgbVideo', new File(['TEST_ONLY'], 'b.mp4'));
  await identifyMedia(retry, 'video', storage);
  assert.equal(retry.get('requestId'), selected);
});
