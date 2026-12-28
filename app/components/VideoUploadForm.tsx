'use client';

import { identifyMedia, sendMedia, receiptId, chooseMedia } from '@/app/features/records/presentation/media-request';
import { FormEvent, useLayoutEffect, useEffect, useRef, useState } from 'react';
import { translate, type Language } from '@/app/lib/i18n';

type LocationOption = { id: string; label: string };
type FarmStructure = {
  id: string;
  houses: Array<{
    name: string;
    beds: Array<{ name: string; zones: Array<{ id: string; name: string }> }>;
  }>;
};

export function VideoUploadForm(props: Parameters<typeof ScopedVideoUpload>[0]) {
  return <ScopedVideoUpload key={JSON.stringify([props.farmId, props.itemId])} {...props} />;
}

function ScopedVideoUpload({
  farmId,
  itemId,
  language,
  onUploaded,
}: {
  farmId: string;
  itemId: string;
  language: Language;
  onUploaded: () => void;
}) {
  const sending = useRef(false);
  const activeForm = useRef(false);
  useLayoutEffect(() => {
    activeForm.current = true;
    return () => { activeForm.current = false; };
  }, []);
  const [state, setState] = useState<{ kind: 'pending' | 'idle' | 'sending' | 'success' | 'error'; message: string }>({ kind: 'idle', message: '' });
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [zoneId, setZoneId] = useState('');
  const [locationsLoading, setLocationsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setLocationsLoading(true);
      setLocations([]);
      setZoneId('');
    });
    fetch('/api/farm-structure', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('FARM_STRUCTURE_UNAVAILABLE');
        return await response.json() as { farms?: FarmStructure[] };
      })
      .then((result) => {
        if (!active) return;
        const farm = (result.farms ?? []).find((candidate) => candidate.id === farmId);
        const nextLocations = (farm?.houses ?? []).flatMap((house) => house.beds.flatMap((bed) => (
          bed.zones.map((zone) => ({ id: zone.id, label: `${house.name} · ${bed.name} · ${zone.name}` }))
        )));
        setLocations(nextLocations);
        setZoneId(nextLocations.length === 1 ? nextLocations[0].id : '');
      })
      .catch(() => active && setLocations([]))
      .finally(() => active && setLocationsLoading(false));
    return () => { active = false; };
  }, [farmId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || state.kind === 'pending') return;
    sending.current = true;
    const form = event.currentTarget;
    setState({ kind: 'sending', message: translate(language, 'upload.videoSending') });
    let sent = false;
    try {
      const body = new FormData(form);
      body.set('farmId', farmId);
      body.set('itemId', itemId);
      body.set('zoneId', zoneId);
      const finish = await identifyMedia(body, 'video', window.sessionStorage);
      if (!activeForm.current) return;
      sent = true;
      const response = await sendMedia('/api/video-upload', body, () => activeForm.current, can => chooseMedia(language, can));
      if (!activeForm.current) return;
      if (response.status === 409) {
        const detail = await response.clone().json().catch(() => null) as { code?: string } | null;
        if (!activeForm.current) return;
        const message = detail?.code === 'MEDIA_RECOVERY_REQUIRED' ? 'upload.recovery' : 'upload.conflict';
        setState({ kind: 'error', message: translate(language, message) });
        return;
      }
      if ([403,413,422].includes(response.status)) {
        setState({ kind: 'error', message: translate(language, 'upload.videoError') });
        return;
      }
      const receipt = await response.json() as { sessionId?: string; processingStatus?: string; code?: string };
      if (!activeForm.current) return;
      if (response.status === 400 && receipt?.code === 'MEDIA_FENCED') {
        setState({ kind: 'error', message: translate(language, 'upload.fenced') });
        return;
      }
      if (response.status === 503 && receipt?.code === 'MEDIA_SCHEMA_UNAVAILABLE') {
        setState({ kind: 'error', message: translate(language, 'upload.unavailable') });
        return;
      }
      if (response.status !== 201 || typeof receipt?.sessionId !== 'string' || !receiptId.test(receipt.sessionId) || receipt.processingStatus !== 'UPLOADED_AWAITING_FRAME_EXTRACTION') {
        throw new Error('No upload receipt');
      }
      finish();
      try { form.reset(); } catch { /* Receipt is final. */ }
      setZoneId(locations.length === 1 ? locations[0].id : '');
      setState({ kind: 'success', message: translate(language, 'upload.videoSuccess') });
      try { onUploaded(); } catch { /* Refresh cannot invalidate a receipt. */ }
    } catch {
      if (activeForm.current) setState(sent
        ? { kind: 'pending', message: translate(language, 'upload.videoPending') }
        : { kind: 'error', message: translate(language, 'upload.notSent') });
    } finally {
      sending.current = false;
    }
  }

  return (
    <form className="video-upload-form" onSubmit={submit}>
      <label><span>{translate(language, 'upload.location')} <b>{translate(language, 'upload.required')}</b></span><select disabled={state.kind === 'sending' || locationsLoading || locations.length === 0} name="zoneId" onChange={(event) => setZoneId(event.target.value)} required value={zoneId}><option value="">{translate(language, locationsLoading ? 'upload.locationLoading' : locations.length ? 'upload.locationSelect' : 'upload.locationUnavailable')}</option>{locations.map((location) => <option key={location.id} value={location.id}>{location.label}</option>)}</select></label>
      <p className="video-location-help">{translate(language, 'upload.locationHelp')}</p>
      <label><span>{translate(language, 'upload.rgb')} <b>{translate(language, 'upload.required')}</b></span><input disabled={state.kind === 'sending'} accept="video/*" name="rgbVideo" required type="file" /></label>
      <label><span>{translate(language, 'upload.thermal')} <small>{translate(language, 'common.optional')}</small></span><input disabled={state.kind === 'sending'} accept="video/*" name="thermalVideo" type="file" /></label>
      <p>{translate(language, 'upload.videoHelp')}</p>
      <button disabled={!farmId || !zoneId || state.kind === 'sending' || state.kind === 'pending'} type="submit">{state.kind === 'sending' ? translate(language, 'common.loading') : translate(language, 'upload.submit')}</button>
      {state.kind !== 'idle' && <div className={`upload-status ${state.kind}`} role="status">{state.message}</div>}
    </form>
  );
}
