import { loadNotificationInbox } from '@/app/features/notifications/application/notification-inbox-service';
import { notificationInboxRepository } from '@/app/features/notifications/infrastructure/notification-inbox-repository';
import { NextResponse } from 'next/server';
import { ensureSchema } from '@/db';
import { ensureNotificationRuntime } from '@/db/notification-runtime';
import { getFarmMember } from '@/app/lib/farm-auth';

export const runtime = 'edge';

async function context(request: Request, farmId: string): Promise<{ error: NextResponse } | { memberId: string }> {
  await ensureSchema();
  await ensureNotificationRuntime();
  if (!farmId) return { error: NextResponse.json({ error: '농장을 선택해 주세요.' }, { status: 422 }) };
  const member = await getFarmMember(request, farmId);
  if (!member?.permissions.viewHistory) {
    return { error: NextResponse.json({ error: '이 농장의 알림을 볼 권한이 없습니다.' }, { status: 403 }) };
  }
  if (!member.id) return { error: NextResponse.json({ rows: [], unreadCount: 0 }) };
  return { memberId: member.id };
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const farmId = url.searchParams.get('farmId')?.trim() ?? '';
    const requestedLimit = Number(url.searchParams.get('limit') ?? '30');
    const limit = Number.isFinite(requestedLimit) ? Math.max(1, Math.min(50, Math.floor(requestedLimit))) : 30;
    const resolved = await context(request, farmId);
    if ('error' in resolved) return resolved.error;

    return NextResponse.json(await loadNotificationInbox(notificationInboxRepository, resolved.memberId, farmId, limit));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : '알림을 불러오지 못했습니다.' }, { status: 400 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { farmId?: string; action?: string; notificationId?: string };
    const farmId = body.farmId?.trim() ?? '';
    const resolved = await context(request, farmId);
    if ('error' in resolved) return resolved.error;
    const now = new Date().toISOString();

    if (body.action === 'READ_ALL') {
      await notificationInboxRepository.readAll(resolved.memberId, farmId, now);
      return NextResponse.json({ ok: true });
    }

    const notificationId = body.notificationId?.trim() ?? '';
    if (!notificationId) return NextResponse.json({ error: '알림을 선택해 주세요.' }, { status: 422 });
    if (body.action === 'READ') {
      await notificationInboxRepository.read(resolved.memberId, farmId, notificationId, now);
      return NextResponse.json({ ok: true });
    }
    if (body.action === 'DISMISS') {
      await notificationInboxRepository.dismiss(resolved.memberId, farmId, notificationId, now);
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: '알림 작업을 다시 선택해 주세요.' }, { status: 422 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : '알림 상태를 변경하지 못했습니다.' }, { status: 400 });
  }
}
