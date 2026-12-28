import { NextResponse } from 'next/server';
import { loadOperationHistory, type OperationHistoryInput } from '@/app/features/records/application/operation-history-service';
import { operationHistoryRepository } from '@/app/features/records/infrastructure/operation-history-repository';
import { listAccessibleFarms } from '@/app/api/_lib/farm-access';

export const runtime = 'edge';

const sourceTypes = new Set(['VIDEO_IMPORT', 'PERSONAL_CAPTURE']);
const statuses = new Set(['REGISTERED', 'PROCESSING', 'COMPLETED', 'FAILED', 'UPLOADED_AWAITING_MODEL', 'UPLOADED_AWAITING_FRAME_EXTRACTION']);

async function readQuery(request: Request): Promise<OperationHistoryInput> {
  const url = new URL(request.url);
  const farms = await listAccessibleFarms(request);
  const farmId = url.searchParams.get('farmId')?.trim() ?? farms[0]?.id ?? '';
  if (!farms.some((farm) => farm.id === farmId)) {
    return { kind: 'forbidden' };
  }

  const itemId = url.searchParams.get('itemId')?.trim() ?? '';
  const from = url.searchParams.get('from')?.trim() ?? '';
  const to = url.searchParams.get('to')?.trim() ?? '';
  const sourceType = url.searchParams.get('sourceType')?.trim() ?? '';
  const status = url.searchParams.get('status')?.trim() ?? '';
  const page = Math.max(1, Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1);
  const limit = Math.min(100, Math.max(10, Number.parseInt(url.searchParams.get('limit') ?? '30', 10) || 30));

  if ((from && !/^\d{4}-\d{2}-\d{2}$/.test(from)) || (to && !/^\d{4}-\d{2}-\d{2}$/.test(to))
    || (sourceType && !sourceTypes.has(sourceType)) || (status && !statuses.has(status))) {
    return { kind: 'invalid-filter' };
  }
  if (from && to && from > to) {
    return { kind: 'invalid-range' };
  }
  return { kind: 'ready', query: { farmId, itemId, from, to, sourceType, status, page, limit } };
}

export async function GET(request: Request) {
  const result = await loadOperationHistory(operationHistoryRepository, () => readQuery(request));
  switch (result.kind) {
    case 'forbidden':
      return NextResponse.json({ error: '조회할 수 없는 농장입니다.' }, { status: 403 });
    case 'invalid-filter':
      return NextResponse.json({ error: '검색 조건이 올바르지 않습니다.' }, { status: 400 });
    case 'invalid-range':
      return NextResponse.json({ error: '조회 시작일은 종료일보다 늦을 수 없습니다.' }, { status: 400 });
    case 'inactive-item':
      return NextResponse.json({ error: '이 농장에 연결되지 않은 품목입니다.' }, { status: 400 });
    case 'success':
      return NextResponse.json(result.history);
  }
}
