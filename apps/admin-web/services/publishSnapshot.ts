import type { PgcSeriesContent } from '@/core/pgcContent';
import type { PublishGateReport } from './publishGate';

export interface PublishSnapshot {
  id: string;
  projectId: string;
  projectTitle: string;
  createdAt: number;
  gateReport: PublishGateReport;
  content: PgcSeriesContent;
  modelSettings?: Record<string, unknown>;
}

interface CreatePublishSnapshotInput {
  projectId: string;
  projectTitle: string;
  gateReport: PublishGateReport;
  content: PgcSeriesContent;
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

