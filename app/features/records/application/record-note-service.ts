import { detectSupportedLanguage } from '@/app/lib/detect-language';
import { belongsToTarget, type StoredNoteScope } from '../domain/record-policy';
import type { NoteTranslationPort, RecordNoteRepositoryPort } from './record-note-repository-port';

type NoteText = { content: string; languageHint: string; preferredLanguage: string };
type NoteAuthor = { memberId: string; authorName: string; role: string; accountCode: string };

export async function createRecordNoteService(repository: RecordNoteRepositoryPort) {
  await repository.initialize();
  return (farmId: string, predictionId: string, sessionId: string) =>
    loadRecordNotes(repository, farmId, predictionId, sessionId);
}

async function loadRecordNotes(
  repository: RecordNoteRepositoryPort,
  farmId: string,
  predictionId: string,
  sessionId: string,
) {
  const target = await repository.findTarget(farmId, predictionId, sessionId);
  if (!target) return null;

  const findNote = (noteId: string) => repository.findNote(noteId, farmId, target.capture_session_id);
  const matchesTarget = (note: StoredNoteScope | null): note is StoredNoteScope =>
    Boolean(note && note.status === 'ACTIVE' && belongsToTarget(note, target));

  return {
    target,
    async listFrames() {
      const frames = await repository.listFrames(farmId, sessionId);
      const messageCount = frames.reduce((sum, frame) => sum + Number(frame.note_count || 0), 0);
      return { frames, messageCount };
    },
    listNotes: (language: string) => repository.listNotes(farmId, target, language),

    async translateNotes(provider: NoteTranslationPort, noteIds: string[], targetLanguage: string) {
      const notes = (await Promise.all(noteIds.map(findNote))).filter(matchesTarget);
      if (notes.length !== noteIds.length || notes.reduce((sum, note) => sum + note.content.length, 0) > 6000) {
        return { kind: 'invalid-selection' } as const;
      }
      const translated = await provider.translate(notes.map((note) => note.content), targetLanguage);
      if (!translated) return { kind: 'unavailable' } as const;
      const saved = await repository.saveTranslations(notes, noteIds, targetLanguage, translated, new Date().toISOString());
      return {
        kind: 'success',
        translations: noteIds.flatMap((noteId, index) => saved[index] ? [{
          note_id: noteId,
          translated_content: translated[index].content,
          display_language: targetLanguage,
          detected_source_language: translated[index].detectedSourceLanguage,
          source_updated_at: notes[index].updated_at,
        }] : []),
      } as const;
    },

    async createNote(parentNoteId: string, author: NoteAuthor, text: NoteText) {
      const detected = detectSupportedLanguage(text.content, text.languageHint, text.preferredLanguage);
      let rootParentId: string | null = null;
      if (parentNoteId) {
        const parent = await findNote(parentNoteId);
        if (!matchesTarget(parent)) return null;
        rootParentId = parent.parent_note_id || parentNoteId;
      }
      const id = crypto.randomUUID();
      await repository.insertNote({
        id, farmId, target, rootParentId, ...author, language: detected.language,
        content: text.content, now: new Date().toISOString(),
      });
      return { id, rootParentId, detected };
    },

    async updateNote(noteId: string, memberId: string, text: NoteText) {
      const note = await findNote(noteId);
      if (!matchesTarget(note) || note.author_member_id !== memberId) return null;
      const detected = detectSupportedLanguage(text.content, text.languageHint, text.preferredLanguage);
      await repository.updateNote(noteId, farmId, memberId, text.content, detected.language, new Date().toISOString());
      return detected;
    },

    async deleteNote(noteId: string, memberId: string | null, manageMembers: boolean) {
      const note = await findNote(noteId);
      if (!matchesTarget(note) || (!manageMembers && note.author_member_id !== memberId)) return false;
      await repository.markDeleted(noteId, farmId, new Date().toISOString());
      return true;
    },
  };
}
