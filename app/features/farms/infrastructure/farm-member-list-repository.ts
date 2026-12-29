import { env } from 'cloudflare:workers';
import { ensureSchema } from '@/db';
import type { FarmMemberListRepositoryPort, FarmMemberRow } from '../application/farm-member-list-repository-port';

export const farmMemberListRepository: FarmMemberListRepositoryPort = {
  initialize: ensureSchema,
  async listActiveByFarmId(farmId) {
    const rows = await env.DB.prepare(`SELECT id, farm_id, email, display_name, phone, phone_verified_at,
      notifications_enabled, preferred_language, role, status, approved_at, created_at, updated_at
      FROM farm_members WHERE farm_id = ? AND status = 'ACTIVE'
      ORDER BY CASE role WHEN 'ADMIN' THEN 1 WHEN 'OWNER' THEN 2 ELSE 3 END,
        COALESCE(display_name, email), created_at`).bind(farmId).all<FarmMemberRow>();
    return rows.results;
  },
};
