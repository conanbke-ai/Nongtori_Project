import { mediaKey } from '@/app/features/records/domain/media-key';
import { env } from 'cloudflare:workers';
import { NextResponse } from 'next/server';
import { ensureSchema } from '@/db';
import { findPestTarget } from '@/app/features/pests/domain/catalog';
import { historicalReceipt, saveMedia } from '@/app/features/records/application/media-upload';
import { mediaLedger, commitMedia } from '@/app/features/records/infrastructure/media-ledger';
import { getFarmMember } from '@/app/lib/farm-auth';
import { MAX_CAPTURE_TOTAL_BYTES } from '@/app/features/pests/domain/capture-file-rules';

export const runtime = 'edge';

function extension(name: string) {
  return name.toLowerCase().match(/\.([a-z0-9]{1,8})$/)?.[1] ?? 'jpg';
}

function validateCapturePhotos(
  rgb: FormDataEntryValue | null,
  thermal: FormDataEntryValue | null,
): { files: { file: File; modality: string }[] } | { error: string; status: number } {
  if (!(rgb instanceof File) || rgb.size === 0 || !rgb.type.startsWith('image/')) {
    return { error: '잎의 일반 사진을 선택해 주세요.', status: 422 };
  }
  const files = [
    { file: rgb, modality: 'LEAF_RGB' },
    ...(thermal instanceof File && thermal.size > 0 ? [{ file: thermal, modality: 'LEAF_THERMAL' }] : []),
  ];
  if (files.some(({ file }) => !file.type.startsWith('image/'))) {
    return { error: '이미지 파일만 접수할 수 있습니다.', status: 422 };
  }
  if (files.reduce((sum, { file }) => sum + file.size, 0) > MAX_CAPTURE_TOTAL_BYTES) {
    return { error: '사진 합계는 40MB 이하여야 합니다.', status: 413 };
  }
  return { files };
}

