import { env } from 'cloudflare:workers';
import { ensureSchema } from '@/db';
import type { FarmChatMessageRow, FarmChatRepositoryPort } from '../application/farm-chat-repository-port';

export const farmChatRepository: FarmChatRepositoryPort = {
  initialize: ensureSchema,

  async listRecentActive(farmId, limit) {
    const rows = await env.DB.prepare(`SELECT * FROM (
        SELECT id, farm_id, author_member_id, author_name_snapshot, author_role_snapshot,
          author_account_snapshot, language, content, status, created_at, updated_at
        FROM farm_chat_messages
        WHERE farm_id = ? AND status = 'ACTIVE'
        ORDER BY created_at DESC, id DESC
        LIMIT ?
      ) recent
      ORDER BY created_at ASC, id ASC`)
      .bind(farmId, limit).all<FarmChatMessageRow>();
    return rows.results;
  },
};
