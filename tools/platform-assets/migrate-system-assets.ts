import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

type CategoryId =
  | 'mood_icon'
  | 'mood_icon_active'
  | 'gift_sticker'
  | 'gift_fx'
  | 'lounge_state'
  | 'lounge_overlay'
  | 'official_cover'
  | 'brand_logo'
  | 'about_illustration'
  | 'empty_state'
  | 'fallback_cover';

type AlphaMode = 'required' | 'forbidden' | 'optional';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const CONTENT_ROOT = path.join(REPO_ROOT, 'content', 'platform-assets');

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

function normalizeLocaleMap(input: unknown) {
  if (!input || typeof input !== 'object') return {} as Record<'zh-CN' | 'en-US', string>;
  const row = input as Record<string, unknown>;
  const out: Record<string, string> = {};
  if (typeof row['zh-CN'] === 'string' && row['zh-CN'].trim()) out['zh-CN'] = row['zh-CN'].trim();
  if (typeof row['en-US'] === 'string' && row['en-US'].trim()) out['en-US'] = row['en-US'].trim();
  return out as Record<'zh-CN' | 'en-US', string>;
}

function inferCategoryId(resourceId: string, slot: string, explicit?: unknown): CategoryId {
  const direct = String(explicit || '').trim() as CategoryId;
  const supported: CategoryId[] = [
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
  ];
  if (supported.includes(direct)) return direct;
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
  if (resourceId.startsWith('fallback_')) return 'fallback_cover';
  return 'fallback_cover';
}

function defaultSpec(categoryId: CategoryId) {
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

function defaultAlpha(categoryId: CategoryId): {
  mode: AlphaMode;
  chromaKeyColor?: string;
  removeBg: boolean;
  tolerance: number;
  feather: number;
  autoDetectFromCorners: boolean;
} {
  if (
    ['mood_icon', 'mood_icon_active', 'gift_sticker', 'gift_fx', 'brand_logo'].includes(categoryId)
  ) {
    return {
      mode: 'required',
      chromaKeyColor: '#00D1FF',
      removeBg: true,
      tolerance: 62,
      feather: 34,
      autoDetectFromCorners: true,
    };
  }
  if (
    [
      'official_cover',
      'lounge_state',
      'empty_state',
      'about_illustration',
      'fallback_cover',
    ].includes(categoryId)
  ) {
    return {
      mode: 'forbidden',
      removeBg: false,
      tolerance: 0,
      feather: 0,
      autoDetectFromCorners: false,
    };
  }
  return {
    mode: 'optional',
    chromaKeyColor: '#00D1FF',
    removeBg: false,
    tolerance: 58,
    feather: 28,
    autoDetectFromCorners: true,
  };
}

function defaultUsage(group: string, categoryId: CategoryId, resourceId: string) {
  const surface =
    categoryId === 'official_cover'
      ? 'explore_featured'
      : categoryId === 'mood_icon' || categoryId === 'mood_icon_active'
        ? 'lounge_mood_bar'
        : categoryId === 'gift_sticker' || categoryId === 'gift_fx'
          ? 'lounge_card'
          : 'platform_surface';
  const component =
    group === 'life-theater'
      ? 'apps/life-theater-web/LifeTheaterApp.tsx'
      : group === 'platform-shell'
        ? 'apps/platform-web/PlatformRouter.tsx'
        : 'views/LoungeView.tsx';
  return {
    surface,
    component,
    description: `${resourceId} used on ${surface}`,
    zIndexHint: categoryId === 'gift_fx' ? 20 : undefined,
  };
}

function normalizeResource(resource: any, group: string) {
  const resourceId = String(resource?.resourceId || '').trim();
  if (!resourceId) return null;
  const slot = String(resource?.slot || '').trim() || 'generic';
  const categoryId = inferCategoryId(resourceId, slot, resource?.categoryId);
  const specBase = defaultSpec(categoryId);
  const alphaBase = defaultAlpha(categoryId);
  const usageBase = defaultUsage(group, categoryId, resourceId);
  const displayName = normalizeLocaleMap(resource?.displayName || resource?.localeText || {});
  const localeText = normalizeLocaleMap(resource?.localeText || resource?.displayName || {});
  const promptTemplate = String(
    resource?.promptTemplate || resource?.generation?.promptTemplate || '',
  ).trim();

  return {
    resourceId,
    group,
    categoryId,
    slot,
    displayName,
    localeText,
    usage: {
      surface: String(resource?.usage?.surface || usageBase.surface).trim() || usageBase.surface,
      component:
        String(resource?.usage?.component || usageBase.component).trim() || usageBase.component,
      description:
        String(resource?.usage?.description || usageBase.description).trim() ||
        usageBase.description,
      zIndexHint:
        resource?.usage?.zIndexHint == null
          ? usageBase.zIndexHint
          : Math.round(toNumber(resource?.usage?.zIndexHint, 0, -1000, 1000)),
    },
    spec: {
      width: Math.round(toNumber(resource?.spec?.width, specBase.width, 16, 4096)),
      height: Math.round(toNumber(resource?.spec?.height, specBase.height, 16, 4096)),
      aspectRatio: String(resource?.spec?.aspectRatio || specBase.aspectRatio),
      format: String(resource?.spec?.format || specBase.format),
      fit: String(resource?.spec?.fit || specBase.fit),
      maxBytes: Math.round(toNumber(resource?.spec?.maxBytes, specBase.maxBytes, 1024, 10485760)),
      retina: Array.isArray(resource?.spec?.retina)
        ? resource.spec.retina
            .map((item: unknown) => Number(item))
            .filter((item: number) => Number.isFinite(item) && item > 0)
        : specBase.retina,
    },
    alpha: {
      mode: String(resource?.alpha?.mode || alphaBase.mode),
      chromaKeyColor:
        String(resource?.alpha?.chromaKeyColor || alphaBase.chromaKeyColor || '').trim() ||
        undefined,
      removeBg:
        resource?.alpha?.removeBg == null ? alphaBase.removeBg : Boolean(resource.alpha.removeBg),
      tolerance: Math.round(toNumber(resource?.alpha?.tolerance, alphaBase.tolerance, 0, 255)),
      feather: Math.round(toNumber(resource?.alpha?.feather, alphaBase.feather, 0, 255)),
      autoDetectFromCorners:
        resource?.alpha?.autoDetectFromCorners == null
          ? alphaBase.autoDetectFromCorners
          : Boolean(resource.alpha.autoDetectFromCorners),
    },
    qa: {
      minContrastRatio: Number(toNumber(resource?.qa?.minContrastRatio, 2.6, 1, 21).toFixed(2)),
      outlineRequired:
        resource?.qa?.outlineRequired == null
          ? categoryId === 'mood_icon' ||
            categoryId === 'mood_icon_active' ||
            categoryId === 'gift_sticker'
          : Boolean(resource.qa.outlineRequired),
      safePaddingPx: Math.round(
        toNumber(resource?.qa?.safePaddingPx, categoryId === 'gift_sticker' ? 8 : 6, 0, 64),
      ),
      noTextWatermark:
        resource?.qa?.noTextWatermark == null ? true : Boolean(resource.qa.noTextWatermark),
    },
    generation: {
      promptTemplate,
      negativePrompt: String(resource?.generation?.negativePrompt || '').trim() || undefined,
      stylePreset:
        String(resource?.generation?.stylePreset || 'platform_default').trim() ||
        'platform_default',
    },
    finalize: {
      presetId:
        String(resource?.finalize?.presetId || 'platform_default').trim() || 'platform_default',
    },
    promptTemplate,
    fallbackAssetPath: String(resource?.fallbackAssetPath || '').trim() || '',
    currentAssetPath:
      String(resource?.currentAssetPath || '').trim() ||
      String(resource?.fallbackAssetPath || '').trim(),
    status: String(resource?.status || 'draft'),
    owner: String(resource?.owner || 'content-team').trim() || 'content-team',
    reviewer: String(resource?.reviewer || 'content-lead').trim() || 'content-lead',
    lastReviewedAt: Math.round(
      toNumber(resource?.lastReviewedAt, resource?.updatedAt || Date.now(), 0),
    ),
    changeNote: String(resource?.changeNote || '').trim(),
    updatedAt: Math.round(toNumber(resource?.updatedAt, Date.now(), 0)),
  };
}

async function readJson(filePath: string): Promise<any> {
  const raw = await fs.readFile(filePath, 'utf8');
  return JSON.parse(raw);
}

async function writeJson(filePath: string, payload: unknown): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}

