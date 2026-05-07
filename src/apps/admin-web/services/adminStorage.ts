/**
 * IndexedDB storage for prompt versions and image versions.
 * Uses a simple key-value approach with two object stores.
 */

import type { PromptVersion, ImageVersion } from '../types';

const DB_NAME = 'admin_asset_db';
const DB_VERSION = 1;
const PROMPT_STORE = 'prompt_versions';
const IMAGE_STORE = 'image_versions';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PROMPT_STORE)) {
        db.createObjectStore(PROMPT_STORE);
      }
      if (!db.objectStoreNames.contains(IMAGE_STORE)) {
        db.createObjectStore(IMAGE_STORE);
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  return dbPromise;
}

// ============================================================================
// Key helpers
// ============================================================================

function promptKey(
  projectId: string,
  assetId: string,
  promptSlot: string,
  version: number,
): string {
  return `${projectId}:${assetId}:${promptSlot}:v${version}`;
}

function promptPrefix(projectId: string, assetId: string, promptSlot: string): string {
  return `${projectId}:${assetId}:${promptSlot}:`;
}

function imageKey(
  projectId: string,
  assetId: string,
  promptSlot: string,
  promptVer: number,
  imgIdx: number,
): string {
  return `${projectId}:${assetId}:${promptSlot}:v${promptVer}.${imgIdx}`;
}

function imagePrefix(
  projectId: string,
  assetId: string,
  promptSlot: string,
  promptVer: number,
): string {
  return `${projectId}:${assetId}:${promptSlot}:v${promptVer}.`;
}

// ============================================================================
// Generic IDB helpers
// ============================================================================

async function getAllFromStore<T>(storeName: string, prefix: string): Promise<T[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const results: T[] = [];

    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) {
        resolve(results);
        return;
      }
      if (typeof cursor.key === 'string' && cursor.key.startsWith(prefix)) {
        results.push(cursor.value as T);
      }
      cursor.continue();
    };
    req.onerror = () => reject(req.error);
  });
}

async function putInStore<T>(storeName: string, key: string, value: T): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

// ============================================================================
// Public API — Prompt versions
// ============================================================================

export async function getPromptVersions(
  projectId: string,
  assetId: string,
  slot: string,
): Promise<PromptVersion[]> {
  const prefix = promptPrefix(projectId, assetId, slot);
  const items = await getAllFromStore<PromptVersion>(PROMPT_STORE, prefix);
  return items.sort((a, b) => a.version - b.version);
}

export async function getLatestPromptVersion(
  projectId: string,
  assetId: string,
  slot: string,
): Promise<number> {
  const versions = await getPromptVersions(projectId, assetId, slot);
  return versions.length > 0 ? versions[versions.length - 1].version : 0;
}

export async function savePromptVersion(
  projectId: string,
  assetId: string,
  slot: string,
  data: PromptVersion,
): Promise<void> {
  const key = promptKey(projectId, assetId, slot, data.version);
  await putInStore(PROMPT_STORE, key, data);
}

// ============================================================================
// Public API — Image versions
// ============================================================================

export async function getImageVersions(
  projectId: string,
  assetId: string,
  slot: string,
  promptVer: number,
): Promise<ImageVersion[]> {
  const prefix = imagePrefix(projectId, assetId, slot, promptVer);
  const items = await getAllFromStore<ImageVersion>(IMAGE_STORE, prefix);
  return items.sort((a, b) => a.imageIndex - b.imageIndex);
}

export async function getNextImageIndex(
  projectId: string,
  assetId: string,
  slot: string,
  promptVer: number,
): Promise<number> {
  const images = await getImageVersions(projectId, assetId, slot, promptVer);
  return images.length > 0 ? images[images.length - 1].imageIndex + 1 : 1;
}

export async function saveImageVersion(
  projectId: string,
  assetId: string,
  slot: string,
  data: ImageVersion,
): Promise<void> {
  const key = imageKey(projectId, assetId, slot, data.promptVersion, data.imageIndex);
  await putInStore(IMAGE_STORE, key, data);
}

/**
 * Get image counts for each prompt version of a given slot.
 */
export async function getImageCountsByPromptVersion(
  projectId: string,
  assetId: string,
  slot: string,
  promptVersions: number[],
): Promise<Record<number, number>> {
  const counts: Record<number, number> = {};
  for (const ver of promptVersions) {
    const imgs = await getImageVersions(projectId, assetId, slot, ver);
    counts[ver] = imgs.length;
  }
  return counts;
}
