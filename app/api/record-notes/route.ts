import { createRecordNoteService } from '@/app/features/records/application/record-note-service';
import { recordNoteRepository } from '@/app/features/records/infrastructure/record-note-repository';
import { googleNoteTranslation } from '@/app/features/records/infrastructure/google-note-translation';
import type { NoteTarget } from '@/app/features/records/domain/record-policy';
import { NextResponse } from 'next/server';
import {
  getFarmMember,
  publicMemberAccountCode,
  publicMemberName,
  publicSnapshotName,
} from '@/app/lib/farm-auth';

export const runtime = 'edge';

const languages = new Set(['ko', 'vi', 'th', 'zh-CN']);

function shortText(value: unknown, max: number) {
  const result = typeof value === 'string' ? value.trim() : '';
  if (result.length > max) throw new Error(`메모는 ${max}자 이내로 입력해 주세요.`);
  return result;
}

function publicTargetContext(target: NoteTarget) {
  if (typeof target.timestamp_ms !== 'number') return null;
  return {
    timestamp_ms: target.timestamp_ms,
    house_code: target.house_code ?? null,
    house_name: target.house_name ?? null,
    bed_code: target.bed_code ?? null,
    bed_name: target.bed_name ?? null,
    zone_code: target.zone_code ?? null,
    zone_name: target.zone_name ?? null,
    video_modality: target.video_modality ?? null,
    location_source: target.location_source ?? 'SESSION_DEFAULT',
  };
}

async function resolveNoteContext(
  loadRecordNotes: Awaited<ReturnType<typeof createRecordNoteService>>,
  request: Request,
  farmId: string,
  predictionId: string,
  sessionId: string,
) {
  const member = await getFarmMember(request, farmId);
  if (!member || (!member.permissions.viewHistory && !member.permissions.reviewAlerts)) return null;
  const notes = await loadRecordNotes(farmId, predictionId, sessionId);
  return notes ? { member, notes } : null;
}

function normalizedLanguage(value: string | null | undefined) {
  const normalized = value?.trim().toLowerCase();
  if (normalized === 'zh' || normalized === 'zh-cn') return 'zh-CN';
  if (normalized === 'ko' || normalized === 'vi' || normalized === 'th') return normalized;
  return null;
}

export async function GET(request: Request) {
  const loadRecordNotes = await createRecordNoteService(recordNoteRepository);
  const url = new URL(request.url);
  const farmId = url.searchParams.get('farmId')?.trim() ?? '';
  const predictionId = url.searchParams.get('predictionId')?.trim() ?? '';
  const sessionId = url.searchParams.get('sessionId')?.trim() ?? '';
  const mode = url.searchParams.get('mode')?.trim() ?? '';
  const targetLanguage = url.searchParams.get('language')?.trim() || 'ko';
  if (!farmId || (!predictionId && !sessionId)) {
    return NextResponse.json({ error: '메모를 확인할 판독 기록을 선택해 주세요.' }, { status: 400 });
  }
  if (!languages.has(targetLanguage)) {
    return NextResponse.json({ error: '지원하는 표시 언어를 선택해 주세요.' }, { status: 422 });
  }

  if (mode === 'frames') {
    if (!sessionId || predictionId) return NextResponse.json({ error: '영상 기록을 선택해 주세요.' }, { status: 422 });
    const context = await resolveNoteContext(loadRecordNotes, request, farmId, '', sessionId);
    if (!context) return NextResponse.json({ error: '이 영상의 확인 지점을 볼 권한이 없습니다.' }, { status: 403 });
    return NextResponse.json(await context.notes.listFrames());
  }

  const context = await resolveNoteContext(loadRecordNotes, request, farmId, predictionId, sessionId);
  if (!context) return NextResponse.json({ error: '이 판독 기록의 메모를 볼 권한이 없습니다.' }, { status: 403 });

  const rows = await context.notes.listNotes(targetLanguage);
  return NextResponse.json({
    targetContext: publicTargetContext(context.notes.target),
    rows: rows.map((row) => {
      const {
        author_member_id: authorMemberId,
        ...publicRow
      } = row;
      const accountCode = publicMemberAccountCode({
        id: authorMemberId,
        farmId,
        role: row.author_role_snapshot,
      });
      const translatedContent = typeof row.translated_content === 'string' && row.translated_content.trim()
        ? row.translated_content
        : null;
      const detectedSourceLanguage = normalizedLanguage(row.detected_source_language);
      const isOriginalLanguage = translatedContent
        ? detectedSourceLanguage === targetLanguage
        : row.language === targetLanguage;
      return {
        ...publicRow,
        author_name_snapshot: publicSnapshotName(row.author_name_snapshot, {
          accountCode,
          memberId: authorMemberId,
          farmId,
          role: row.author_role_snapshot,
        }),
        author_account_snapshot: accountCode,
        display_content: isOriginalLanguage ? row.content : translatedContent || row.content,
        display_language: translatedContent ? targetLanguage : row.language,
        translation_status: isOriginalLanguage ? 'original' : translatedContent ? 'translated' : 'unavailable',
        is_mine: Boolean(context.member.id && authorMemberId === context.member.id),
        can_edit: Boolean(context.member.id && authorMemberId === context.member.id),
        can_delete: context.member.permissions.manageMembers || Boolean(context.member.id && authorMemberId === context.member.id),
      };
    }),
  });
}

