import { env } from 'cloudflare:workers';
import type { EvidenceStoragePort } from '../application/record-evidence-repository-port';

export const recordEvidenceStorage: EvidenceStoragePort = {
  async getFile(key) {
    const object = await env.FILES.get(key);
    if (!object?.body) return null;
    const headers = new Headers();
    object.writeHttpMetadata(headers);
    return { body: object.body, metadata: Array.from(headers.entries()) };
  },
};
