import type { VideoFile, VideoMetadata, VideoSessionRepositoryPort, VideoStoragePort } from './video-session-repository-port';

type VideoAccess = {
  farmId: string;
  canUpload: () => Promise<boolean>;
};

async function checkVideoAccess(repository: VideoSessionRepositoryPort, access: VideoAccess) {
  await repository.initialize();
  if (!await repository.hasActiveFarm(access.farmId)) return { kind: 'missing-farm' } as const;
  if (!await access.canUpload()) return { kind: 'forbidden' } as const;
  return null;
}

export async function listVideoSessions(repository: VideoSessionRepositoryPort, listFarmIds: () => Promise<string[]>) {
  await repository.initialize();
  const farmIds = await listFarmIds();
  return farmIds.length ? repository.listSessions(farmIds) : [];
}

export async function registerVideoSession(
  repository: VideoSessionRepositoryPort,
  input: VideoAccess & {
    cameraId: string;
    sourceType: string;
    readStartedAt: () => string;
    readVideos: () => VideoMetadata[];
  },
) {
  const denied = await checkVideoAccess(repository, input);
  if (denied) return denied;

  const { farmId, cameraId, sourceType } = input;
  const camera = cameraId ? await repository.findCamera(farmId, cameraId) : null;
  if (cameraId && !camera) return { kind: 'invalid-camera' } as const;

  const now = new Date().toISOString();
  const startedAt = input.readStartedAt() || now;
  const sessionId = crypto.randomUUID();
  const captureMode = sourceType === 'PERSONAL_CAPTURE' ? 'SINGLE_CAPTURE' : 'VIDEO';
  const videos = input.readVideos().map((video) => ({ ...video, id: crypto.randomUUID() }));
  await repository.registerSession({ sessionId, farmId, camera, captureMode, sourceType, startedAt, now, videos });
  return { kind: 'registered', sessionId } as const;
}

function resolveVideoExtension(name: string) {
  return name.toLowerCase().match(/\.([a-z0-9]{1,8})$/)?.[1] ?? 'mp4';
}

export async function uploadSessionVideos(
  repository: VideoSessionRepositoryPort,
  storage: VideoStoragePort,
  input: VideoAccess & { itemId: string; zoneId: string; files: VideoFile[] },
) {
  const denied = await checkVideoAccess(repository, input);
  if (denied) return denied;

  const { farmId, itemId, zoneId, files } = input;
  if (itemId && !await repository.hasActiveItem(farmId, itemId)) return { kind: 'invalid-item' } as const;
  const location = await repository.findLocation(farmId, zoneId);
  if (!location) return { kind: 'invalid-location' } as const;

  const sessionId = crypto.randomUUID();
  const now = new Date().toISOString();
  const assets = files.map(({ file, modality }) => ({
    id: crypto.randomUUID(), file, modality,
    key: `video-import/${farmId}/${sessionId}/${modality}-${crypto.randomUUID()}.${resolveVideoExtension(file.name)}`,
  }));
  async function removeUploadedFiles() {
    await Promise.all(assets.map(({ key }) => storage.delete(key).catch(() => undefined)));
  }

  try {
    // Finish every put before cleanup so a delayed sibling cannot recreate an orphan.
    const uploads = await Promise.allSettled(assets.map(async (asset) => storage.put(sessionId, asset)));
    const failedUpload = uploads.find((upload) => upload.status === 'rejected');
    if (failedUpload?.status === 'rejected') throw failedUpload.reason;
    await repository.saveUpload({ sessionId, farmId, itemId, location, now, assets });
  } catch (error) {
    await removeUploadedFiles();
    throw error;
  }

  return {
    kind: 'uploaded',
    removeUploadedFiles,
    sessionId,
    pairedModalities: assets.map((asset) => asset.modality),
    analysisScope: ['FRUIT_RIPENESS_GRADE', 'MITE_RGB_SCREENING', ...(assets.length === 2 ? ['MITE_THERMAL_PRIMARY'] : [])],
  } as const;
}
