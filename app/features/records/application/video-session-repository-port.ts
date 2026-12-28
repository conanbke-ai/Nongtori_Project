export type CameraLocation = {
  id: string;
  house_id: string | null;
  bed_id: string | null;
  zone_id: string | null;
};

export type VideoLocation = { zone_id: string; bed_id: string; house_id: string };

export type VideoMetadata = {
  modality: string;
  originalName: string | null;
  sourceUri: string | null;
  durationMs: number | null;
  frameRate: number | null;
  frameCount: number | null;
};

export type VideoFile = {
  modality: string;
  file: Pick<File, 'name' | 'type' | 'stream'>;
};

export type VideoUpload = VideoFile & { id: string; key: string };

export interface VideoStoragePort {
  put(sessionId: string, asset: VideoUpload): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface VideoSessionRepositoryPort {
  initialize(): Promise<void>;
  listSessions(farmIds: string[]): Promise<Record<string, unknown>[]>;
  hasActiveFarm(farmId: string): Promise<boolean>;
  hasActiveItem(farmId: string, itemId: string): Promise<boolean>;
  findLocation(farmId: string, zoneId: string): Promise<VideoLocation | null>;
  findCamera(farmId: string, cameraId: string): Promise<CameraLocation | null>;
  registerSession(input: {
    sessionId: string;
    farmId: string;
    camera: CameraLocation | null;
    captureMode: string;
    sourceType: string;
    startedAt: string;
    now: string;
    videos: (VideoMetadata & { id: string })[];
  }): Promise<void>;
  saveUpload(input: {
    sessionId: string;
    farmId: string;
    itemId: string;
    location: VideoLocation;
    now: string;
    assets: VideoUpload[];
  }): Promise<void>;
}
