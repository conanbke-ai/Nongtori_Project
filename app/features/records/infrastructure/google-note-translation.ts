import { env } from 'cloudflare:workers';
import type { NoteTranslationPort } from '../application/record-note-repository-port';

async function translateWithGoogle(contents: string[], targetLanguage: string) {
  const apiKey = (env as Cloudflare.Env).GOOGLE_TRANSLATE_API_KEY?.trim();
  if (!apiKey) return null;
  const response = await fetch('https://translation.googleapis.com/language/translate/v2', {
    method: 'POST',
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({ q: contents, target: targetLanguage, format: 'text' }),
  });
  if (!response.ok) throw new Error('TRANSLATION_PROVIDER_FAILED');
  const result = await response.json() as {
    data?: { translations?: Array<{ translatedText?: string; detectedSourceLanguage?: string; model?: string }> };
  };
  const translations = result.data?.translations ?? [];
  if (translations.length !== contents.length) throw new Error('TRANSLATION_RESULT_MISMATCH');
  const normalized = translations.map((translation) => ({
    content: translation.translatedText?.trim() ?? '',
    detectedSourceLanguage: translation.detectedSourceLanguage?.trim() || null,
    model: translation.model?.trim() || 'nmt',
  }));
  if (normalized.some((translation) => !translation.content)) throw new Error('TRANSLATION_RESULT_MISMATCH');
  return normalized;
}

export const googleNoteTranslation: NoteTranslationPort = { translate: translateWithGoogle };
