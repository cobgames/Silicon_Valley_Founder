// admin-api/server.ts — depth: src/apps/admin-api

// Sentry must be initialized before any other module to instrument them.
import { initServerSentry } from './observability.js';
initServerSentry();

import cors from 'cors';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createAuthMiddleware, registerAuthRoutes } from './modules/auth/index.js';
import { assertProductionSecretsHardened } from './modules/auth/tokenService.js';
import { registerWalletRoutes } from './modules/wallet.js';
import { registerAIRoutes } from './modules/ai.js';
import { registerAiProxyRoutes, type AiProxyRepository } from './modules/aiProxy.js';
import { registerSocialRoutes } from './modules/social.js';
import { registerStickerRoutes } from './modules/stickers.js';
import { registerPaymentRoutes } from './modules/payment.js';
import { registerNotificationRoutes } from './modules/notifications.js';
import { registerModerationRoutes } from './modules/moderation.js';
import { registerLeaderboardRoutes } from './modules/leaderboard.js';
import { registerPushRoutes } from './modules/push.js';
import { createRepository, type Repository } from './modules/repository/index.js';
import { createPgPool, resolvePgConfig } from './modules/repository/pgPool.js';
import { createWalletSqlRepository } from './modules/repository/walletSqlRepo.js';
import { createRedisClient, type CacheClient } from './modules/cache/redisClient.js';
import { createStorageDriver } from './modules/storage/index.js';
import { createAiRateLimiter, type RateLimiter } from './modules/rateLimit/index.js';
import {
  createContentSafetyChecker,
  type ContentSafetyChecker,
} from './modules/contentSafety/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// server.ts lives at src/apps/admin-api/server.ts, so REPO_ROOT is three
// levels up. Static assets moved to public/Assets/ (Vite-served); editorial
// content lives under src/content/ (ADR-0003 layout).
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const ASSET_ROOT = path.join(REPO_ROOT, 'public', 'Assets', 'projects');
const PLATFORM_ASSET_ROOT = path.join(REPO_ROOT, 'public', 'Assets', 'platform');
const SNAPSHOT_ROOT = path.join(REPO_ROOT, 'src', 'content', 'projects');
const PLATFORM_CONTENT_ROOT = path.join(REPO_ROOT, 'src', 'content', 'platform-assets');
const PGC_ROOT = path.join(REPO_ROOT, 'src', 'content', 'pgc');
const BATCH_JOB_ROOT = path.join(REPO_ROOT, 'src', 'content', 'projects');

const PORT = Number(process.env.ADMIN_API_PORT || 8787);
const HOST = process.env.ADMIN_API_HOST || '127.0.0.1';
const MAX_BODY = process.env.ADMIN_API_MAX_BODY || '25mb';

interface RouteContext {
  repoRoot: string;
  sanitizeSegment: (value: unknown) => string;
  repository: Repository;
  cache: CacheClient;
  storage: any;
  runtime: { releaseRegion: string };
}

interface AssetPayload {
  projectId: string;
  assetId: string;
  slot: string;
  scope: 'project' | 'platform';
  resourceGroup: string;
  resourceId: string;
  promptVersion: number;
  imageIndex: number;
  base64: string;
  mimeType: string;
}

interface BatchRequestItem {
  assetId: string;
  slot: string;
  promptVersion: number;
  imageIndex: number;
  prompt: string;
  negativePrompt: string;
  aspectRatio?: string;
  imageSize?: string;
  personGeneration?: string;
}

const app = express();
app.use(cors());
app.use(express.json({ limit: MAX_BODY }));

function parseDotEnvLine(line: string): { key: string; value: string } | null {
  const trimmed = String(line || '').trim();
  if (!trimmed || trimmed.startsWith('#')) return null;
  const idx = trimmed.indexOf('=');
  if (idx <= 0) return null;
  const key = trimmed.slice(0, idx).trim();
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) return null;
  let value = trimmed.slice(idx + 1).trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  return { key, value };
}

async function loadEnvFromRepoFiles(): Promise<void> {
  const envCandidates = [path.join(REPO_ROOT, '.env.local'), path.join(REPO_ROOT, '.env')];
  for (const filePath of envCandidates) {
    try {
      const raw = await fs.readFile(filePath, 'utf8');
      raw.split(/\r?\n/).forEach((line) => {
        const parsed = parseDotEnvLine(line);
        if (!parsed) return;
        if (process.env[parsed.key] === undefined) {
          process.env[parsed.key] = parsed.value;
        }
      });
    } catch {
      // Ignore missing env files.
    }
  }
}

await loadEnvFromRepoFiles();

// ADR-0009 §8: refuse to boot in production with weak/dev JWT secrets.
assertProductionSecretsHardened();

function sanitizeSegment(value: unknown): string {
  return String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '_');
}

function ensurePathInsideRoot(rootDir: string, targetPath: string): string {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(targetPath);
  if (resolvedTarget === resolvedRoot) return resolvedTarget;
  if (!resolvedTarget.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error(`Path escapes allowed root: ${resolvedTarget}`);
  }
  return resolvedTarget;
}

function toRepoRelativeWebPath(absPath: string): string {
  const relative = path.relative(REPO_ROOT, absPath).split(path.sep).join('/');
  return `/${relative}`;
}

function parseBase64Input(base64OrDataUri: unknown): { base64: string; mimeType: string | null } {
  const input = String(base64OrDataUri || '').trim();
  if (!input) {
    throw new Error('base64 is required');
  }
  if (input.startsWith('data:')) {
    const commaIndex = input.indexOf(',');
    if (commaIndex < 0) throw new Error('invalid data URI');
    const header = input.slice(5, commaIndex);
    const payload = input.slice(commaIndex + 1);
    const mimeType = header.split(';')[0] || 'image/png';
    return { base64: payload, mimeType };
  }
  return { base64: input, mimeType: null };
}

function mimeToExt(mimeType: unknown): string {
  const mime = String(mimeType || '').toLowerCase();
  if (mime === 'image/jpeg' || mime === 'image/jpg') return 'jpg';
  if (mime === 'image/webp') return 'webp';
  return 'png';
}

async function writeBase64Image({
  absPath,
  base64,
}: {
  absPath: string;
  base64: string;
}): Promise<number> {
  const data = Buffer.from(base64, 'base64');
  await fs.mkdir(path.dirname(absPath), { recursive: true });
  await fs.writeFile(absPath, data);
  return data.length;
}

function normalizeAssetPayload(body: any): AssetPayload {
  const projectId = sanitizeSegment(body.projectId);
  const assetId = sanitizeSegment(body.assetId);
  const slot = sanitizeSegment(body.slot);
  const scope =
    String(body.scope || 'project')
      .trim()
      .toLowerCase() === 'platform'
      ? 'platform'
      : 'project';
  const resourceGroup = sanitizeSegment(body.resourceGroup || 'lounge') || 'lounge';
  const resourceId = sanitizeSegment(body.resourceId || assetId || projectId);
  const promptVersion = Number(body.promptVersion || 0);
  const imageIndex = Number(body.imageIndex || 0);
  if (!slot) {
    throw new Error('slot is required');
  }
  if (scope === 'project' && (!projectId || !assetId)) {
    throw new Error('projectId/assetId/slot are required');
  }
  if (scope === 'platform' && !resourceId) {
    throw new Error('resourceId is required for platform scope');
  }
  if (Number.isNaN(promptVersion) || Number.isNaN(imageIndex)) {
    throw new Error('promptVersion and imageIndex must be numbers');
  }
  const parsed = parseBase64Input(body.base64);
  const mimeType = body.mimeType || parsed.mimeType || 'image/png';
  return {
    projectId,
    assetId,
    slot,
    scope,
    resourceGroup,
    resourceId,
    promptVersion,
    imageIndex,
    base64: parsed.base64,
    mimeType,
  };
}

