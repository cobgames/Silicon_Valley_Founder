import type { PgcSeriesContent } from '@core/pgcContent';
import type { PublishGateReport } from './publishGate';
import type { AssetMapEntry } from '@core/assetMap';

export interface PublishSnapshot {
  id: string;
  projectId: string;
  projectTitle: string;
  createdAt: number;
  gateReport: PublishGateReport;
  content: PgcSeriesContent;
  assetMaps?: AssetMapEntry[];
  modelSettings?: Record<string, unknown>;
}

export interface PublishSnapshotExportPayload {
  schemaVersion: '1.0';
  exportedAt: number;
  source: 'admin-web';
  snapshots: PublishSnapshot[];
}

export interface ImportPublishSnapshotsResult {
  imported: number;
  skipped: number;
}

interface CreatePublishSnapshotInput {
  projectId: string;
  projectTitle: string;
  gateReport: PublishGateReport;
  content: PgcSeriesContent;
  assetMaps?: AssetMapEntry[];
  modelSettings?: Record<string, unknown>;
}

const SNAPSHOT_STORAGE_KEY = 'admin_publish_snapshots_v1';
const MAX_SNAPSHOTS = 50;

function canUseLocalStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function loadSnapshots(): PublishSnapshot[] {
  if (!canUseLocalStorage()) return [];
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PublishSnapshot[];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn('[PublishSnapshot] Failed to load snapshots:', error);
    return [];
  }
}

function saveSnapshots(snapshots: PublishSnapshot[]): void {
  if (!canUseLocalStorage()) return;
  try {
    window.localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshots));
  } catch (error) {
    console.warn('[PublishSnapshot] Failed to save snapshots:', error);
  }
}

export function listPublishSnapshots(projectId?: string): PublishSnapshot[] {
  const snapshots = loadSnapshots().sort((a, b) => b.createdAt - a.createdAt);
  if (!projectId) return snapshots;
  return snapshots.filter((item) => item.projectId === projectId);
}

export function createPublishSnapshot(input: CreatePublishSnapshotInput): PublishSnapshot {
  const snapshot: PublishSnapshot = {
    id: `pub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    projectId: input.projectId,
    projectTitle: input.projectTitle,
    createdAt: Date.now(),
    gateReport: clone(input.gateReport),
    content: clone(input.content),
    assetMaps: input.assetMaps ? clone(input.assetMaps) : undefined,
    modelSettings: input.modelSettings ? clone(input.modelSettings) : undefined,
  };

  const snapshots = loadSnapshots();
  const nextSnapshots = [snapshot, ...snapshots].slice(0, MAX_SNAPSHOTS);
  saveSnapshots(nextSnapshots);
  return snapshot;
}

export function getPublishSnapshot(snapshotId: string): PublishSnapshot | null {
  const snapshots = loadSnapshots();
  return snapshots.find((item) => item.id === snapshotId) ?? null;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isValidSnapshot(value: unknown): value is PublishSnapshot {
  if (!isObject(value)) return false;
  const candidate = value as Partial<PublishSnapshot>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.projectId === 'string' &&
    typeof candidate.projectTitle === 'string' &&
    typeof candidate.createdAt === 'number' &&
    isObject(candidate.gateReport) &&
    isObject(candidate.content)
  );
}

export function exportPublishSnapshotsPayload(projectId?: string): PublishSnapshotExportPayload {
  return {
    schemaVersion: '1.0',
    exportedAt: Date.now(),
    source: 'admin-web',
    snapshots: listPublishSnapshots(projectId),
  };
}

export function exportPublishSnapshotsJSON(projectId?: string): string {
  return JSON.stringify(exportPublishSnapshotsPayload(projectId), null, 2);
}

export function importPublishSnapshotsJSON(
  raw: string,
  options?: { projectId?: string },
): ImportPublishSnapshotsResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('导入失败：JSON 格式不合法。');
  }

  const payload = parsed as Partial<PublishSnapshotExportPayload>;
  const rawSnapshots = Array.isArray(payload?.snapshots) ? payload.snapshots : [];
  const allowedProjectId = options?.projectId;

  const existing = loadSnapshots();
  const seenIds = new Set(existing.map((item) => item.id));
  const merged = [...existing];
  let imported = 0;
  let skipped = 0;

  for (const rawItem of rawSnapshots) {
    if (!isValidSnapshot(rawItem)) {
      skipped += 1;
      continue;
    }
    if (allowedProjectId && rawItem.projectId !== allowedProjectId) {
      skipped += 1;
      continue;
    }
    if (seenIds.has(rawItem.id)) {
      skipped += 1;
      continue;
    }
    merged.push(rawItem);
    seenIds.add(rawItem.id);
    imported += 1;
  }

  const next = merged.sort((a, b) => b.createdAt - a.createdAt).slice(0, MAX_SNAPSHOTS);
  saveSnapshots(next);
  return { imported, skipped };
}
