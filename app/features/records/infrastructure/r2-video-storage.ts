import { env } from 'cloudflare:workers';
import type { VideoStoragePort } from '../application/video-session-repository-port';

export const videoStorage: VideoStoragePort = {
  async put(sessionId, asset) {
    const stored = await env.FILES.put(asset.key, asset.file.stream(), {
      onlyIf: new Headers({ 'If-None-Match': '*' }),
      httpMetadata: { contentType: asset.file.type },
      customMetadata: { captureSessionId: sessionId, modality: asset.modality, analysisScope: 'FRUIT_AND_MITE', originalName: asset.file.name },
    });
    if (stored === null) throw new Error('Video key already exists');
    if (!stored || stored.key !== asset.key || !stored.version?.trim()) throw new Error('Unconfirmed media write');
    return stored.version;
  },
};