function resolveAssetOutputPath(
  payload: AssetPayload,
  stage: 'original' | 'final',
  ext: string,
): string {
  if (payload.scope === 'platform') {
    if (stage === 'original') {
      const fileName = `v${payload.promptVersion}.${payload.imageIndex}.${ext}`;
      return ensurePathInsideRoot(
        PLATFORM_ASSET_ROOT,
        path.join(
          PLATFORM_ASSET_ROOT,
          payload.resourceGroup,
          'originals',
          payload.resourceId,
          payload.slot,
          fileName,
        ),
      );
    }
    const fileName = `${payload.slot}_final_v${payload.promptVersion}.${payload.imageIndex}.${ext}`;
    return ensurePathInsideRoot(
      PLATFORM_ASSET_ROOT,
      path.join(PLATFORM_ASSET_ROOT, payload.resourceGroup, 'final', payload.resourceId, fileName),
    );
  }

  if (stage === 'original') {
    const fileName = `v${payload.promptVersion}.${payload.imageIndex}.${ext}`;
    return ensurePathInsideRoot(
      ASSET_ROOT,
      path.join(
        ASSET_ROOT,
        payload.projectId,
        'originals',
        payload.assetId,
        payload.slot,
        fileName,
      ),
    );
  }

  const fileName = `${payload.slot}_final_v${payload.promptVersion}.${payload.imageIndex}.${ext}`;
  return ensurePathInsideRoot(
    ASSET_ROOT,
    path.join(ASSET_ROOT, payload.projectId, 'final', payload.assetId, fileName),
  );
}

function resolveStorageKey(
  payload: AssetPayload,
  stage: 'original' | 'final',
  ext: string,
): string {
  const region = process.env.RELEASE_REGION || 'global';
  if (payload.scope === 'platform') {
    if (stage === 'original') {
      return `${region}/asset/platform/${payload.resourceGroup}/original/${payload.resourceId}/${payload.slot}/v${payload.promptVersion}.${payload.imageIndex}.${ext}`;
    }
    return `${region}/asset/platform/${payload.resourceGroup}/final/${payload.resourceId}/${payload.slot}_final_v${payload.promptVersion}.${payload.imageIndex}.${ext}`;
  }
  if (stage === 'original') {
    return `${region}/asset/original/${payload.projectId}/${payload.assetId}/${payload.slot}/v${payload.promptVersion}.${payload.imageIndex}.${ext}`;
  }
  return `${region}/asset/final/${payload.projectId}/${payload.assetId}/${payload.slot}_final_v${payload.promptVersion}.${payload.imageIndex}.${ext}`;
}

function resolvePlatformManifestPath(group = 'lounge'): string {
  const safeGroup = sanitizeSegment(group || 'lounge') || 'lounge';
  return ensurePathInsideRoot(
    PLATFORM_CONTENT_ROOT,
    path.join(PLATFORM_CONTENT_ROOT, safeGroup, 'v1', 'manifest.json'),
  );
}

const PLATFORM_CATEGORY_SET = new Set([
  'mood_icon',
  'mood_icon_active',
  'gift_sticker',
  'gift_fx',
  'lounge_state',
  'lounge_overlay',
  'official_cover',
  'brand_logo',
  'about_illustration',
  'empty_state',
  'fallback_cover',
]);
const PLATFORM_ALPHA_MODE_SET = new Set(['required', 'forbidden', 'optional']);

function toNumber(
  value: unknown,
  fallback: number,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY,
): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function normalizeLocaleMap(input: any): Record<string, string> {
  if (!input || typeof input !== 'object') return {};
  const row = input;
  const out: Record<string, string> = {};
  if (typeof row['zh-CN'] === 'string' && row['zh-CN'].trim()) {
    out['zh-CN'] = row['zh-CN'].trim();
  }
  if (typeof row['en-US'] === 'string' && row['en-US'].trim()) {
    out['en-US'] = row['en-US'].trim();
  }
  return out;
}

function inferPlatformCategoryId(
  resourceId: string,
  slot: string,
  explicitCategoryId?: unknown,
): string {
  const explicit = String(explicitCategoryId || '').trim();
  if (PLATFORM_CATEGORY_SET.has(explicit)) return explicit;
  if (slot === 'mood_icon') return 'mood_icon';
  if (slot === 'mood_icon_active') return 'mood_icon_active';
  if (slot === 'gift_sticker') return 'gift_sticker';
  if (slot === 'gift_fx') return 'gift_fx';
  if (resourceId.startsWith('mood_icon_') && resourceId.endsWith('_active'))
    return 'mood_icon_active';
  if (resourceId.startsWith('mood_icon_')) return 'mood_icon';
  if (resourceId.startsWith('gift_sticker_')) return 'gift_sticker';
  if (resourceId === 'gift_launch_fx' || resourceId === 'gift_land_fx') return 'gift_fx';
  if (resourceId.startsWith('lounge_state_')) return 'lounge_state';
  if (
    resourceId.startsWith('lounge_overlay_') ||
    resourceId === 'gift_wall_bg' ||
    resourceId === 'gift_tray_bg'
  )
    return 'lounge_overlay';
  if (resourceId.startsWith('lounge_empty_')) return 'empty_state';
  if (resourceId.startsWith('official_cover_')) return 'official_cover';
  if (resourceId.startsWith('life_theater_logo') || resourceId.startsWith('platform_shell_logo'))
    return 'brand_logo';
  if (resourceId.startsWith('life_theater_about_')) return 'about_illustration';
  return 'fallback_cover';
}

function defaultSpecByCategory(categoryId: string) {
  if (categoryId === 'mood_icon' || categoryId === 'mood_icon_active') {
    return {
      width: 128,
      height: 128,
      aspectRatio: '1:1',
      format: 'png',
      fit: 'contain',
      maxBytes: 122880,
      retina: [1, 2],
    };
  }
  if (categoryId === 'gift_sticker') {
    return {
      width: 256,
      height: 256,
      aspectRatio: '1:1',
      format: 'png',
      fit: 'contain',
      maxBytes: 286720,
      retina: [1, 2],
    };
  }
  if (categoryId === 'gift_fx') {
    return {
      width: 512,
      height: 512,
      aspectRatio: '1:1',
      format: 'png',
      fit: 'contain',
      maxBytes: 430080,
      retina: [1, 2],
    };
  }
  if (categoryId === 'brand_logo') {
    return {
      width: 512,
      height: 512,
      aspectRatio: '1:1',
      format: 'png',
      fit: 'contain',
      maxBytes: 245760,
      retina: [1, 2],
    };
  }
  if (categoryId === 'lounge_overlay') {
    return {
      width: 1200,
      height: 675,
      aspectRatio: '16:9',
      format: 'png',
      fit: 'cover',
      maxBytes: 573440,
      retina: [1, 2],
    };
  }
  return {
    width: 1200,
    height: 675,
    aspectRatio: '16:9',
    format: categoryId === 'about_illustration' ? 'jpg' : 'webp',
    fit: 'cover',
    maxBytes: 778240,
    retina: [1, 2],
  };
}

function defaultAlphaByCategory(categoryId: string) {
  if (
    categoryId === 'mood_icon' ||
    categoryId === 'mood_icon_active' ||
    categoryId === 'gift_sticker' ||
    categoryId === 'gift_fx' ||
    categoryId === 'brand_logo'
  ) {
    return {
      mode: 'required' as const,
      chromaKeyColor: '#00D1FF',
      removeBg: true,
      tolerance: 62,
      feather: 34,
      autoDetectFromCorners: true,
    };
  }
  if (
    categoryId === 'official_cover' ||
    categoryId === 'lounge_state' ||
    categoryId === 'empty_state' ||
    categoryId === 'about_illustration' ||
    categoryId === 'fallback_cover'
  ) {
    return {
      mode: 'forbidden' as const,
      chromaKeyColor: '',
      removeBg: false,
      tolerance: 0,
      feather: 0,
      autoDetectFromCorners: false,
    };
  }
  return {
    mode: 'optional' as const,
    chromaKeyColor: '#00D1FF',
    removeBg: false,
    tolerance: 58,
    feather: 28,
    autoDetectFromCorners: true,
  };
}

