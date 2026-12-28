import { videoSessionRepository } from '@/app/features/records/infrastructure/video-session-repository';
import { uploadSessionVideos } from '@/app/features/records/application/video-session-service';
import { videoStorage } from '@/app/features/records/infrastructure/r2-video-storage';
import { NextResponse } from 'next/server';
import { mediaLedger } from '@/app/features/records/infrastructure/media-ledger';
import { getFarmMember } from '@/app/lib/farm-auth';

export const runtime = 'edge';

const MAX_TOTAL_BYTES = 90 * 1024 * 1024;

export async function POST(request: Request) {
  let storageStarted = false;
  try {
    const form = await request.formData();
    const farmId = String(form.get('farmId') ?? '').trim();
    const itemId = String(form.get('itemId') ?? '').trim();
    const zoneId = String(form.get('zoneId') ?? '').trim();
    const rgb = form.get('rgbVideo');
    const thermal = form.get('thermalVideo');
    if (!farmId) return NextResponse.json({ error: '농장을 먼저 선택해 주세요.' }, { status: 422 });
    if (!zoneId) return NextResponse.json({ error: '영상을 촬영한 위치를 선택해 주세요.' }, { status: 422 });
    if (!(rgb instanceof File) || rgb.size === 0 || !rgb.type.startsWith('video/')) {
      return NextResponse.json({ error: '일반 영상 파일을 선택해 주세요.' }, { status: 422 });
    }
    const files = [
      { file: rgb, modality: 'RGB_VIDEO' },
      ...(thermal instanceof File && thermal.size > 0 ? [{ file: thermal, modality: 'THERMAL_VIDEO' }] : []),
    ];
    if (files.some(({ file }) => !file.type.startsWith('video/'))) {
      return NextResponse.json({ error: '영상 파일만 접수할 수 있습니다.' }, { status: 422 });
    }
    if (files.reduce((total, { file }) => total + file.size, 0) > MAX_TOTAL_BYTES) {
      return NextResponse.json({ error: '두 영상의 합계는 90MB 이하여야 합니다.' }, { status: 413 });
    }

    const result = await uploadSessionVideos(videoSessionRepository, videoStorage, mediaLedger, {
      farmId, itemId, zoneId, files,
      action: String(form.get('mediaAction') ?? ''), attempt: String(form.get('mediaAttempt') ?? ''),
      requestId: form.has('requestId') ? String(form.get('requestId')) : null,
      async uploadMember() {
        const member = await getFarmMember(request, farmId);
        return member?.permissions.uploadMedia ? member.id : null;
      },
    });
    if (result.kind === 'missing-farm') return NextResponse.json({ error: '등록된 농장을 찾을 수 없습니다.' }, { status: 422 });
    if (result.kind === 'forbidden') return NextResponse.json({ error: '이 농장의 촬영 자료를 접수할 권한이 없습니다.' }, { status: 403 });
    if (result.kind === 'invalid-item') return NextResponse.json({ error: '이 농장의 재배 품목이 아닙니다.' }, { status: 422 });
    if (result.kind === 'invalid-location') return NextResponse.json({ error: '이 농장에 등록된 촬영 위치가 아닙니다.' }, { status: 422 });

    if (result.kind === 'fenced') return NextResponse.json({ error: '접수되지 않았습니다. 파일 정리는 보류됩니다.', code: 'MEDIA_FENCED' }, { status: 400 });
    if (result.kind === 'unavailable') return NextResponse.json({ error: '접수 준비가 완료되지 않았습니다.', code: 'MEDIA_SCHEMA_UNAVAILABLE' }, { status: 503 });
    if (result.kind === 'new-only' || result.kind === 'choice') return NextResponse.json({ ...result, error: '같은 자료의 접수 기록을 확인해 주세요.' }, { status: 409 });
    if (result.kind === 'recovery-required') return NextResponse.json({
      code: 'MEDIA_RECOVERY_REQUIRED', error: '기존 탭에서 같은 계정과 파일로 접수를 확인하세요. 접수 번호가 없으면 다시 제출하지 말고 농장 관리자에게 기록 확인을 요청하세요.',
    }, { status: 409 });
    if (result.kind === 'conflict') return NextResponse.json({ error: '접수 번호와 영상 정보가 일치하지 않습니다.' }, { status: 409 });
    storageStarted = true;
    if (result.kind === 'unconfirmed') return pendingUploadResponse();
    return NextResponse.json({
      sessionId: result.sessionId,
      processingStatus: 'UPLOADED_AWAITING_FRAME_EXTRACTION',
      pairedModalities: result.pairedModalities,
      analysisScope: result.analysisScope,
      message: result.pairedModalities.length === 2
        ? '일반 영상과 열화상을 한 촬영 건으로 묶어 접수했습니다. 영상을 장면별로 나눌 예정입니다.'
        : '일반 영상을 접수했습니다. 과실과 잎을 살펴볼 수 있도록 장면별로 나눌 예정입니다.',
    }, { status: 201 });
  } catch (error) {
    if (storageStarted) return pendingUploadResponse();
    return NextResponse.json({ error: error instanceof Error ? error.message : '영상 접수에 실패했습니다.' }, { status: 400 });
  }
}

function pendingUploadResponse() {
  return NextResponse.json({
    error: '영상 접수 확인이 보류되었습니다. 다시 보내지 말고 해당 농장의 촬영 기록을 확인해 주세요.',
  }, { status: 400 });
}
