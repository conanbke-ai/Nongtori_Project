import type { NoteTarget, StoredNoteScope } from '../domain/record-policy';

export type StoredNoteRow = {
  id: string;
  author_member_id: string | null;
  author_name_snapshot: string;
  author_role_snapshot: string;
  author_account_snapshot: string;
  language: string;
  content: string;
  translated_content: string | null;
  detected_source_language: string | null;
  translation_source_updated_at: string | null;
  [key: string]: unknown;
};

export type RecordFrame = {
  prediction_id: string;
  frame_id: string;
  frame_index: number;
  timestamp_ms: number;
  class_label: string;
  confidence: number | null;
  note_count: number;
  house_code: string | null;
  house_name: string | null;
  bed_code: string | null;
  bed_name: string | null;
  zone_code: string | null;
  zone_name: string | null;
  video_modality: string | null;
  location_source: string;
};

export type NoteTranslation = {
  content: string;
  detectedSourceLanguage: string | null;
  model: string;
};

export interface NoteTranslationPort {
  translate(contents: string[], targetLanguage: string): Promise<NoteTranslation[] | null>;
}

export type NewRecordNote = {
  id: string;
  farmId: string;
  target: NoteTarget;
  rootParentId: string | null;
  memberId: string;
  authorName: string;
  role: string;
  accountCode: string;
  language: string;
  content: string;
  now: string;
};

export interface RecordNoteRepositoryPort {
  initialize(): Promise<void>;
  findTarget(farmId: string, predictionId: string, sessionId: string): Promise<NoteTarget | null>;
  findNote(noteId: string, farmId: string, sessionId: string): Promise<StoredNoteScope | null>;
  listFrames(farmId: string, sessionId: string): Promise<RecordFrame[]>;
  listNotes(farmId: string, target: NoteTarget, targetLanguage: string): Promise<StoredNoteRow[]>;
  saveTranslations(notes: StoredNoteScope[], noteIds: string[], targetLanguage: string, translated: NoteTranslation[], now: string): Promise<boolean[]>;
  insertNote(note: NewRecordNote): Promise<void>;
  updateNote(noteId: string, farmId: string, memberId: string, content: string, language: string, now: string): Promise<void>;
  markDeleted(noteId: string, farmId: string, now: string): Promise<void>;
}