export async function POST(request: Request) {
  try {
    const loadRecordNotes = await createRecordNoteService(recordNoteRepository);
    const body = await request.json() as Record<string, unknown>;
    const action = shortText(body.action, 40);
    const farmId = shortText(body.farmId, 100);
    const predictionId = shortText(body.predictionId, 100);
    const sessionId = shortText(body.sessionId, 100);
    if (action === 'TRANSLATE_NOTES') {
      const targetLanguage = shortText(body.targetLanguage, 10);
      const noteIds = Array.isArray(body.noteIds)
        ? [...new Set(body.noteIds.map((value) => shortText(value, 100)).filter(Boolean))]
        : [];
      if (!farmId || (!predictionId && !sessionId) || !languages.has(targetLanguage)
        || !noteIds.length || noteIds.length > 20) {
        return NextResponse.json({ error: '번역할 의견을 확인해 주세요.' }, { status: 422 });
      }
      const context = await resolveNoteContext(loadRecordNotes, request, farmId, predictionId, sessionId);
      if (!context) {
        return NextResponse.json({ error: '이 기록의 의견을 볼 권한이 없습니다.' }, { status: 403 });
      }
      const result = await context.notes.translateNotes(googleNoteTranslation, noteIds, targetLanguage);
      if (result.kind === 'invalid-selection') {
        return NextResponse.json({ error: '같은 확인 지점의 의견만 번역할 수 있습니다.' }, { status: 422 });
      }
      if (result.kind === 'unavailable') {
        return NextResponse.json({
          error: '공용 번역 서비스가 아직 연결되지 않았습니다.',
          translationUnavailable: true,
        }, { status: 503 });
      }
      return NextResponse.json({ translations: result.translations });
    }
    const parentNoteId = shortText(body.parentNoteId, 100);
    const content = shortText(body.content, 600);
    const languageHint = shortText(body.languageHint ?? body.language, 10);
    if (!farmId || (!predictionId && !sessionId) || !content || (languageHint && !languages.has(languageHint))) {
      return NextResponse.json({ error: '메모 내용을 확인해 주세요.' }, { status: 422 });
    }
    const context = await resolveNoteContext(loadRecordNotes, request, farmId, predictionId, sessionId);
    if (!context?.member.id || !context.member.permissions.reviewAlerts) {
      return NextResponse.json({ error: '이 판독 기록에 메모를 남길 권한이 없습니다.' }, { status: 403 });
    }
    const created = await context.notes.createNote(parentNoteId, {
      memberId: context.member.id,
      authorName: publicMemberName(context.member),
      role: context.member.role,
      accountCode: publicMemberAccountCode(context.member),
    }, { content, languageHint, preferredLanguage: context.member.preferredLanguage });
    if (!created) return NextResponse.json({ error: '같은 확인 지점의 메모에만 답글을 남길 수 있습니다.' }, { status: 422 });
    const { id, rootParentId, detected } = created;
    return NextResponse.json({ id, parentNoteId: rootParentId, language: detected.language,
      detection_method: detected.method, detection_confidence: detected.confidence,
      message: '확인 지점에 공유 의견을 남겼습니다.' }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : '메모를 저장하지 못했습니다.' }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const loadRecordNotes = await createRecordNoteService(recordNoteRepository);
    const body = await request.json() as Record<string, unknown>;
    const farmId = shortText(body.farmId, 100);
    const predictionId = shortText(body.predictionId, 100);
    const sessionId = shortText(body.sessionId, 100);
    const noteId = shortText(body.noteId, 100);
    const content = shortText(body.content, 600);
    const languageHint = shortText(body.languageHint ?? body.language, 10);
    if (!farmId || (!predictionId && !sessionId) || !noteId || !content || (languageHint && !languages.has(languageHint))) {
      return NextResponse.json({ error: '수정할 메모 내용을 확인해 주세요.' }, { status: 422 });
    }
    const context = await resolveNoteContext(loadRecordNotes, request, farmId, predictionId, sessionId);
    if (!context?.member.id) return NextResponse.json({ error: '메모를 수정할 권한이 없습니다.' }, { status: 403 });
    const detected = await context.notes.updateNote(noteId, context.member.id, {
      content, languageHint, preferredLanguage: context.member.preferredLanguage,
    });
    if (!detected) {
      return NextResponse.json({ error: '본인이 작성한 같은 확인 지점의 메모만 수정할 수 있습니다.' }, { status: 403 });
    }
    return NextResponse.json({ language: detected.language, detection_method: detected.method,
      detection_confidence: detected.confidence, message: '공유 메모를 수정했습니다.' });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : '메모를 수정하지 못했습니다.' }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const loadRecordNotes = await createRecordNoteService(recordNoteRepository);
  const url = new URL(request.url);
  const farmId = url.searchParams.get('farmId')?.trim() ?? '';
  const predictionId = url.searchParams.get('predictionId')?.trim() ?? '';
  const sessionId = url.searchParams.get('sessionId')?.trim() ?? '';
  const noteId = url.searchParams.get('noteId')?.trim() ?? '';
  const context = await resolveNoteContext(loadRecordNotes, request, farmId, predictionId, sessionId);
  if (!context) return NextResponse.json({ error: '메모를 삭제할 권한이 없습니다.' }, { status: 403 });
  if (!await context.notes.deleteNote(noteId, context.member.id, context.member.permissions.manageMembers)) {
    return NextResponse.json({ error: '본인 또는 농장 관리 권한이 있는 사용자만 삭제할 수 있습니다.' }, { status: 403 });
  }
  return NextResponse.json({ message: '공유 메모를 삭제했습니다.' });
}
