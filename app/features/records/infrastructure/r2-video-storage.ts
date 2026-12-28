import { env } from 'cloudflare:workers';
import type { VideoStoragePort } from '../application/video-session-repository-port';

export const videoStorage: VideoStoragePort = {
  async put(sessionId, asset) {
    await env.FILES.put(asset.key, asset.file.stream(), {
      httpMetadata: { contentType: asset.file.type },
      customMetadata: { captureSessionId: sessionId, modality: asset.modality, analysisScope: 'FRUIT_AND_MITE', originalName: asset.file.name },
    });
  },
  delete: (key) => env.FILES.delete(key),
};
