import { env } from 'cloudflare:workers';
import type { AccessibleFarm, FarmAccessRepositoryPort } from '../application/farm-access-repository-port';

export const farmAccessRepository: FarmAccessRepositoryPort = {
  async listByIdentity(identity) {
    return (await env.DB.prepare(`SELECT DISTINCT f.id, f.name, f.timezone
      FROM farms f JOIN farm_members fm ON fm.farm_id = f.id
      WHERE f.status = 'ACTIVE' AND fm.status = 'ACTIVE'
        AND ((fm.identity_provider = 'SITES'
          AND (fm.identity_subject = ? OR fm.identity_subject = fm.farm_id || ':' || ?))
          OR (fm.email IS NOT NULL AND lower(fm.email) = ?))
      ORDER BY f.name`)
      .bind(identity.userId || null, identity.userId || null, identity.email || null).all<AccessibleFarm>()).results;
  },
};