function normalizePlatformResourceEntry(input: any, fallbackGroup: string): any | null {
  if (!input || typeof input !== 'object') return null;
  const row = input;
  const resourceId = String(row.resourceId || '').trim();
  if (!resourceId) return null;
  const group = String(row.group || fallbackGroup || '').trim() || fallbackGroup;
  const slot = String(row.slot || '').trim() || 'generic';
  const categoryId = inferPlatformCategoryId(resourceId, slot, row.categoryId);
  const defaultSpec = defaultSpecByCategory(categoryId);
  const defaultAlpha = defaultAlphaByCategory(categoryId);
  const promptTemplate = String(row.promptTemplate || row.generation?.promptTemplate || '').trim();
  const displayName = normalizeLocaleMap(row.displayName || row.localeText);
  const localeText = normalizeLocaleMap(row.localeText || row.displayName);
  const usageSurfaceFallback =
    categoryId === 'official_cover'
      ? 'explore_featured'
      : categoryId === 'mood_icon' || categoryId === 'mood_icon_active'
        ? 'lounge_mood_bar'
        : categoryId === 'gift_sticker' || categoryId === 'gift_fx'
          ? 'lounge_card'
          : 'platform_surface';
  const usageComponentFallback =
    group === 'life-theater'
      ? 'apps/life-theater-web/LifeTheaterApp.tsx'
      : group === 'platform-shell'
        ? 'apps/platform-web/PlatformRouter.tsx'
        : 'views/LoungeView.tsx';
  const spec = {
    width: Math.round(toNumber(row.spec?.width, defaultSpec.width, 16, 4096)),
    height: Math.round(toNumber(row.spec?.height, defaultSpec.height, 16, 4096)),
    aspectRatio: String(row.spec?.aspectRatio || defaultSpec.aspectRatio),
    format: String(row.spec?.format || defaultSpec.format),
    fit: String(row.spec?.fit || defaultSpec.fit),
    maxBytes: Math.round(toNumber(row.spec?.maxBytes, defaultSpec.maxBytes, 1024, 10485760)),
    retina: Array.isArray(row.spec?.retina)
      ? row.spec.retina
          .map((item: unknown) => Number(item))
          .filter((item: number) => Number.isFinite(item) && item > 0)
      : defaultSpec.retina,
  };
  const alpha = {
    mode: String(row.alpha?.mode || defaultAlpha.mode),
    chromaKeyColor:
      String(row.alpha?.chromaKeyColor || defaultAlpha.chromaKeyColor || '').trim() || undefined,
    removeBg: row.alpha?.removeBg == null ? defaultAlpha.removeBg : Boolean(row.alpha.removeBg),
    tolerance: Math.round(toNumber(row.alpha?.tolerance, defaultAlpha.tolerance, 0, 255)),
    feather: Math.round(toNumber(row.alpha?.feather, defaultAlpha.feather, 0, 255)),
    autoDetectFromCorners:
      row.alpha?.autoDetectFromCorners == null
        ? defaultAlpha.autoDetectFromCorners
        : Boolean(row.alpha.autoDetectFromCorners),
  };
  return {
    resourceId,
    group,
    categoryId,
    slot,
    displayName,
    localeText,
    usage: {
      surface: String(row.usage?.surface || usageSurfaceFallback).trim() || usageSurfaceFallback,
      component:
        String(row.usage?.component || usageComponentFallback).trim() || usageComponentFallback,
      description:
        String(row.usage?.description || `${resourceId} used on ${usageSurfaceFallback}`).trim() ||
        `${resourceId} used on ${usageSurfaceFallback}`,
      zIndexHint:
        row.usage?.zIndexHint == null
          ? undefined
          : Math.round(toNumber(row.usage?.zIndexHint, 0, -1000, 1000)),
    },
    spec,
    alpha,
    qa: {
      minContrastRatio: Number(toNumber(row.qa?.minContrastRatio, 2.6, 1, 21).toFixed(2)),
      outlineRequired: Boolean(row.qa?.outlineRequired),
      safePaddingPx: Math.round(toNumber(row.qa?.safePaddingPx, 6, 0, 64)),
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
    fallbackAssetPath: String(row.fallbackAssetPath || '').trim() || '',
    currentAssetPath:
      String(row.currentAssetPath || '').trim() || String(row.fallbackAssetPath || '').trim(),
    status: String(row.status || 'draft'),
    owner: String(row.owner || 'content-team').trim() || 'content-team',
    reviewer: String(row.reviewer || 'content-lead').trim() || 'content-lead',
    lastReviewedAt: Math.round(toNumber(row.lastReviewedAt, row.updatedAt || Date.now(), 0)),
    changeNote: String(row.changeNote || '').trim(),
    updatedAt: Math.round(toNumber(row.updatedAt, Date.now(), 0)),
  };
}

function normalizePlatformManifest(manifest: any, fallbackGroup = 'lounge'): any {
  const safeGroup = sanitizeSegment(fallbackGroup || manifest?.group || 'lounge') || 'lounge';
  const resources = Array.isArray(manifest?.resources)
    ? manifest.resources
        .map((item: any) => normalizePlatformResourceEntry(item, safeGroup))
        .filter((item: any) => Boolean(item))
    : [];
  return {
    version: String(manifest?.version || '1.0.0'),
    group: safeGroup,
    updatedAt: Number(manifest?.updatedAt || Date.now()),
    resources,
  };
}

function validatePlatformManifest(manifest: any): void {
  const resources = Array.isArray(manifest?.resources) ? manifest.resources : [];
  resources.forEach((resource: any, index: number) => {
    if (!resource?.resourceId) {
      throw new Error(`resources[${index}].resourceId is required`);
    }
    if (!PLATFORM_CATEGORY_SET.has(String(resource.categoryId || ''))) {
      throw new Error(
        `resources[${index}] has invalid categoryId: ${resource.categoryId || '<empty>'}`,
      );
    }
    if (!PLATFORM_ALPHA_MODE_SET.has(String(resource?.alpha?.mode || ''))) {
      throw new Error(
        `resources[${index}] has invalid alpha.mode: ${resource?.alpha?.mode || '<empty>'}`,
      );
    }
    if (!resource?.usage || !resource?.usage.surface || !resource?.usage.component) {
      throw new Error(`resources[${index}] usage.surface/component are required`);
    }
    if (!resource?.spec || Number(resource.spec.width) <= 0 || Number(resource.spec.height) <= 0) {
      throw new Error(`resources[${index}] spec.width/spec.height must be positive`);
    }
    if (String(resource.alpha.mode) === 'required' && String(resource.spec.format) === 'jpg') {
      throw new Error(`resources[${index}] alpha.required cannot use jpg format`);
    }
  });
}

async function readPlatformManifest(group = 'lounge'): Promise<any> {
  const filePath = resolvePlatformManifestPath(group);
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return normalizePlatformManifest(JSON.parse(raw), group);
  } catch {
    return normalizePlatformManifest({}, group);
  }
}

async function writePlatformManifest(group: string, manifest: any): Promise<any> {
  const filePath = resolvePlatformManifestPath(group);
  const normalized = normalizePlatformManifest(manifest, group);
  validatePlatformManifest(normalized);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8');
  return normalized;
}

function normalizePathToAbsolute(inputPath: unknown): string {
  const input = String(inputPath || '').trim();
  if (!input) throw new Error('path is required');
  if (path.isAbsolute(input) && input.startsWith(REPO_ROOT)) {
    return ensurePathInsideRoot(REPO_ROOT, input);
  }
  if (input.startsWith('/')) {
    return ensurePathInsideRoot(REPO_ROOT, path.join(REPO_ROOT, input.replace(/^\/+/, '')));
  }
  return ensurePathInsideRoot(REPO_ROOT, path.join(REPO_ROOT, input));
}

function openInFileManager(absPath: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const platform = process.platform;
    const target = absPath;
    let command = '';
    let args: string[] = [];
    if (platform === 'darwin') {
      command = 'open';
      args = ['-R', target];
    } else if (platform === 'win32') {
      command = 'explorer';
      args = ['/select,', target];
    } else {
      command = 'xdg-open';
      args = [path.dirname(target)];
    }
    const child = spawn(command, args, { stdio: 'ignore' });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve(true);
      } else {
        reject(new Error(`open command exited with code ${code}`));
      }
    });
  });
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

const routeContext: RouteContext = {
  repoRoot: REPO_ROOT,
  sanitizeSegment,
  repository: createRepository({
    region: process.env.RELEASE_REGION || 'global',
  }),
  cache: createRedisClient(),
  storage: createStorageDriver(),
  runtime: {
    releaseRegion: process.env.RELEASE_REGION || 'global',
  },
};

app.use('/api/mobile', createAuthMiddleware(routeContext));
app.use('/api/web', createAuthMiddleware(routeContext));

registerAuthRoutes(app, routeContext);
registerWalletRoutes(app, routeContext);
registerAIRoutes(app, routeContext);
registerSocialRoutes(app, routeContext);
registerStickerRoutes(app, routeContext);
registerPaymentRoutes(app, routeContext);
registerNotificationRoutes(app, routeContext);
registerLeaderboardRoutes(app, routeContext);
registerPushRoutes(app, routeContext);
registerModerationRoutes(app, routeContext);

