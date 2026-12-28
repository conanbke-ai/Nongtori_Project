import { mediaKey } from '../domain/media-key';
import { historicalReceipt, saveMedia, type MediaLedger } from './media-upload';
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
  ledger: MediaLedger,
  input: { farmId: string; itemId: string; zoneId: string; files: VideoFile[]; requestId: string | null; action: string; attempt: string;
    uploadMember: () => Promise<string | null> },
) {
  await repository.initialize();
  if (!await repository.hasActiveFarm(input.farmId)) return { kind: 'missing-farm' } as const;
  const memberId = await input.uploadMember();
  if (!memberId) return { kind: 'forbidden' } as const;

  const { farmId, itemId, zoneId, files } = input;
  const validItem = !itemId || await repository.hasActiveItem(farmId, itemId);
  const location = validItem ? await repository.findLocation(farmId, zoneId) : null;
  const details = {
    pairedModalities: files.map(file => file.modality),
    analysisScope: ['FRUIT_RIPENESS_GRADE', 'MITE_RGB_SCREENING', ...(files.length === 2 ? ['MITE_THERMAL_PRIMARY'] : [])],
  };
  if (!location) {
    const receipt = await historicalReceipt(ledger, {
      ...input, memberId, operation: 'video', target: zoneId,
    }).catch(() => null);
    if (receipt) return { ...receipt, ...details };
    if (!validItem) return { kind: 'invalid-item' } as const;
    return { kind: 'invalid-location' } as const;
  }

  const sessionId = crypto.randomUUID();
  const now = new Date().toISOString();
  const assets = files.map(({ file, modality }) => ({
    id: crypto.randomUUID(), file, modality,
    key: mediaKey('video', sessionId, modality, resolveVideoExtension(file.name)),
  }));
  const result = await saveMedia(ledger, storage, {
    sessionId, farmId, memberId, operation: 'video', assets, requestId: input.requestId,
    fields: [itemId, location.house_id, location.bed_id, zoneId],
    action: input.action, attempt: input.attempt,
    commit: claim => repository.saveUpload({ claim, sessionId, farmId, itemId, location, now, assets }),
  });
  if (result.kind !== 'uploaded') return result;

  return { ...result, ...details } as const;
}
