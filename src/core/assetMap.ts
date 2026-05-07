export type AssetMapSlot = 'image' | 'avatar' | 'portrait' | 'background';

export type AssetMapSource = 'generated' | 'final' | 'local';

export interface AssetMapEntry {
  projectId: string;
  assetId: string;
  slot: AssetMapSlot;
  source: AssetMapSource;
  promptVersion?: number;
  imageIndex?: number;
  imageBase64?: string;
  generatedPath?: string;
  generatedAbsolutePath?: string;
  mimeType?: string;
  finalPath?: string;
  finalAbsolutePath?: string;
  finalBase64?: string;
  finalWidth?: number;
  finalHeight?: number;
  finalFormat?: 'png' | 'webp' | 'jpg';
  finalizedAt?: number;
  localPath?: string;
  localBase64?: string;
  updatedAt: number;
}

type AssetMapStore = Record<string, AssetMapEntry>;
type SnapshotAssetMapStore = Record<string, AssetMapEntry>;

const ASSET_MAP_STORAGE_KEY = 'admin_asset_map_v1';
const snapshotAssetMapStore: SnapshotAssetMapStore = {};

function canUseLocalStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function mapKey(projectId: string, assetId: string, slot: AssetMapSlot): string {
  return `${projectId}:${assetId}:${slot}`;
}

function sanitizeEntryForPersist(entry: AssetMapEntry): AssetMapEntry {
  const next: AssetMapEntry = { ...entry };
  // Prefer persisted file paths over base64 blobs to avoid localStorage quota overrun.
  if (next.generatedPath || next.generatedAbsolutePath) delete next.imageBase64;
  if (next.finalPath || next.finalAbsolutePath) delete next.finalBase64;
  if (next.localPath) delete next.localBase64;
  return next;
}

function stripAllBase64(store: AssetMapStore): AssetMapStore {
  const next: AssetMapStore = {};
  Object.entries(store).forEach(([key, value]) => {
    const entry: AssetMapEntry = { ...value };
    delete entry.imageBase64;
    delete entry.finalBase64;
    delete entry.localBase64;
    next[key] = entry;
  });
  return next;
}

function sanitizeStoreForPersist(store: AssetMapStore): AssetMapStore {
  const next: AssetMapStore = {};
  Object.entries(store).forEach(([key, value]) => {
    next[key] = sanitizeEntryForPersist(value);
  });
  return next;
}