// AI proxy (ADR-0009 §2 + ADR-0011 §D2). When a Postgres pool is reachable,
// wallet debit/refund runs as a real SQL transaction against the canonical
// `wallet_accounts` + `wallet_ledger` tables (BEGIN; SELECT FOR UPDATE;
// UPDATE; INSERT; COMMIT) — concurrency-safe across multiple admin-api
// instances. When PG isn't configured (dev-without-docker / global region
// dataStore mode), fall back to the legacy JSON bridge so local dev still
// works.
const aiProxyPgConfig = resolvePgConfig();
const aiProxyPool = aiProxyPgConfig.ready ? createPgPool(aiProxyPgConfig.config) : null;
const aiProxyRepository: AiProxyRepository = aiProxyPool
  ? createWalletSqlRepository(aiProxyPool)
  : {
      async debitForGeneration({ userId, amount, reason, payload }) {
        return routeContext.repository.write((db: any) => {
          const user = db.users[userId];
          const cur = Number(user?.wallet?.sparks || 0);
          if (cur < amount) {
            throw new Error(`insufficient sparks (have ${cur}, need ${amount})`);
          }
          user.wallet.sparks = cur - amount;
          user.wallet.walletVersion = Number(user.wallet.walletVersion || 0) + 1;
          const ledgerId = `aiprx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
          db.payments = db.payments || { orders: {} };
          db.walletLedger = db.walletLedger || {};
          const entry = {
            id: ledgerId,
            userId,
            changeAmount: -amount,
            reason,
            payload,
            createdAt: Date.now(),
          };
          db.walletLedger[ledgerId] = entry;
          return entry;
        });
      },
      async refundForFailure({ userId, amount, reason, originalLedgerId }) {
        await routeContext.repository.write((db: any) => {
          const user = db.users[userId];
          if (!user) return;
          user.wallet.sparks = Number(user.wallet.sparks || 0) + amount;
          user.wallet.walletVersion = Number(user.wallet.walletVersion || 0) + 1;
          const ledgerId = `aiprxr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
          db.walletLedger = db.walletLedger || {};
          db.walletLedger[ledgerId] = {
            id: ledgerId,
            userId,
            changeAmount: amount,
            reason,
            payload: { refundOf: originalLedgerId },
            createdAt: Date.now(),
          };
        });
      },
    };
console.log(
  `[admin-api] aiProxyRepository: ${aiProxyPool ? 'sql (wallet_accounts+wallet_ledger)' : 'dataStore-bridge (fallback)'}`,
);
// AI proxy rate limiter (ADR-0011 §D3). Redis-backed when REDIS_URL is set
// (multi-process safe via the atomic Lua token-bucket script); otherwise
// falls back to an in-process map for single-process dev.
const aiRateLimiter: RateLimiter = createAiRateLimiter();
console.log(`[admin-api] aiRateLimiter: ${aiRateLimiter.mode}`);

// Content safety (ADR-0009 §8). Defaults to a keyword mock when no provider
// env is configured; CN production should set
// `CONTENT_SAFETY_PROVIDER=aliyun-green` plus the Aliyun Green credentials.
const aiContentSafety: ContentSafetyChecker = createContentSafetyChecker();
console.log(`[admin-api] contentSafety: ${aiContentSafety.mode}`);

registerAiProxyRoutes(app, {
  sanitizeSegment,
  repository: aiProxyRepository,
  rateLimiter: aiRateLimiter,
  contentSafety: aiContentSafety,
});

async function collectDependencyHealth() {
  const [repo, cache, storage] = await Promise.all([
    routeContext.repository.health(),
    routeContext.cache.health(),
    routeContext.storage.health(),
  ]);
  return { repo, cache, storage };
}

