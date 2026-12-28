import { videoSessionRepository } from '@/app/features/records/infrastructure/video-session-repository';
import { listVideoSessions, registerVideoSession } from '@/app/features/records/application/video-session-service';
import { NextResponse } from 'next/server';
import { hasFarmPermission } from '@/app/lib/farm-auth';
import { listAccessibleFarms } from '@/app/api/_lib/farm-access';

export const runtime = 'edge';

const SOURCE_TYPES = new Set(['ROBOT', 'PERSONAL_CAPTURE', 'VIDEO_IMPORT']);
const MODALITIES = new Set(['RGB_VIDEO', 'THERMAL_VIDEO', 'DUAL_SENSOR_VIDEO']);

function limitedText(value: unknown, name: string, required = false) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (required && !text) throw new Error(`${name} 값이 필요합니다.`);
  if (text.length > 240) throw new Error(`${name} 값이 너무 깁니다.`);
  return text;
}

export async function GET(request: Request) {
  const sessions = await listVideoSessions(videoSessionRepository, async () => {
    const farms = await listAccessibleFarms(request);
    return farms.map((farm) => farm.id);
  });
  return NextResponse.json({ sessions });
}

function readVideos(value: unknown) {
  const videos = Array.isArray(value) ? value : [];
  return videos.map((item) => {
    const video = item as Record<string, unknown>;
    const modality = limitedText(video.modality, '영상 종류', true);
    if (!MODALITIES.has(modality)) throw new Error('지원하지 않는 영상 종류입니다.');
    return {
      modality,
      originalName: limitedText(video.originalName, '파일명') || null,
      sourceUri: limitedText(video.sourceUri, '원본 경로') || null,
      durationMs: Number.isFinite(Number(video.durationMs)) ? Number(video.durationMs) : null,
      frameRate: Number.isFinite(Number(video.frameRate)) ? Number(video.frameRate) : null,
      frameCount: Number.isInteger(Number(video.frameCount)) ? Number(video.frameCount) : null,
    };
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const farmId = limitedText(body.farmId, '농가', true);
    const cameraId = limitedText(body.cameraId, '카메라');
    const sourceType = limitedText(body.sourceType, '수집 방식', true);
    if (!SOURCE_TYPES.has(sourceType)) throw new Error('지원하지 않는 수집 방식입니다.');
    if (sourceType === 'ROBOT' && !cameraId) throw new Error('로봇 세션에는 등록된 카메라가 필요합니다.');

    const result = await registerVideoSession(videoSessionRepository, {
      farmId, cameraId, sourceType,
      canUpload: () => hasFarmPermission(request, farmId, 'uploadMedia'),
      // Camera and permission failures take precedence over invalid metadata.
      readStartedAt() {
        const value = limitedText(body.startedAt, '촬영 시각');
        return value ? new Date(value).toISOString() : '';
      },
      readVideos: () => readVideos(body.videos),
    });
    if (result.kind === 'missing-farm') return NextResponse.json({ error: '활성 농가를 찾을 수 없습니다.' }, { status: 404 });
    if (result.kind === 'forbidden') return NextResponse.json({ error: '이 농장의 촬영 자료를 접수할 권한이 없습니다.' }, { status: 403 });
    if (result.kind === 'invalid-camera') return NextResponse.json({ error: '이 농가에 연결된 카메라가 아닙니다.' }, { status: 422 });

    return NextResponse.json({
      sessionId: result.sessionId,
      processingStatus: 'REGISTERED',
      message: '세션과 내부 식별값을 자동 생성했습니다. 사용자가 프레임 번호나 페어링 ID를 입력할 필요가 없습니다.',
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : '영상 세션 생성에 실패했습니다.' }, { status: 400 });
  }
}