function loadStore(): AssetMapStore {
  if (!canUseLocalStorage()) return {};
  try {
    const raw = window.localStorage.getItem(ASSET_MAP_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as AssetMapStore;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    console.warn('[AssetMap] Failed to load map store:', error);
    return {};
  }
}

function saveStore(store: AssetMapStore): boolean {
  if (!canUseLocalStorage()) return true;
  const sanitized = sanitizeStoreForPersist(store);
  try {
    window.localStorage.setItem(ASSET_MAP_STORAGE_KEY, JSON.stringify(sanitized));
    return true;
  } catch (error) {
    console.warn('[AssetMap] Failed to save map store, retry without base64 blobs:', error);
  }
  try {
    const stripped = stripAllBase64(sanitized);
    window.localStorage.setItem(ASSET_MAP_STORAGE_KEY, JSON.stringify(stripped));
    return true;
  } catch (error) {
    console.warn('[AssetMap] Failed to save map store after fallback:', error);
    return false;
  }
}

export function getAssetMap(
  projectId: string,
  assetId: string,
  slot: AssetMapSlot,
): AssetMapEntry | null {
  const key = mapKey(projectId, assetId, slot);
  const localStore = loadStore();
  const localEntry = localStore[key];
  const snapshotEntry = snapshotAssetMapStore[key];
  if (!localEntry) return snapshotEntry ?? null;
  if (!snapshotEntry) return localEntry;
  return snapshotEntry.updatedAt > localEntry.updatedAt ? snapshotEntry : localEntry;
}

export function listProjectAssetMaps(projectId: string): AssetMapEntry[] {
  return Object.values(loadStore())
    .filter((item) => item.projectId === projectId)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function setGeneratedAssetMap(input: {
  projectId: string;
  assetId: string;
  slot: AssetMapSlot;
  promptVersion: number;
  imageIndex: number;
  imageBase64: string;
  generatedPath?: string;
  generatedAbsolutePath?: string;
  mimeType?: string;
}): AssetMapEntry {
  const key = mapKey(input.projectId, input.assetId, input.slot);
  const store = loadStore();
  const entry: AssetMapEntry = {
    projectId: input.projectId,
    assetId: input.assetId,
    slot: input.slot,
    source: 'generated',
    promptVersion: input.promptVersion,
    imageIndex: input.imageIndex,
    imageBase64: input.imageBase64,
    generatedPath: input.generatedPath,
    generatedAbsolutePath: input.generatedAbsolutePath,
    mimeType: input.mimeType || 'image/png',
    updatedAt: Date.now(),
  };
  store[key] = entry;
  snapshotAssetMapStore[key] = entry;
  saveStore(store);
  return entry;
}

export function setFinalAssetMap(input: {
  projectId: string;
  assetId: string;
  slot: AssetMapSlot;
  promptVersion: number;
  imageIndex: number;
  finalPath: string;
  finalAbsolutePath?: string;
  finalBase64?: string;
  mimeType?: string;
  finalWidth?: number;
  finalHeight?: number;
  finalFormat?: 'png' | 'webp' | 'jpg';
}): AssetMapEntry {
  const validation = validateAssetLocalPath(input.finalPath);
  if (!validation.valid) {
    throw new Error(validation.reason || 'Invalid final asset path');
  }
  const key = mapKey(input.projectId, input.assetId, input.slot);
  const store = loadStore();
  const entry: AssetMapEntry = {
    projectId: input.projectId,
    assetId: input.assetId,
    slot: input.slot,
    source: 'final',
    promptVersion: input.promptVersion,
    imageIndex: input.imageIndex,
    finalPath: input.finalPath,
    finalAbsolutePath: input.finalAbsolutePath,
    finalBase64: input.finalBase64,
    mimeType: input.mimeType || 'image/png',
    finalWidth: input.finalWidth,
    finalHeight: input.finalHeight,
    finalFormat: input.finalFormat || 'png',
    finalizedAt: Date.now(),
    updatedAt: Date.now(),
  };
  store[key] = entry;
  snapshotAssetMapStore[key] = entry;
  saveStore(store);
  return entry;
}

export function setLocalAssetMap(input: {
  projectId: string;
  assetId: string;
  slot: AssetMapSlot;
  localPath: string;
  localBase64?: string;
  mimeType?: string;
}): AssetMapEntry {
  const validation = validateAssetLocalPath(input.localPath);
  if (!validation.valid) {
    throw new Error(validation.reason || 'Invalid local asset path');
  }
  const key = mapKey(input.projectId, input.assetId, input.slot);
  const store = loadStore();
  const entry: AssetMapEntry = {
    projectId: input.projectId,
    assetId: input.assetId,
    slot: input.slot,
    source: 'local',
    localPath: input.localPath.trim(),
    localBase64: input.localBase64,
    mimeType: input.mimeType || 'image/png',
    updatedAt: Date.now(),
  };
  store[key] = entry;
  snapshotAssetMapStore[key] = entry;
  saveStore(store);
  return entry;
}

export function clearAssetMap(projectId: string, assetId: string, slot: AssetMapSlot): void {
  const key = mapKey(projectId, assetId, slot);
  const store = loadStore();
  delete store[key];
  delete snapshotAssetMapStore[key];
  saveStore(store);
}

export function getAssetMapImageSrc(
  projectId: string,
  assetId: string,
  slot: AssetMapSlot,
): string | null {
  const entry = getAssetMap(projectId, assetId, slot);
  if (!entry) return null;
  if (entry.source === 'final') {
    if (entry.finalBase64) {
      return `data:${entry.mimeType || 'image/png'};base64,${entry.finalBase64}`;
    }
    return entry.finalPath || null;
  }
  if (entry.source === 'local') {
    if (entry.localBase64) {
      return `data:${entry.mimeType || 'image/png'};base64,${entry.localBase64}`;
    }
    return entry.localPath || null;
  }
  if (entry.source === 'generated' && entry.imageBase64) {
    return `data:${entry.mimeType || 'image/png'};base64,${entry.imageBase64}`;
  }
  if (entry.source === 'generated') {
    return entry.generatedPath || null;
  }
  return null;
}

// Allow dots in filenames (e.g. v1.1) while still restricting to /Assets and image extensions.
const LOCAL_PATH_REGEX = /^\/Assets\/[A-Za-z0-9/_.-]+\.(png|jpg|jpeg|webp|svg)$/i;

export function validateAssetLocalPath(path: string): { valid: boolean; reason?: string } {
  const normalized = String(path || '').trim();
  if (!normalized) {
    return { valid: false, reason: '路径不能为空。' };
  }
  if (!LOCAL_PATH_REGEX.test(normalized)) {
    return {
      valid: false,
      reason: '路径需符合 /Assets/... 且后缀为 png/jpg/jpeg/webp/svg。',
    };
  }
  return { valid: true };
}

export function buildCanonicalAssetPath(
  projectId: string,
  assetId: string,
  slot: AssetMapSlot,
  filename?: string,
): string {
  const extMatch = String(filename || '')
    .toLowerCase()
    .match(/\.(png|jpg|jpeg|webp|svg)$/);
  const ext = extMatch?.[1] || 'png';
  const safeProjectId = projectId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeAssetId = assetId.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `/Assets/studio-imports/${safeProjectId}/${safeAssetId}/${slot}.${ext}`;
}

export function buildFinalAssetPath(
  projectId: string,
  assetId: string,
  slot: AssetMapSlot,
  format: 'png' | 'webp' | 'jpg',
): string {
  const safeProjectId = projectId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeAssetId = assetId.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `/Assets/generated/${safeProjectId}/${safeAssetId}/${slot}_final.${format}`;
}

export function replaceProjectAssetMaps(projectId: string, entries: AssetMapEntry[]): void {
  const store = loadStore();
  const next: AssetMapStore = {};
  for (const [key, value] of Object.entries(store)) {
    if (value.projectId !== projectId) next[key] = value;
  }
  for (const entry of entries) {
    const merged: AssetMapEntry = {
      ...entry,
      projectId,
      updatedAt: entry.updatedAt || Date.now(),
    };
    next[mapKey(projectId, merged.assetId, merged.slot)] = merged;
  }
  saveStore(next);
}

export function replaceSnapshotAssetMaps(projectId: string, entries: AssetMapEntry[]): void {
  Object.keys(snapshotAssetMapStore).forEach((key) => {
    if (key.startsWith(`${projectId}:`)) {
      delete snapshotAssetMapStore[key];
    }
  });
  entries.forEach((entry) => {
    if (entry.projectId !== projectId) return;
    snapshotAssetMapStore[mapKey(projectId, entry.assetId, entry.slot)] = {
      ...entry,
      projectId,
    };
  });
}