async function writeJson(absPath: string, value: unknown): Promise<void> {
  await fs.mkdir(path.dirname(absPath), { recursive: true });
  await fs.writeFile(absPath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

async function syncContentToCanonicalPaths(projectId: string, content: any): Promise<void> {
  const targetRoot = ensurePathInsideRoot(PGC_ROOT, path.join(PGC_ROOT, projectId));
  const bundlePath = path.join(targetRoot, 'bundles', 'v1', 'bundle.json');
  await writeJson(bundlePath, content.bundle || {});

  const themesDir = path.join(targetRoot, 'themes');
  await fs.mkdir(themesDir, { recursive: true });
  const themes = content.themes && typeof content.themes === 'object' ? content.themes : {};
  await Promise.all(
    Object.entries(themes).map(([themeId, themePack]) => {
      const fileName = `${sanitizeSegment(themeId)}.json`;
      return writeJson(path.join(themesDir, fileName), themePack);
    }),
  );

  const economyDir = path.join(targetRoot, 'economy');
  await writeJson(
    path.join(economyDir, 'shop.json'),
    Array.isArray(content.shopItems) ? content.shopItems : [],
  );
  await writeJson(
    path.join(economyDir, 'relics.json'),
    Array.isArray(content.relics) ? content.relics : [],
  );
}

function sanitizeAssetMapsForManifest(assetMaps: unknown): any[] {
  if (!Array.isArray(assetMaps)) return [];
  return assetMaps
    .map((entry: any) => {
      if (!entry || typeof entry !== 'object') return null;
      const safe: any = { ...entry };
      const originalGeneratedBase64 = safe.imageBase64;
      const originalFinalBase64 = safe.finalBase64;
      const originalLocalBase64 = safe.localBase64;
      delete safe.imageBase64;
      delete safe.finalBase64;
      delete safe.localBase64;

      if (
        typeof safe.finalAbsolutePath === 'string' &&
        safe.finalAbsolutePath.startsWith(REPO_ROOT)
      ) {
        safe.finalPath = toRepoRelativeWebPath(safe.finalAbsolutePath);
      }
      if (
        typeof safe.generatedAbsolutePath === 'string' &&
        safe.generatedAbsolutePath.startsWith(REPO_ROOT)
      ) {
        safe.generatedPath = toRepoRelativeWebPath(safe.generatedAbsolutePath);
      }
      if (
        safe.source === 'generated' &&
        !safe.generatedPath &&
        typeof originalGeneratedBase64 === 'string'
      ) {
        safe.imageBase64 = originalGeneratedBase64;
      }
      if (safe.source === 'final' && !safe.finalPath && typeof originalFinalBase64 === 'string') {
        safe.finalBase64 = originalFinalBase64;
      }
      if (safe.source === 'local' && !safe.localPath && typeof originalLocalBase64 === 'string') {
        safe.localBase64 = originalLocalBase64;
      }
      return safe;
    })
    .filter(Boolean);
}

const REMOTE_BATCH_TERMINAL_STATES = new Set([
  'JOB_STATE_SUCCEEDED',
  'JOB_STATE_FAILED',
  'JOB_STATE_CANCELLED',
  'JOB_STATE_EXPIRED',
  'BATCH_STATE_SUCCEEDED',
  'BATCH_STATE_FAILED',
  'BATCH_STATE_CANCELLED',
  'BATCH_STATE_EXPIRED',
]);

function nowTs(): number {
  return Date.now();
}

function normalizeModelName(model: unknown): string {
  const value = String(model || '').trim();
  if (!value) return '';
  return value.replace(/^models\//, '');
}

function getGeminiApiKey(): string {
  return String(process.env.GEMINI_API_KEY || '').trim();
}

function ensureGeminiApiKey(): string {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is required for batch mode');
  }
  return apiKey;
}

function buildPromptWithConstraints({
  prompt,
  negativePrompt,
  personGeneration,
}: {
  prompt: string;
  negativePrompt?: string;
  personGeneration?: string;
}): string {
  const base = String(prompt || '').trim();
  if (!base) throw new Error('prompt is required');
  const lines = [base];
  const negative = String(negativePrompt || '').trim();
  if (negative) lines.push(`Avoid: ${negative}.`);
  const person = String(personGeneration || '')
    .trim()
    .toUpperCase();
  if (person === 'DONT_ALLOW') {
    lines.push('No people, no characters, no human silhouettes.');
  }
  return lines.join('\n\n');
}

function ensureBatchJobsDir(projectId: string): string {
  const safeProjectId = sanitizeSegment(projectId);
  if (!safeProjectId) throw new Error('projectId is required');
  const dir = ensurePathInsideRoot(
    BATCH_JOB_ROOT,
    path.join(BATCH_JOB_ROOT, safeProjectId, 'batch-jobs'),
  );
  return dir;
}

function makeBatchJobFilePath(projectId: string, jobId: string): string {
  const safeJobId = sanitizeSegment(jobId);
  if (!safeJobId) throw new Error('jobId is required');
  return path.join(ensureBatchJobsDir(projectId), `${safeJobId}.json`);
}

function mapRemoteStateToStatus(remoteState: unknown): string {
  const state = String(remoteState || '').toUpperCase();
  if (!state) return 'running';
  if (state.endsWith('SUCCEEDED')) return 'succeeded';
  if (state.endsWith('FAILED')) return 'failed';
  if (state.endsWith('CANCELLED')) return 'cancelled';
  if (state.endsWith('EXPIRED')) return 'expired';
  if (state.endsWith('RUNNING')) return 'running';
  if (state.endsWith('PENDING')) return 'running';
  return 'running';
}

function isRemoteTerminalState(remoteState: unknown): boolean {
  const state = String(remoteState || '').toUpperCase();
  return REMOTE_BATCH_TERMINAL_STATES.has(state);
}

function createBatchJobId(projectId: string, assetId: string, promptVersion: number): string {
  const p = sanitizeSegment(projectId);
  const a = sanitizeSegment(assetId);
  return `job_${p}_${a}_v${Number(promptVersion || 0)}_${nowTs()}_${Math.random().toString(36).slice(2, 7)}`;
}

async function writeBatchJob(projectId: string, job: any): Promise<string> {
  const filePath = makeBatchJobFilePath(projectId, job.jobId);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, `${JSON.stringify(job, null, 2)}\n`, 'utf8');
  return filePath;
}

async function readBatchJob(
  projectId: string,
  jobId: string,
): Promise<{ filePath: string; job: any }> {
  const filePath = makeBatchJobFilePath(projectId, jobId);
  const raw = await fs.readFile(filePath, 'utf8');
  return { filePath, job: JSON.parse(raw) };
}

function sanitizeBatchJobForClient(job: any, options: { includeImages?: boolean } = {}): any {
  const includeImages = options.includeImages === true;
  const requestItems = Array.isArray(job.requestItems) ? job.requestItems : [];
  const requestResults = Array.isArray(job.output?.requestResults) ? job.output.requestResults : [];
  const safe = {
    jobId: job.jobId,
    projectId: job.projectId,
    model: job.model,
    status: job.status,
    mode: job.mode,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    startedAt: job.startedAt || null,
    finishedAt: job.finishedAt || null,
    remote: {
      name: job.remote?.name || null,
      state: job.remote?.state || null,
      done: Boolean(job.remote?.done),
      lastPollAt: job.remote?.lastPollAt || null,
    },
    requestItems: requestItems.map((item: any) => ({
      assetId: item.assetId,
      slot: item.slot,
      promptVersion: item.promptVersion,
      imageIndex: item.imageIndex,
    })),
    output: {
      imageCount: Number(job.output?.imageCount || 0),
      mimeTypes: Array.isArray(job.output?.mimeTypes) ? job.output.mimeTypes : [],
      responsesFile: job.output?.responsesFile || null,
      textCount: Number(job.output?.textCount || 0),
      errors: Array.isArray(job.output?.errors) ? job.output.errors : [],
      requestResults: requestResults.map((result: any) => ({
        assetId: result.assetId,
        slot: result.slot,
        promptVersion: result.promptVersion,
        imageIndex: result.imageIndex,
        status: result.status,
        imageCount: Number(result.imageCount || 0),
        textCount: Number(result.textCount || 0),
        errors: Array.isArray(result.errors) ? result.errors : [],
        ...(includeImages
          ? {
              images: Array.isArray(result.images) ? result.images : [],
            }
          : {}),
      })),
    },
    error: job.error || null,
  };
  return safe;
}

function parseImagesFromGenerateContentResponse(responsePayload: any): {
  images: any[];
  textParts: string[];
} {
  const images: any[] = [];
  const textParts: string[] = [];
  const candidates = Array.isArray(responsePayload?.candidates) ? responsePayload.candidates : [];
  candidates.forEach((candidate: any) => {
    const parts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
    parts.forEach((part: any) => {
      if (typeof part?.text === 'string' && part.text.trim()) {
        textParts.push(part.text.trim());
      }
      if (part?.inlineData?.data) {
        images.push({
          base64: String(part.inlineData.data),
          mimeType: String(part.inlineData.mimeType || 'image/png'),
        });
      }
    });
  });
  return { images, textParts };
}

function normalizeRequestIdentity(
  requestItem: any,
  metadata: any,
  idx: number,
): { assetId: string; slot: string; promptVersion: number; imageIndex: number } {
  const assetId = sanitizeSegment(
    metadata?.assetId || requestItem?.assetId || `unknown_${idx + 1}`,
  );
  const slot = sanitizeSegment(metadata?.slot || requestItem?.slot || 'image');
  const promptVersion = Number(metadata?.promptVersion || requestItem?.promptVersion || 0);
  const imageIndex = Number(metadata?.imageIndex || requestItem?.imageIndex || 1);
  return {
    assetId,
    slot,
    promptVersion,
    imageIndex,
  };
}

function parseInlinedResponsesPayload(inlinedResponsesPayload: any, requestItems: any[] = []) {
  const aggregateImages: any[] = [];
  const aggregateTextParts: string[] = [];
  const aggregateErrors: string[] = [];
  const requestResults: any[] = [];
  const responses = Array.isArray(inlinedResponsesPayload?.inlinedResponses)
    ? inlinedResponsesPayload.inlinedResponses
    : Array.isArray(inlinedResponsesPayload)
      ? inlinedResponsesPayload
      : [];

  responses.forEach((item: any, idx: number) => {
    const identity = normalizeRequestIdentity(requestItems[idx], item?.metadata, idx);
    if (item?.error) {
      const errorMessage = item.error?.message || 'unknown error';
      aggregateErrors.push(`${identity.assetId}: ${errorMessage}`);
      requestResults.push({
        ...identity,
        status: 'error',
        imageCount: 0,
        textCount: 0,
        errors: [errorMessage],
        images: [],
      });
      return;
    }

    const responsePayload = item?.response || item;
    const parsed = parseImagesFromGenerateContentResponse(responsePayload);
    const entryErrors = parsed.images.length === 0 ? ['No images returned'] : [];
    if (entryErrors.length > 0) {
      aggregateErrors.push(`${identity.assetId}: ${entryErrors[0]}`);
    }
    aggregateImages.push(...parsed.images);
    aggregateTextParts.push(...parsed.textParts);
    requestResults.push({
      ...identity,
      status: entryErrors.length > 0 ? 'error' : 'success',
      imageCount: parsed.images.length,
      textCount: parsed.textParts.length,
      errors: entryErrors,
      images: parsed.images,
      textParts: parsed.textParts,
    });
  });

  return {
    images: aggregateImages,
    textParts: aggregateTextParts,
    errors: aggregateErrors,
    requestResults,
  };
}

function parseJsonlResponses(jsonlRaw: unknown, requestItems: any[] = []) {
  const aggregateImages: any[] = [];
  const aggregateTextParts: string[] = [];
  const aggregateErrors: string[] = [];
  const requestResults: any[] = [];
  const lines = String(jsonlRaw || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  lines.forEach((line, idx) => {
    const requestIdentity = normalizeRequestIdentity(requestItems[idx], null, idx);
    try {
      const payload = JSON.parse(line);
      if (payload?.error) {
        const errorMessage = payload.error?.message || 'unknown error';
        aggregateErrors.push(`${requestIdentity.assetId}: ${errorMessage}`);
        requestResults.push({
          ...requestIdentity,
          status: 'error',
          imageCount: 0,
          textCount: 0,
          errors: [errorMessage],
          images: [],
        });
        return;
      }
      const responsePayload = payload?.response || payload?.output?.response || payload;
      const metadata = payload?.metadata || payload?.output?.metadata || payload?.key || null;
      const identity = normalizeRequestIdentity(requestItems[idx], metadata, idx);
      const parsed = parseImagesFromGenerateContentResponse(responsePayload);
      const entryErrors = parsed.images.length === 0 ? ['No images returned'] : [];
      if (entryErrors.length > 0) {
        aggregateErrors.push(`${identity.assetId}: ${entryErrors[0]}`);
      }
      aggregateImages.push(...parsed.images);
      aggregateTextParts.push(...parsed.textParts);
      requestResults.push({
        ...identity,
        status: entryErrors.length > 0 ? 'error' : 'success',
        imageCount: parsed.images.length,
        textCount: parsed.textParts.length,
        errors: entryErrors,
        images: parsed.images,
        textParts: parsed.textParts,
      });
    } catch {
      const errorMessage = 'invalid JSONL response';
      aggregateErrors.push(`${requestIdentity.assetId}: ${errorMessage}`);
      requestResults.push({
        ...requestIdentity,
        status: 'error',
        imageCount: 0,
        textCount: 0,
        errors: [errorMessage],
        images: [],
      });
    }
  });
  return {
    images: aggregateImages,
    textParts: aggregateTextParts,
    errors: aggregateErrors,
    requestResults,
  };
}

interface GeminiApiError extends Error {
  statusCode?: number;
  payload?: unknown;
}

async function geminiApiRequest({
  method = 'GET',
  pathname,
  body,
}: {
  method?: string;
  pathname: string;
  body?: unknown;
}): Promise<any> {
  const apiKey = ensureGeminiApiKey();
  const url = `https://generativelanguage.googleapis.com${pathname}`;
  const response = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data: any = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.message || `Gemini API request failed: ${response.status}`;
    const error: GeminiApiError = new Error(message);
    error.statusCode = response.status;
    error.payload = data;
    throw error;
  }
  return data;
}

async function geminiApiDownloadJSONL(responsesFile: unknown): Promise<string> {
  const apiKey = ensureGeminiApiKey();
  const fileName = String(responsesFile || '')
    .trim()
    .replace(/^files\//, '');
  if (!fileName) throw new Error('responsesFile is required');
  const url = `https://generativelanguage.googleapis.com/download/v1beta/files/${encodeURIComponent(fileName)}:download?alt=media`;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'x-goog-api-key': apiKey,
    },
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Failed to download batch response file: ${response.status} ${text}`);
  }
  return text;
}

function sendError(res: Response, status: number, error: unknown): void {
  res
    .status(status)
    .json({ ok: false, error: error instanceof Error ? error.message : String(error) });
}

app.get('/livez', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'admin-api',
    profile: {
      region: routeContext.runtime.releaseRegion,
      repositoryBackend: routeContext.repository.backend,
      cacheMode: routeContext.cache.mode,
      storageDriver: routeContext.storage.kind,
    },
    now: Date.now(),
  });
});

app.get('/readyz', async (_req: Request, res: Response) => {
  const deps = await collectDependencyHealth();
  const ok = Boolean(deps.repo?.ok) && Boolean(deps.cache?.ok) && Boolean(deps.storage?.ok);
  res.status(ok ? 200 : 503).json({
    ok,
    service: 'admin-api',
    profile: {
      region: routeContext.runtime.releaseRegion,
      repositoryBackend: routeContext.repository.backend,
      cacheMode: routeContext.cache.mode,
      storageDriver: routeContext.storage.kind,
    },
    dependencies: deps,
    now: Date.now(),
  });
});

app.get('/healthz', async (_req: Request, res: Response) => {
  const deps = await collectDependencyHealth();
  const ok = Boolean(deps.repo?.ok) && Boolean(deps.cache?.ok) && Boolean(deps.storage?.ok);
  res.status(ok ? 200 : 503).json({
    ok,
    service: 'admin-api',
    profile: {
      region: routeContext.runtime.releaseRegion,
      repositoryBackend: routeContext.repository.backend,
      cacheMode: routeContext.cache.mode,
      storageDriver: routeContext.storage.kind,
    },
    repoRoot: REPO_ROOT,
    assetRoot: ASSET_ROOT,
    snapshotRoot: SNAPSHOT_ROOT,
    batchJobRoot: BATCH_JOB_ROOT,
    geminiApiKeyConfigured: Boolean(getGeminiApiKey()),
    dependencies: deps,
    now: Date.now(),
  });
});

app.post('/api/assets/save-original', async (req: Request, res: Response) => {
  try {
    const payload = normalizeAssetPayload(req.body || {});
    const ext = mimeToExt(payload.mimeType);
    const absPath = resolveAssetOutputPath(payload, 'original', ext);
    const bytes = await writeBase64Image({ absPath, base64: payload.base64 });
    let storage: any = null;
    try {
      const key = resolveStorageKey(payload, 'original', ext);
      const binary = Buffer.from(payload.base64, 'base64');
      await routeContext.storage.putObject(key, binary, { 'Content-Type': payload.mimeType });
      storage = await routeContext.storage.getObjectUrl(key, 3600).catch(() => ({ key }));
    } catch {
      storage = null;
    }
    res.json({
      ok: true,
      bytes,
      mimeType: payload.mimeType,
      scope: payload.scope,
      resourceGroup: payload.resourceGroup,
      resourceId: payload.resourceId,
      absolutePath: absPath,
      relativePath: toRepoRelativeWebPath(absPath),
      storage,
    });
  } catch (error) {
    sendError(res, 400, error);
  }
});

app.post('/api/assets/save-final', async (req: Request, res: Response) => {
  try {
    const payload = normalizeAssetPayload(req.body || {});
    const ext = mimeToExt(payload.mimeType);
    const absPath = resolveAssetOutputPath(payload, 'final', ext);
    const bytes = await writeBase64Image({ absPath, base64: payload.base64 });
    let storage: any = null;
    try {
      const key = resolveStorageKey(payload, 'final', ext);
      const binary = Buffer.from(payload.base64, 'base64');
      await routeContext.storage.putObject(key, binary, { 'Content-Type': payload.mimeType });
      storage = await routeContext.storage.getObjectUrl(key, 3600).catch(() => ({ key }));
    } catch {
      storage = null;
    }
    res.json({
      ok: true,
      bytes,
      mimeType: payload.mimeType,
      scope: payload.scope,
      resourceGroup: payload.resourceGroup,
      resourceId: payload.resourceId,
      absolutePath: absPath,
      relativePath: toRepoRelativeWebPath(absPath),
      width: Number(req.body.width) || null,
      height: Number(req.body.height) || null,
      storage,
    });
  } catch (error) {
    sendError(res, 400, error);
  }
});

app.get('/api/admin/platform-assets/manifest', async (req: Request, res: Response) => {
  try {
    const query = (req.query || {}) as Record<string, unknown>;
    const group = sanitizeSegment(query.group || 'lounge') || 'lounge';
    const manifest = await readPlatformManifest(group);
    res.json({ ok: true, group, manifest });
  } catch (error) {
    sendError(res, 400, error);
  }
});

app.post('/api/admin/platform-assets/manifest/save', async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as any;
    const group = sanitizeSegment(body.group || body.manifest?.group || 'lounge') || 'lounge';
    const incoming = body.manifest && typeof body.manifest === 'object' ? body.manifest : body;
    const saved = await writePlatformManifest(group, {
      ...(incoming || {}),
      group,
      updatedAt: Date.now(),
    });
    res.json({ ok: true, group, manifest: saved });
  } catch (error) {
    sendError(res, 400, error);
  }
});

app.post('/api/admin/platform-assets/regenerate', async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as any;
    const group = sanitizeSegment(body.group || 'lounge') || 'lounge';
    const resourceId = sanitizeSegment(body.resourceId);
    if (!resourceId) {
      throw new Error('resourceId is required');
    }

    const manifest = await readPlatformManifest(group);
    const resources = Array.isArray(manifest.resources) ? manifest.resources : [];
    const idx = resources.findIndex((item: any) => String(item?.resourceId || '') === resourceId);
    if (idx < 0) {
      throw new Error(`resource not found: ${resourceId}`);
    }

    const resource = {
      ...(resources[idx] || {}),
      promptTemplate: String(body.promptTemplate || resources[idx]?.promptTemplate || ''),
      status: 'pending',
      updatedAt: Date.now(),
      regenTicket: `regen_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    };
    resources[idx] = resource;

    const saved = await writePlatformManifest(group, {
      ...manifest,
      group,
      resources,
      updatedAt: Date.now(),
    });

    res.json({
      ok: true,
      group,
      resourceId,
      resource,
      manifest: saved,
    });
  } catch (error) {
    sendError(res, 400, error);
  }
});

