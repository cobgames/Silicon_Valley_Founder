import type { PgcSeriesContent } from '@core/pgcContent';
import type { PublishGateReport } from './publishGate';
import type { AssetMapEntry } from '@core/assetMap';

const DEFAULT_ADMIN_API_BASE = 'http://127.0.0.1:8787';

function getAdminApiBase(): string {
  const value = (import.meta as any).env?.VITE_ADMIN_API_URL;
  return String(value || DEFAULT_ADMIN_API_BASE).replace(/\/+$/, '');
}

async function postJSON<T>(pathname: string, payload: Record<string, unknown>): Promise<T> {
  const url = `${getAdminApiBase()}${pathname}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  let data: any = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok || data?.ok === false) {
    const message = data?.error || `Request failed: ${response.status}`;
    throw new Error(message);
  }
  return data as T;
}

async function getJSON<T>(pathnameWithQuery: string): Promise<T> {
  const url = `${getAdminApiBase()}${pathnameWithQuery}`;
  const response = await fetch(url, { method: 'GET' });
  const data = await response.json().catch(() => null);
  if (!response.ok || data?.ok === false) {
    const message = data?.error || `Request failed: ${response.status}`;
    throw new Error(message);
  }
  return data as T;
}

export interface SaveAssetResponse {
  ok: true;
  bytes: number;
  mimeType: string;
  scope?: 'project' | 'platform';
  resourceGroup?: string;
  resourceId?: string;
  absolutePath: string;
  relativePath: string;
  width?: number | null;
  height?: number | null;
}

export async function saveGeneratedOriginalToDisk(input: {
  projectId: string;
  assetId: string;
  slot: 'image' | 'avatar' | 'portrait' | 'background';
  promptVersion: number;
  imageIndex: number;
  base64: string;
  mimeType?: string;
  scope?: 'project' | 'platform';
  resourceGroup?: string;
  resourceId?: string;
}): Promise<SaveAssetResponse> {
  return postJSON<SaveAssetResponse>('/api/assets/save-original', input as Record<string, unknown>);
}

export async function saveGeneratedFinalToDisk(input: {
  projectId: string;
  assetId: string;
  slot: 'image' | 'avatar' | 'portrait' | 'background';
  promptVersion: number;
  imageIndex: number;
  base64: string;
  mimeType?: string;
  width?: number;
  height?: number;
  scope?: 'project' | 'platform';
  resourceGroup?: string;
  resourceId?: string;
}): Promise<SaveAssetResponse> {
  return postJSON<SaveAssetResponse>('/api/assets/save-final', input as Record<string, unknown>);
}

export async function revealPathInFinder(pathValue: string): Promise<void> {
  await postJSON('/api/fs/reveal', { path: pathValue });
}

export interface PublishSnapshotAPIResponse {
  ok: true;
  snapshotId: string;
  snapshotDir: string;
  manifestPath: string;
  pointerPath: string;
  canonicalSynced: boolean;
  canonicalRoot: string;
}

export async function publishSnapshotToDisk(input: {
  snapshotId?: string;
  projectId: string;
  projectTitle: string;
  gateReport: PublishGateReport;
  content: PgcSeriesContent;
  modelSettings?: Record<string, unknown>;
  assetMaps: AssetMapEntry[];
  syncCanonicalSources?: boolean;
}): Promise<PublishSnapshotAPIResponse> {
  return postJSON<PublishSnapshotAPIResponse>(
    '/api/snapshots/publish',
    input as Record<string, unknown>,
  );
}

export function getAdminApiInfo(): { baseUrl: string } {
  return { baseUrl: getAdminApiBase() };
}

export interface DiskSnapshotItem {
  snapshotId: string;
  createdAt: number;
  manifestPath: string;
}

export interface DiskSnapshotListResponse {
  ok: true;
  projectId: string;
  currentSnapshotId: string | null;
  pointerPath: string;
  snapshots: DiskSnapshotItem[];
}

export async function listDiskSnapshots(projectId: string): Promise<DiskSnapshotListResponse> {
  const url = `${getAdminApiBase()}/api/snapshots/list?projectId=${encodeURIComponent(projectId)}`;
  const response = await fetch(url, { method: 'GET' });
  const data = await response.json().catch(() => null);
  if (!response.ok || data?.ok === false) {
    throw new Error(data?.error || `Request failed: ${response.status}`);
  }
  return data as DiskSnapshotListResponse;
}

export async function setCurrentDiskSnapshot(projectId: string, snapshotId: string): Promise<void> {
  await postJSON('/api/snapshots/set-current', { projectId, snapshotId });
}

export async function rollbackToCanonical(projectId: string): Promise<void> {
  await postJSON('/api/snapshots/rollback-canonical', { projectId });
}

export type BatchImageJobStatus = 'running' | 'succeeded' | 'failed' | 'cancelled' | 'expired';

export interface BatchImageJob {
  jobId: string;
  projectId: string;
  model: string;
  mode: string;
  status: BatchImageJobStatus;
  createdAt: number;
  updatedAt: number;
  startedAt: number | null;
  finishedAt: number | null;
  remote: {
    name: string | null;
    state: string | null;
    done: boolean;
    lastPollAt: number | null;
  };
  requestItems: Array<{
    assetId: string;
    slot: string;
    promptVersion: number;
    imageIndex: number;
  }>;
  output: {
    imageCount: number;
    mimeTypes: string[];
    responsesFile: string | null;
    textCount: number;
    errors: string[];
    requestResults: Array<{
      assetId: string;
      slot: string;
      promptVersion: number;
      imageIndex: number;
      status: 'success' | 'error';
      imageCount: number;
      textCount: number;
      errors: string[];
      images?: Array<{
        base64: string;
        mimeType?: string;
      }>;
    }>;
  };
  error: string | null;
}

interface BatchJobEnvelope {
  ok: true;
  job: BatchImageJob;
}

interface BatchJobListEnvelope {
  ok: true;
  projectId: string;
  jobs: BatchImageJob[];
}

export async function createBatchImageJob(input: {
  projectId: string;
  model: string;
  requests: Array<{
    assetId: string;
    slot: 'image' | 'avatar' | 'portrait' | 'background';
    promptVersion: number;
    imageIndex: number;
    prompt: string;
    negativePrompt?: string;
    aspectRatio?: string;
    imageSize?: string;
    personGeneration?: string;
  }>;
}): Promise<BatchImageJob> {
  const data = await postJSON<BatchJobEnvelope>(
    '/api/batch/image-jobs/create',
    input as Record<string, unknown>,
  );
  return data.job;
}

export async function getBatchImageJobStatus(
  projectId: string,
  jobId: string,
): Promise<BatchImageJob> {
  const data = await getJSON<BatchJobEnvelope>(
    `/api/batch/image-jobs/status?projectId=${encodeURIComponent(projectId)}&jobId=${encodeURIComponent(jobId)}`,
  );
  return data.job;
}

export async function listBatchImageJobs(projectId: string): Promise<BatchImageJob[]> {
  const data = await getJSON<BatchJobListEnvelope>(
    `/api/batch/image-jobs/list?projectId=${encodeURIComponent(projectId)}`,
  );
  return Array.isArray(data.jobs) ? data.jobs : [];
}

export async function cancelBatchImageJob(
  projectId: string,
  jobId: string,
): Promise<BatchImageJob> {
  const data = await postJSON<BatchJobEnvelope>('/api/batch/image-jobs/cancel', {
    projectId,
    jobId,
  });
  return data.job;
}
