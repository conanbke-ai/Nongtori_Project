import { createRecordEvidenceService } from '@/app/features/records/application/record-evidence-service';
import { recordEvidenceRepository } from '@/app/features/records/infrastructure/record-evidence-repository';
import { recordEvidenceStorage } from '@/app/features/records/infrastructure/r2-record-evidence-storage';
import { NextResponse } from 'next/server';
import { getFarmMember } from '@/app/lib/farm-auth';

export const runtime = 'edge';

export async function GET(request: Request) {
  const loadRecordEvidence = await createRecordEvidenceService(recordEvidenceRepository, recordEvidenceStorage);
  const url = new URL(request.url);
  const farmId = url.searchParams.get('farmId')?.trim() ?? '';
  const predictionId = url.searchParams.get('predictionId')?.trim() ?? '';
  const sessionId = url.searchParams.get('sessionId')?.trim() ?? '';
  const modality = url.searchParams.get('modality') === 'thermal' ? 'LEAF_THERMAL' : 'LEAF_RGB';
  if (!farmId || (!predictionId && !sessionId)) {
    return NextResponse.json({ error: '확인할 사진 기록을 선택해 주세요.' }, { status: 400 });
  }
  const member = await getFarmMember(request, farmId);
  if (!member || (!member.permissions.viewHistory && !member.permissions.reviewAlerts)) {
    return NextResponse.json({ error: '이 사진을 볼 권한이 없습니다.' }, { status: 403 });
  }

  const result = await loadRecordEvidence({ farmId, predictionId, sessionId, modality });
  if (result.kind === 'missing-record') return NextResponse.json({ error: '표시할 사진이 없습니다.' }, { status: 404 });
  if (result.kind === 'missing-file') return NextResponse.json({ error: '사진 파일을 찾지 못했습니다.' }, { status: 404 });
  const headers = new Headers(result.file.metadata);
  headers.set('content-type', result.contentType?.startsWith('image/') ? result.contentType : 'image/jpeg');
  headers.set('cache-control', 'private, no-store');
  headers.set('content-disposition', 'inline');
  headers.set('x-content-type-options', 'nosniff');
  return new Response(result.file.body, { headers });
}