app.post('/api/fs/reveal', async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as { path?: unknown };
    const absPath = normalizePathToAbsolute(body.path);
    await openInFileManager(absPath);
    res.json({ ok: true, absolutePath: absPath });
  } catch (error) {
    sendError(res, 400, error);
  }
});

app.post('/api/batch/image-jobs/create', async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as any;
    const projectId = sanitizeSegment(body.projectId);
    const model = normalizeModelName(body.model);
    const rawRequests: any[] = Array.isArray(body.requests)
      ? body.requests
      : body.assetId
        ? [body]
        : [];

    if (!projectId) throw new Error('projectId is required');
    if (!model) throw new Error('model is required');
    if (rawRequests.length === 0) throw new Error('requests is required');

    const requestItems: BatchRequestItem[] = rawRequests.map((item: any, idx: number) => {
      const assetId = sanitizeSegment(item?.assetId);
      const slot = sanitizeSegment(item?.slot || 'image');
      const promptVersion = Number(item?.promptVersion || 0);
      const imageIndex = Number(item?.imageIndex || 1);
      const prompt = String(item?.prompt || '');
      const negativePrompt = String(item?.negativePrompt || '');
      const aspectRatio = String(item?.aspectRatio || '').trim() || undefined;
      const imageSize = String(item?.imageSize || '').trim() || undefined;
      const personGeneration = String(item?.personGeneration || '').trim() || undefined;
      if (!assetId) throw new Error(`requests[${idx}].assetId is required`);
      if (!prompt.trim()) throw new Error(`requests[${idx}].prompt is required`);
      if (Number.isNaN(promptVersion) || Number.isNaN(imageIndex)) {
        throw new Error(`requests[${idx}].promptVersion/imageIndex must be numbers`);
      }
      return {
        assetId,
        slot,
        promptVersion,
        imageIndex,
        prompt,
        negativePrompt,
        aspectRatio,
        imageSize,
        personGeneration,
      };
    });

    if (requestItems.length > 1000) {
      throw new Error('Too many requests for one batch job (>1000)');
    }

    ensureGeminiApiKey();

    const jobId = createBatchJobId(
      projectId,
      requestItems[0].assetId,
      requestItems[0].promptVersion,
    );
    const createdAt = nowTs();
    const displayName = `${projectId}_${requestItems.length}req_${createdAt}`;
    const requestsPayload = requestItems.map((item) => {
      const promptText = buildPromptWithConstraints({
        prompt: item.prompt,
        negativePrompt: item.negativePrompt,
        personGeneration: item.personGeneration,
      });
      const request: any = {
        contents: [{ role: 'user', parts: [{ text: promptText }] }],
        generationConfig: {
          responseModalities: ['IMAGE'],
        },
      };
      if (item.aspectRatio || item.imageSize) {
        request.generationConfig.imageConfig = {};
        if (item.aspectRatio) request.generationConfig.imageConfig.aspectRatio = item.aspectRatio;
        if (item.imageSize) request.generationConfig.imageConfig.imageSize = item.imageSize;
      }
      return {
        request,
        metadata: {
          assetId: item.assetId,
          slot: item.slot,
          promptVersion: item.promptVersion,
          imageIndex: item.imageIndex,
        },
      };
    });
    const requestBody = {
      batch: {
        displayName,
        inputConfig: {
          requests: {
            requests: requestsPayload,
          },
        },
        outputConfig: {
          inlinedResponses: {},
        },
      },
    };

    const createResult = await geminiApiRequest({
      method: 'POST',
      pathname: `/v1beta/models/${encodeURIComponent(model)}:batchGenerateContent`,
      body: requestBody,
    });

    const remoteName = String(createResult?.name || '').trim();
    if (!remoteName) {
      throw new Error('Gemini batch create returned empty operation name');
    }
    const remoteState = createResult?.metadata?.state || null;
    const status = mapRemoteStateToStatus(remoteState);

    const jobRecord = {
      schemaVersion: '1.0',
      jobId,
      projectId,
      requestItems: requestItems.map((item) => ({
        assetId: item.assetId,
        slot: item.slot,
        promptVersion: item.promptVersion,
        imageIndex: item.imageIndex,
      })),
      mode: 'gemini-batch',
      model,
      status,
      createdAt,
      updatedAt: createdAt,
      startedAt: createdAt,
      finishedAt: isRemoteTerminalState(remoteState) ? createdAt : null,
      remote: {
        name: remoteName,
        state: remoteState,
        done: Boolean(createResult?.done),
        createResult,
        lastPollAt: null as number | null,
      },
      output: {
        imageCount: 0,
        mimeTypes: [] as string[],
        textCount: 0,
        errors: [] as string[],
        responsesFile: null as string | null,
        requestResults: [] as any[],
      },
      error: null as string | null,
    };

    await writeBatchJob(projectId, jobRecord);
    res.json({
      ok: true,
      job: sanitizeBatchJobForClient(jobRecord, { includeImages: false }),
    });
  } catch (error) {
    sendError(res, 400, error);
  }
});