export async function receivePestCapture(request: Request, legacyDefault?: string) {
  let storageStarted = false;
  try {
    const form = await request.formData();
    const farmId = String(form.get('farmId') ?? '').trim();
    const itemId = String(form.get('itemId') ?? '').trim();
    const pestCode = String(form.get('pestCode') ?? legacyDefault ?? '').trim();
    if (!findPestTarget(pestCode)) return NextResponse.json({ error: '병해충 종류를 선택해 주세요.' }, { status: 422 });
    const rgb = form.get('rgbImage');
    const thermal = form.get('thermalImage');
    if (!farmId) return NextResponse.json({ error: '농장을 먼저 선택해 주세요.' }, { status: 422 });
    const photoInput = validateCapturePhotos(rgb, thermal);
    if ('error' in photoInput) {
      return NextResponse.json({ error: photoInput.error }, { status: photoInput.status });
    }
    const { files } = photoInput;

    await ensureSchema();
    const farm = await env.DB.prepare("SELECT id FROM farms WHERE id = ? AND status = 'ACTIVE'").bind(farmId).first();
    if (!farm) return NextResponse.json({ error: '등록된 농장을 찾을 수 없습니다.' }, { status: 422 });
    const member = await getFarmMember(request, farmId);
    if (!member?.id || !member.permissions.uploadMedia) return NextResponse.json({ error: '이 농장의 촬영 자료를 접수할 권한이 없습니다.' }, { status: 403 });
    const identity = {
      action: String(form.get('mediaAction') ?? ''), attempt: String(form.get('mediaAttempt') ?? ''),
      requestId: form.has('requestId') ? String(form.get('requestId')) : null,
    };
    let receipt;
    if (itemId) {
      const item = await env.DB.prepare("SELECT id FROM farm_items WHERE id = ? AND farm_id = ? AND status = 'ACTIVE'")
        .bind(itemId, farmId).first();
      if (!item) receipt = await historicalReceipt(mediaLedger, {
        ...identity, farmId, memberId: member.id, operation: 'photo', files, itemId, target: pestCode,
      }).catch(() => null);
      if (!item && !receipt) return NextResponse.json({ error: '이 농장의 재배 품목이 아닙니다.' }, { status: 422 });
    }

    const sessionId = crypto.randomUUID();
    const now = new Date().toISOString();
    const assets = files.map(({ file, modality }) => ({
      id: crypto.randomUUID(), file, modality,
      key: mediaKey('photo', sessionId, modality, extension(file.name)),
    }));
    storageStarted = true;
    const result = receipt ?? await saveMedia(mediaLedger, {
      async put(id, asset) {
        const stored = await env.FILES.put(asset.key, asset.file.stream(), {
          onlyIf: new Headers({ 'If-None-Match': '*' }),
          httpMetadata: { contentType: asset.file.type },
          customMetadata: { captureSessionId: id, modality: asset.modality, originalName: asset.file.name },
        });
        if (stored === null) throw new Error('Photo key already exists');
        if (!stored || stored.key !== asset.key || !stored.version?.trim()) throw new Error('Unconfirmed media write');
        return stored.version;
      },
    }, {
      sessionId, farmId, memberId: member.id, operation: 'photo', assets,
      ...identity,
      fields: [itemId, pestCode],
      async commit(claim) {
        await env.DB.batch([
          env.DB.prepare(`INSERT INTO capture_sessions(
            id, farm_id, camera_id, item_id, house_id, bed_id, zone_id, capture_mode,
            source_type, processing_status, started_at, ended_at, created_at, pest_code
          ) VALUES (?, ?, NULL, ?, NULL, NULL, NULL, 'SINGLE_CAPTURE',
            'PERSONAL_CAPTURE', 'UPLOADED_AWAITING_MODEL', ?, NULL, ?, ?)`)
            .bind(sessionId, farmId, itemId || null, now, now, pestCode),
          ...assets.map((asset) => env.DB.prepare(`INSERT INTO capture_assets(
            id, capture_session_id, modality, object_key, original_name, content_type, size_bytes, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
            .bind(asset.id, sessionId, asset.modality, asset.key, asset.file.name, asset.file.type, asset.file.size, now)),
          ...commitMedia(claim),
        ]);
      },
    });
    if (result.kind === 'fenced') return NextResponse.json({ error: '접수되지 않았습니다. 파일 정리는 보류됩니다.', code: 'MEDIA_FENCED' }, { status: 400 });
    if (result.kind === 'unavailable') return NextResponse.json({ error: '접수 준비가 완료되지 않았습니다.', code: 'MEDIA_SCHEMA_UNAVAILABLE' }, { status: 503 });
    if (result.kind === 'new-only' || result.kind === 'choice') return NextResponse.json({ ...result, error: '같은 자료의 접수 기록을 확인해 주세요.' }, { status: 409 });
    if (result.kind === 'recovery-required') return NextResponse.json({
      code: 'MEDIA_RECOVERY_REQUIRED', error: '기존 탭에서 같은 계정과 파일로 접수를 확인하세요. 접수 번호가 없으면 다시 제출하지 말고 농장 관리자에게 기록 확인을 요청하세요.',
    }, { status: 409 });
    if (result.kind === 'conflict') return NextResponse.json({ error: '접수 번호와 사진 정보가 일치하지 않습니다.' }, { status: 409 });
    if (result.kind === 'unconfirmed') return pendingPhotoResponse();

    return NextResponse.json({
      sessionId: result.sessionId,
      pestCode,
      processingStatus: 'UPLOADED_AWAITING_MODEL',
      message: assets.length === 2
        ? '잎의 일반 사진과 열화상 사진을 한 묶음으로 접수했습니다.'
        : '잎의 일반 사진을 접수했습니다. 같은 잎의 열화상이 있으면 온도 차이도 함께 확인할 수 있습니다.',
    }, { status: 201 });
  } catch (error) {
    if (storageStarted) return pendingPhotoResponse();
    return NextResponse.json({ error: error instanceof Error ? error.message : '사진 접수에 실패했습니다.' }, { status: 400 });
  }
}

export async function POST(request: Request) { return receivePestCapture(request); }

function pendingPhotoResponse() {
  return NextResponse.json({
    error: '사진 접수 확인이 보류되었습니다. 다시 보내지 말고 해당 농장의 촬영 기록을 확인해 주세요.',
  }, { status: 400 });
}
