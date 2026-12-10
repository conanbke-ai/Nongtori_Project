import { NextResponse } from 'next/server';
import { operationHistoryRepository } from '@/app/features/records/infrastructure/operation-history-repository';
import { getAccessibleFarms } from '@/app/api/_lib/farm-access';

export const runtime = 'edge';

const sourceTypes = new Set(['VIDEO_IMPORT', 'PERSONAL_CAPTURE']);
const statuses = new Set(['REGISTERED', 'PROCESSING', 'COMPLETED', 'FAILED', 'UPLOADED_AWAITING_MODEL', 'UPLOADED_AWAITING_FRAME_EXTRACTION']);

export async function GET(request: Request) {
  await operationHistoryRepository.initialize();
  const url = new URL(request.url);
  const farms = await getAccessibleFarms(request);
  const farmId = url.searchParams.get('farmId')?.trim() ?? farms[0]?.id ?? '';
  if (!farms.some((farm) => farm.id === farmId)) {
    return NextResponse.json({ error: '조회할 수 없는 농장입니다.' }, { status: 403 });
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
    return NextResponse.json({ error: '검색 조건이 올바르지 않습니다.' }, { status: 400 });
  }
  if (from && to && from > to) {
    return NextResponse.json({ error: '조회 시작일은 종료일보다 늦을 수 없습니다.' }, { status: 400 });
  }
  if (itemId && !await operationHistoryRepository.hasActiveItem(farmId, itemId)) {
    return NextResponse.json({ error: '이 농장에 연결되지 않은 품목입니다.' }, { status: 400 });
  }

  const { rows, total } = await operationHistoryRepository.list({ farmId, itemId, from, to, sourceType, status, page, limit });
  return NextResponse.json({ rows, total, page, limit, pageCount: Math.ceil(total / limit) });
}