app.get('/api/batch/image-jobs/list', async (req: Request, res: Response) => {
  try {
    const query = (req.query || {}) as Record<string, unknown>;
    const projectId = sanitizeSegment(query.projectId);
    if (!projectId) throw new Error('projectId is required');
    const dir = ensureBatchJobsDir(projectId);
    let entries: any[] = [];
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      entries = [];
    }
    const jobs: any[] = [];
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
      try {
        const raw = await fs.readFile(path.join(dir, entry.name), 'utf8');
        const parsed = JSON.parse(raw);
        jobs.push(sanitizeBatchJobForClient(parsed, { includeImages: false }));
      } catch {
        // Skip invalid records.
      }
    }
    jobs.sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
    res.json({ ok: true, projectId, jobs });
  } catch (error) {
    sendError(res, 400, error);
  }
});

app.get('/api/batch/image-jobs/status', async (req: Request, res: Response) => {
  try {
    const query = (req.query || {}) as Record<string, unknown>;
    const projectId = sanitizeSegment(query.projectId);
    const jobId = sanitizeSegment(query.jobId);
    if (!projectId || !jobId) throw new Error('projectId and jobId are required');

    const { job } = await readBatchJob(projectId, jobId);
    const currentStatus = String(job.status || '');
    const terminal = ['succeeded', 'failed', 'cancelled', 'expired'].includes(currentStatus);

    if (!terminal && job.remote?.name) {
      const remote = await geminiApiRequest({
        method: 'GET',
        pathname: `/v1beta/${job.remote.name}`,
      });

      const remoteState = remote?.metadata?.state || remote?.state || null;
      const status = mapRemoteStateToStatus(remoteState);
      job.status = status;
      job.updatedAt = nowTs();
      job.remote = {
        ...(job.remote || {}),
        state: remoteState,
        done: Boolean(remote?.done),
        lastPollAt: nowTs(),
        lastResult: remote,
      };

      if (isRemoteTerminalState(remoteState) || remote?.done) {
        job.finishedAt = nowTs();
        if (status === 'succeeded') {
          const response = remote?.response || remote?.output || remote || {};
          let parsed: any = { images: [], textParts: [], errors: [] };
          const requestItems = Array.isArray(job.requestItems) ? job.requestItems : [];

          if (response?.inlinedResponses) {
            parsed = parseInlinedResponsesPayload(response.inlinedResponses, requestItems);
          } else if (response?.responsesFile) {
            const jsonlRaw = await geminiApiDownloadJSONL(response.responsesFile);
            parsed = parseJsonlResponses(jsonlRaw, requestItems);
          } else if (Array.isArray(response?.responses)) {
            parsed = parseInlinedResponsesPayload(
              { inlinedResponses: response.responses },
              requestItems,
            );
          } else if (remote?.response?.inlinedResponses) {
            parsed = parseInlinedResponsesPayload(remote.response.inlinedResponses, requestItems);
          } else if (remote?.inlinedResponses) {
            parsed = parseInlinedResponsesPayload(remote.inlinedResponses, requestItems);
          }

          const requestResults = Array.isArray(parsed.requestResults) ? parsed.requestResults : [];
          const successCount = requestResults.filter(
            (item: any) => item.status === 'success',
          ).length;
          const failureCount = requestResults.length - successCount;

          job.output = {
            imageCount: parsed.images.length,
            mimeTypes: Array.from(
              new Set(parsed.images.map((img: any) => img.mimeType || 'image/png')),
            ),
            textCount: parsed.textParts.length,
            errors: parsed.errors,
            responsesFile: response?.responsesFile || null,
            requestResults,
            summary: {
              total: requestResults.length,
              success: successCount,
              failed: failureCount,
            },
          };

          if (requestResults.length === 0 || successCount === 0) {
            job.status = 'failed';
            job.error =
              parsed.errors[0] || 'Batch completed but returned no successful request result';
          } else {
            job.error = null;
          }
        } else {
          const errorMessage = remote?.error?.message || `Batch finished with state ${remoteState}`;
          job.error = errorMessage;
        }
      }

      await writeBatchJob(projectId, job);
    }

    res.json({
      ok: true,
      job: sanitizeBatchJobForClient(job, { includeImages: true }),
    });
  } catch (error) {
    sendError(res, 400, error);
  }
});

