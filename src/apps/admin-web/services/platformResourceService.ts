import type { PlatformResourceAsset } from '../types';
import { persistPlatformManifestOverride } from '@core/platformAssets';

const DEFAULT_ADMIN_API_BASE = 'http://127.0.0.1:8787';

function getAdminApiBase(): string {
  const value = (import.meta as any).env?.VITE_ADMIN_API_URL;
  return String(value || DEFAULT_ADMIN_API_BASE).replace(/\/+$/, '');
}

async function requestJSON<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getAdminApiBase()}${path}`, init);
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.ok === false) {
    throw new Error(payload?.error || `Request failed: ${response.status}`);
  }
  return payload as T;
}

function normalizeLocaleText(input: unknown): PlatformResourceAsset['localeText'] {
  if (!input || typeof input !== 'object') return {};
  const row = input as Record<string, unknown>;
  const out: PlatformResourceAsset['localeText'] = {};
  if (typeof row['zh-CN'] === 'string') out['zh-CN'] = row['zh-CN'];
  if (typeof row['en-US'] === 'string') out['en-US'] = row['en-US'];
  return out;
}

export function normalizePlatformResourceAsset(item: unknown): PlatformResourceAsset {
  const row = (item && typeof item === 'object' ? item : {}) as Record<string, any>;
  const promptTemplate = String(row.promptTemplate || row.generation?.promptTemplate || '').trim();
  return {
    id: String(row.id || row.resourceId || '').trim() || String(row.resourceId || '').trim(),
    resourceId: String(row.resourceId || '').trim(),
    group: String(row.group || 'lounge').trim() || 'lounge',
    categoryId: String(row.categoryId || row.slot || 'fallback_cover').trim() || 'fallback_cover',
    slot: String(row.slot || row.categoryId || 'generic').trim() || 'generic',
    displayName: normalizeLocaleText(row.displayName || row.localeText),
    localeText: normalizeLocaleText(row.localeText || row.displayName),
    usage: {
      surface: String(row.usage?.surface || '').trim(),
      component: String(row.usage?.component || '').trim(),
      description: String(row.usage?.description || '').trim(),
      zIndexHint: row.usage?.zIndexHint == null ? undefined : Number(row.usage?.zIndexHint),
    },
    spec: {
      width: Number(row.spec?.width || 1024),
      height: Number(row.spec?.height || 1024),
      aspectRatio: String(row.spec?.aspectRatio || '1:1'),
      format: String(row.spec?.format || 'webp') as PlatformResourceAsset['spec']['format'],
      fit: String(row.spec?.fit || 'cover') as PlatformResourceAsset['spec']['fit'],
      maxBytes: Number(row.spec?.maxBytes || 512 * 1024),
      retina: Array.isArray(row.spec?.retina)
        ? row.spec.retina
            .map((it: unknown) => Number(it))
            .filter((it: number) => Number.isFinite(it) && it > 0)
        : [1, 2],
    },
    alpha: {
      mode: String(row.alpha?.mode || 'optional') as PlatformResourceAsset['alpha']['mode'],
      chromaKeyColor: String(row.alpha?.chromaKeyColor || '').trim() || undefined,
      removeBg: Boolean(row.alpha?.removeBg),
      tolerance: Number(row.alpha?.tolerance || 0),
      feather: Number(row.alpha?.feather || 0),
      autoDetectFromCorners: Boolean(row.alpha?.autoDetectFromCorners),
    },
    qa: {
      minContrastRatio: Number(row.qa?.minContrastRatio || 2.6),
      outlineRequired: Boolean(row.qa?.outlineRequired),
      safePaddingPx: Number(row.qa?.safePaddingPx || 0),
      noTextWatermark: row.qa?.noTextWatermark == null ? true : Boolean(row.qa.noTextWatermark),
    },
    generation: {
      promptTemplate,
      negativePrompt: String(row.generation?.negativePrompt || '').trim() || undefined,
      stylePreset:
        String(row.generation?.stylePreset || 'platform_default').trim() || 'platform_default',
    },
    finalize: {
      presetId: String(row.finalize?.presetId || 'platform_default').trim() || 'platform_default',
    },
    promptTemplate,
    fallbackAssetPath: String(row.fallbackAssetPath || '').trim() || undefined,
    currentAssetPath: String(row.currentAssetPath || '').trim(),
    status: (row.status || 'draft') as PlatformResourceAsset['status'],
    owner: String(row.owner || 'content-team').trim() || 'content-team',
    reviewer: String(row.reviewer || 'content-lead').trim() || 'content-lead',
    lastReviewedAt: Number(row.lastReviewedAt || row.updatedAt || Date.now()),
    changeNote: String(row.changeNote || '').trim(),
    updatedAt: Number(row.updatedAt || Date.now()),
  };
}

function mergeResource(
  current: PlatformResourceAsset,
  patch: Partial<PlatformResourceAsset>,
): PlatformResourceAsset {
  const next: PlatformResourceAsset = {
    ...current,
    ...patch,
    usage: {
      ...current.usage,
      ...(patch.usage || {}),
    },
    spec: {
      ...current.spec,
      ...(patch.spec || {}),
    },
    alpha: {
      ...current.alpha,
      ...(patch.alpha || {}),
    },
    qa: {
      ...current.qa,
      ...(patch.qa || {}),
    },
    generation: {
      ...current.generation,
      ...(patch.generation || {}),
    },
    finalize: {
      ...current.finalize,
      ...(patch.finalize || {}),
    },
    displayName: {
      ...(current.displayName || {}),
      ...(patch.displayName || {}),
    },
    localeText: {
      ...(current.localeText || {}),
      ...(patch.localeText || {}),
    },
  };

  if (patch.promptTemplate || patch.generation?.promptTemplate) {
    const promptTemplate = String(
      patch.promptTemplate || patch.generation?.promptTemplate || '',
    ).trim();
    next.promptTemplate = promptTemplate;
    next.generation.promptTemplate = promptTemplate;
  }

  return {
    ...next,
    updatedAt: Date.now(),
  };
}

export interface PlatformResourceManifest {
  version: string;
  group: string;
  updatedAt: number;
  resources: Array<Omit<PlatformResourceAsset, 'id'>>;
}

interface ManifestEnvelope {
  ok: boolean;
  group: string;
  manifest: PlatformResourceManifest;
}

export async function fetchPlatformManifest(group = 'lounge'): Promise<PlatformResourceManifest> {
  const payload = await requestJSON<ManifestEnvelope>(
    `/api/admin/platform-assets/manifest?group=${encodeURIComponent(group)}`,
  );
  persistPlatformManifestOverride(group, payload.manifest as any);
  return payload.manifest;
}

export async function savePlatformManifest(
  group: string,
  manifest: PlatformResourceManifest,
): Promise<PlatformResourceManifest> {
  const payload = await requestJSON<ManifestEnvelope>('/api/admin/platform-assets/manifest/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ group, manifest }),
  });
  persistPlatformManifestOverride(group, payload.manifest as any);
  return payload.manifest;
}

export async function triggerPlatformResourceRegenerate(input: {
  group: string;
  resourceId: string;
  promptTemplate: string;
}): Promise<PlatformResourceManifest> {
  const payload = await requestJSON<ManifestEnvelope>('/api/admin/platform-assets/regenerate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  persistPlatformManifestOverride(input.group, payload.manifest as any);
  return payload.manifest;
}

export function mapManifestToAssets(manifest: PlatformResourceManifest): PlatformResourceAsset[] {
  return (manifest.resources || [])
    .map((item) => normalizePlatformResourceAsset(item))
    .filter((item) => item.resourceId)
    .map((item) => ({
      ...item,
      id: item.id || item.resourceId,
    }));
}

export async function patchPlatformResource(input: {
  group: string;
  resourceId: string;
  patch: Partial<PlatformResourceAsset>;
}): Promise<PlatformResourceManifest> {
  const manifest = await fetchPlatformManifest(input.group);
  const resources = (manifest.resources || []).map((item) => {
    const normalized = normalizePlatformResourceAsset(item);
    if (normalized.resourceId !== input.resourceId) return normalized;
    return mergeResource(normalized, input.patch);
  });
  return savePlatformManifest(input.group, {
    ...manifest,
    group: input.group,
    updatedAt: Date.now(),
    resources,
  });
}
