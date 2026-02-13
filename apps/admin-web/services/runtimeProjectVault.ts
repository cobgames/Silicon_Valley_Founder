import type { PgcSeriesContent } from '@/core/pgcContent';

interface RuntimeProjectRecord {
  projectId: string;
  content: PgcSeriesContent;
  updatedAt: number;
}

type RuntimeProjectMap = Record<string, RuntimeProjectRecord>;

const RUNTIME_PROJECT_VAULT_KEY = 'admin_runtime_projects_v1';

function canUseLocalStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function loadMap(): RuntimeProjectMap {
  if (!canUseLocalStorage()) return {};
  try {
    const raw = window.localStorage.getItem(RUNTIME_PROJECT_VAULT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as RuntimeProjectMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    console.warn('[RuntimeProjectVault] Failed to load:', error);
    return {};
  }
}

function saveMap(map: RuntimeProjectMap): void {
  if (!canUseLocalStorage()) return;
  try {
    window.localStorage.setItem(RUNTIME_PROJECT_VAULT_KEY, JSON.stringify(map));
  } catch (error) {
    console.warn('[RuntimeProjectVault] Failed to save:', error);
  }
}

export function listRuntimeProjectContents(): RuntimeProjectRecord[] {
  return Object.values(loadMap()).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function upsertRuntimeProjectContent(projectId: string, content: PgcSeriesContent): void {
  const map = loadMap();
  map[projectId] = {
    projectId,
    content,
    updatedAt: Date.now(),
  };
  saveMap(map);
}

export function removeRuntimeProjectContent(projectId: string): void {
  const map = loadMap();
  delete map[projectId];
  saveMap(map);
}