app.post('/api/batch/image-jobs/cancel', async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as any;
    const projectId = sanitizeSegment(body.projectId);
    const jobId = sanitizeSegment(body.jobId);
    if (!projectId || !jobId) throw new Error('projectId and jobId are required');

    const { job } = await readBatchJob(projectId, jobId);
    const status = String(job.status || '');
    const terminal = ['succeeded', 'failed', 'cancelled', 'expired'].includes(status);
    if (!terminal && job.remote?.name) {
      try {
        await geminiApiRequest({
          method: 'POST',
          pathname: `/v1beta/${job.remote.name}:cancel`,
          body: {},
        });
      } catch {
        // If remote cancel fails, still persist local cancellation request for UI.
      }
    }

    job.status = 'cancelled';
    job.updatedAt = nowTs();
    job.finishedAt = nowTs();
    job.error = job.error || 'Cancelled by user';
    job.remote = {
      ...(job.remote || {}),
      state: job.remote?.state || 'JOB_STATE_CANCELLED',
      lastPollAt: nowTs(),
    };
    await writeBatchJob(projectId, job);

    res.json({
      ok: true,
      job: sanitizeBatchJobForClient(job, { includeImages: false }),
    });
  } catch (error) {
    sendError(res, 400, error);
  }
});

app.post('/api/snapshots/publish', async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as any;
    const projectId = sanitizeSegment(body.projectId);
    const projectTitle = String(body.projectTitle || projectId).trim();
    const content = body.content;
    const gateReport = body.gateReport;
    const modelSettings = body.modelSettings;
    const assetMaps = Array.isArray(body.assetMaps) ? body.assetMaps : [];
    const syncCanonicalSources = body.syncCanonicalSources !== false;
    const requestedSnapshotId = sanitizeSegment(body.snapshotId);

    if (!projectId) throw new Error('projectId is required');
    if (!content || typeof content !== 'object') throw new Error('content is required');
    if (!gateReport || typeof gateReport !== 'object') throw new Error('gateReport is required');

    const snapshotId =
      requestedSnapshotId || `pub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const snapshotDir = ensurePathInsideRoot(
      SNAPSHOT_ROOT,
      path.join(SNAPSHOT_ROOT, projectId, 'snapshots', snapshotId),
    );

    const manifest = {
      schemaVersion: '1.0',
      snapshotId,
      projectId,
      projectTitle,
      createdAt: Date.now(),
      gateReport: deepClone(gateReport),
      modelSettings: modelSettings ? deepClone(modelSettings) : null,
      content: deepClone(content),
      assetMaps: sanitizeAssetMapsForManifest(assetMaps),
      source: {
        canonical: `/content/pgc/${projectId}`,
      },
    };

    await writeJson(path.join(snapshotDir, 'manifest.json'), manifest);

    const currentPointer = {
      schemaVersion: '1.0',
      projectId,
      snapshotId,
      updatedAt: Date.now(),
      manifestPath: `/content/projects/${projectId}/snapshots/${snapshotId}/manifest.json`,
    };
    const pointerPath = ensurePathInsideRoot(
      SNAPSHOT_ROOT,
      path.join(SNAPSHOT_ROOT, projectId, 'snapshot.current.json'),
    );
    await writeJson(pointerPath, currentPointer);

    if (syncCanonicalSources) {
      await syncContentToCanonicalPaths(projectId, content);
    }

    res.json({
      ok: true,
      snapshotId,
      snapshotDir,
      manifestPath: toRepoRelativeWebPath(path.join(snapshotDir, 'manifest.json')),
      pointerPath: toRepoRelativeWebPath(pointerPath),
      canonicalSynced: syncCanonicalSources,
      canonicalRoot: `/content/pgc/${projectId}`,
    });
  } catch (error) {
    sendError(res, 400, error);
  }
});

app.get('/api/snapshots/list', async (req: Request, res: Response) => {
  try {
    const query = (req.query || {}) as Record<string, unknown>;
    const projectId = sanitizeSegment(query.projectId);
    if (!projectId) throw new Error('projectId is required');
    const projectRoot = ensurePathInsideRoot(SNAPSHOT_ROOT, path.join(SNAPSHOT_ROOT, projectId));
    const snapshotsRoot = path.join(projectRoot, 'snapshots');
    const pointerPath = path.join(projectRoot, 'snapshot.current.json');

    let currentSnapshotId: string | null = null;
    try {
      const pointerRaw = await fs.readFile(pointerPath, 'utf8');
      const pointer = JSON.parse(pointerRaw);
      currentSnapshotId = typeof pointer?.snapshotId === 'string' ? pointer.snapshotId : null;
    } catch {
      currentSnapshotId = null;
    }

    let snapshotDirs: string[] = [];
    try {
      const entries = await fs.readdir(snapshotsRoot, { withFileTypes: true });
      snapshotDirs = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
    } catch {
      snapshotDirs = [];
    }

    const snapshots: any[] = [];
    for (const snapshotId of snapshotDirs) {
      const manifestPath = path.join(snapshotsRoot, snapshotId, 'manifest.json');
      try {
        const raw = await fs.readFile(manifestPath, 'utf8');
        const manifest = JSON.parse(raw);
        snapshots.push({
          snapshotId,
          createdAt: Number(manifest?.createdAt) || 0,
          manifestPath: toRepoRelativeWebPath(manifestPath),
        });
      } catch {
        snapshots.push({
          snapshotId,
          createdAt: 0,
          manifestPath: toRepoRelativeWebPath(manifestPath),
        });
      }
    }

    snapshots.sort((a, b) => b.createdAt - a.createdAt);
    res.json({
      ok: true,
      projectId,
      currentSnapshotId,
      pointerPath: toRepoRelativeWebPath(pointerPath),
      snapshots,
    });
  } catch (error) {
    sendError(res, 400, error);
  }
});

app.post('/api/snapshots/set-current', async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as any;
    const projectId = sanitizeSegment(body.projectId);
    const snapshotId = sanitizeSegment(body.snapshotId);
    if (!projectId || !snapshotId) throw new Error('projectId and snapshotId are required');

    const manifestPath = ensurePathInsideRoot(
      SNAPSHOT_ROOT,
      path.join(SNAPSHOT_ROOT, projectId, 'snapshots', snapshotId, 'manifest.json'),
    );
    await fs.access(manifestPath);

    const pointerPath = ensurePathInsideRoot(
      SNAPSHOT_ROOT,
      path.join(SNAPSHOT_ROOT, projectId, 'snapshot.current.json'),
    );
    const pointer = {
      schemaVersion: '1.0',
      projectId,
      snapshotId,
      updatedAt: Date.now(),
      manifestPath: `/content/projects/${projectId}/snapshots/${snapshotId}/manifest.json`,
    };
    await writeJson(pointerPath, pointer);

    res.json({
      ok: true,
      projectId,
      snapshotId,
      pointerPath: toRepoRelativeWebPath(pointerPath),
    });
  } catch (error) {
    sendError(res, 400, error);
  }
});

app.post('/api/snapshots/rollback-canonical', async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as any;
    const projectId = sanitizeSegment(body.projectId);
    if (!projectId) throw new Error('projectId is required');
    const pointerPath = ensurePathInsideRoot(
      SNAPSHOT_ROOT,
      path.join(SNAPSHOT_ROOT, projectId, 'snapshot.current.json'),
    );
    await fs.rm(pointerPath, { force: true });
    res.json({
      ok: true,
      projectId,
      canonicalActive: true,
      pointerPath: toRepoRelativeWebPath(pointerPath),
    });
  } catch (error) {
    sendError(res, 400, error);
  }
});

await routeContext.repository.init().catch((error: unknown) => {
  console.error(
    '[admin-api] repository init failed:',
    error instanceof Error ? error.message : String(error),
  );
});
await routeContext.storage.init().catch((error: unknown) => {
  console.error(
    '[admin-api] storage init failed:',
    error instanceof Error ? error.message : String(error),
  );
});

const server = app.listen(PORT, HOST, () => {
  console.log(`[admin-api] listening on http://${HOST}:${PORT}`);
  console.log(`[admin-api] repo root: ${REPO_ROOT}`);
});

async function gracefulShutdown(): Promise<void> {
  await Promise.allSettled([
    routeContext.repository.close?.(),
    routeContext.cache.close?.(),
    aiRateLimiter.close(),
    aiContentSafety.close(),
  ]);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);