async function ensureManifest(group: string, fallback?: any) {
  const filePath = path.join(CONTENT_ROOT, group, 'v1', 'manifest.json');
  try {
    await fs.access(filePath);
  } catch {
    const seed = fallback || {
      version: '1.0.0',
      group,
      updatedAt: Date.now(),
      resources: [],
    };
    await writeJson(filePath, seed);
  }
}

async function migrateGroup(group: string) {
  const filePath = path.join(CONTENT_ROOT, group, 'v1', 'manifest.json');
  const raw = await readJson(filePath);
  const resources = Array.isArray(raw?.resources) ? raw.resources : [];
  const normalized = resources
    .map((item: unknown) => normalizeResource(item, group))
    .filter((item: unknown): item is NonNullable<typeof item> => Boolean(item));

  normalized.sort((a: { categoryId?: unknown; resourceId?: unknown }, b: typeof a) => {
    if (a.categoryId !== b.categoryId)
      return String(a.categoryId).localeCompare(String(b.categoryId));
    return String(a.resourceId).localeCompare(String(b.resourceId));
  });

  await writeJson(filePath, {
    version: String(raw?.version || '1.0.0'),
    group,
    updatedAt: Date.now(),
    resources: normalized,
  });

  return {
    group,
    count: normalized.length,
    filePath,
  };
}

async function main() {
  await ensureManifest('lounge');
  await ensureManifest('life-theater');
  await ensureManifest('platform-shell');

  const summaries = [] as Array<{ group: string; count: number; filePath: string }>;
  summaries.push(await migrateGroup('lounge'));
  summaries.push(await migrateGroup('life-theater'));
  summaries.push(await migrateGroup('platform-shell'));

  for (const summary of summaries) {
    console.log(
      `[platform-assets:migrate] ${summary.group}: ${summary.count} resources -> ${path.relative(REPO_ROOT, summary.filePath)}`,
    );
  }
  console.log('[platform-assets:migrate] done');
}

main().catch((error) => {
  console.error(
    '[platform-assets:migrate] failed:',
    error instanceof Error ? error.message : String(error),
  );
  process.exitCode = 1;
});
