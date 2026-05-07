import type { LocaleCode } from '@shared/i18n/types';
import { normalizeLocale } from '@shared/i18n/types';

export type PlatformAssetStatus = 'draft' | 'pending' | 'active' | 'archived';
export type PlatformAssetCategoryId =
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

export type PlatformAssetAlphaMode = 'required' | 'forbidden' | 'optional';

export interface PlatformAssetUsage {
  surface: string;
  component: string;
  description: string;
  zIndexHint?: number;
}

export interface PlatformAssetSpec {
  width: number;
  height: number;
  aspectRatio: string;
  format: 'png' | 'jpg' | 'webp' | 'svg';
  fit: 'contain' | 'cover';
  maxBytes: number;
  retina: number[];
}

export interface PlatformAssetAlphaRule {
  mode: PlatformAssetAlphaMode;
  chromaKeyColor?: string;
  removeBg: boolean;
  tolerance: number;
  feather: number;
  autoDetectFromCorners: boolean;
}

export interface PlatformAssetQaRule {
  minContrastRatio: number;
  outlineRequired: boolean;
  safePaddingPx: number;
  noTextWatermark: boolean;
}

export interface PlatformAssetGenerationRule {
  promptTemplate: string;
  negativePrompt?: string;
  stylePreset: string;
}

export interface PlatformAssetFinalizeRule {
  presetId: string;
}

export interface PlatformAssetEntry {
  resourceId: string;
  group: string;
  categoryId: PlatformAssetCategoryId;
  slot: string;
  displayName: Partial<Record<LocaleCode, string>>;
  localeText: Partial<Record<LocaleCode, string>>;
  usage: PlatformAssetUsage;
  spec: PlatformAssetSpec;
  alpha: PlatformAssetAlphaRule;
  qa: PlatformAssetQaRule;
  generation: PlatformAssetGenerationRule;
  finalize: PlatformAssetFinalizeRule;
  promptTemplate: string;
  fallbackAssetPath: string;
  currentAssetPath: string;
  status: PlatformAssetStatus;
  owner: string;
  reviewer: string;
  lastReviewedAt: number;
  changeNote: string;
  updatedAt: number;
}

export interface PlatformAssetManifest {
  version: string;
  group: string;
  updatedAt: number;
  resources: PlatformAssetEntry[];
}

const SUPPORTED_GROUPS = ['lounge', 'life-theater', 'platform-shell'] as const;
const CATEGORY_SET = new Set<PlatformAssetCategoryId>([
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

const manifestModules = import.meta.glob('@content/platform-assets/*/v*/manifest.json', {
  eager: true,
}) as Record<string, { default: unknown }>;

const PLATFORM_MANIFEST_OVERRIDE_KEY_PREFIX = 'sanctuary_platform_manifest_';

function parseVersion(filePath: string): number {
  const matched = filePath.match(/\/v(\d+)\//);
  if (!matched?.[1]) return 0;
  return Number(matched[1]) || 0;
}

function extractGroup(filePath: string): string | null {
  const matched = filePath.match(/\/content\/platform-assets\/([^/]+)\//);
  return matched?.[1] || null;
}

function normalizeLocaleText(input: unknown): Partial<Record<LocaleCode, string>> {
  if (!input || typeof input !== 'object') return {};
  const row = input as Record<string, unknown>;
  const out: Partial<Record<LocaleCode, string>> = {};
  if (typeof row['zh-CN'] === 'string' && row['zh-CN'].trim()) {
    out['zh-CN'] = row['zh-CN'].trim();
  }
  if (typeof row['en-US'] === 'string' && row['en-US'].trim()) {
    out['en-US'] = row['en-US'].trim();
  }
  return out;
}

function toFiniteNumber(
  value: unknown,
  fallback: number,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY,
): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function normalizeRetina(input: unknown): number[] {
  if (!Array.isArray(input)) return [1, 2];
  const values = input
    .map((item) => Number(item))
    .filter((item) => Number.isFinite(item) && item > 0)
    .map((item) => Math.round(item));
  if (values.length === 0) return [1, 2];
  return Array.from(new Set(values)).sort((a, b) => a - b);
}

function inferCategoryId(
  resourceId: string,
  slot: string,
  rawCategory: unknown,
): PlatformAssetCategoryId {
  const explicit = String(rawCategory || '').trim() as PlatformAssetCategoryId;
  if (CATEGORY_SET.has(explicit)) return explicit;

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

function defaultSpecByCategory(categoryId: PlatformAssetCategoryId): PlatformAssetSpec {
  switch (categoryId) {
    case 'mood_icon':
    case 'mood_icon_active':
      return {
        width: 128,
        height: 128,
        aspectRatio: '1:1',
        format: 'png',
        fit: 'contain',
        maxBytes: 120 * 1024,
        retina: [1, 2],
      };
    case 'gift_sticker':
      return {
        width: 256,
        height: 256,
        aspectRatio: '1:1',
        format: 'png',
        fit: 'contain',
        maxBytes: 280 * 1024,
        retina: [1, 2],
      };
    case 'gift_fx':
      return {
        width: 512,
        height: 512,
        aspectRatio: '1:1',
        format: 'png',
        fit: 'contain',
        maxBytes: 420 * 1024,
        retina: [1, 2],
      };
    case 'brand_logo':
      return {
        width: 512,
        height: 512,
        aspectRatio: '1:1',
        format: 'png',
        fit: 'contain',
        maxBytes: 240 * 1024,
        retina: [1, 2],
      };
    case 'lounge_overlay':
      return {
        width: 1200,
        height: 675,
        aspectRatio: '16:9',
        format: 'png',
        fit: 'cover',
        maxBytes: 560 * 1024,
        retina: [1, 2],
      };
    case 'official_cover':
    case 'lounge_state':
    case 'about_illustration':
    case 'empty_state':
    case 'fallback_cover':
    default:
      return {
        width: 1200,
        height: 675,
        aspectRatio: '16:9',
        format: categoryId === 'about_illustration' ? 'jpg' : 'webp',
        fit: 'cover',
        maxBytes: 760 * 1024,
        retina: [1, 2],
      };
  }
}

function defaultAlphaByCategory(categoryId: PlatformAssetCategoryId): PlatformAssetAlphaRule {
  if (
    categoryId === 'mood_icon' ||
    categoryId === 'mood_icon_active' ||
    categoryId === 'gift_sticker' ||
    categoryId === 'gift_fx' ||
    categoryId === 'brand_logo'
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
    categoryId === 'official_cover' ||
    categoryId === 'lounge_state' ||
    categoryId === 'empty_state' ||
    categoryId === 'about_illustration' ||
    categoryId === 'fallback_cover'
  ) {
    return {
      mode: 'forbidden',
      chromaKeyColor: '',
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

function defaultUsage(
  group: string,
  categoryId: PlatformAssetCategoryId,
  resourceId: string,
): PlatformAssetUsage {
  const baseComponent =
    group === 'life-theater'
      ? 'apps/life-theater-web/LifeTheaterApp.tsx'
      : group === 'platform-shell'
        ? 'apps/platform-web/PlatformRouter.tsx'
        : 'views/LoungeView.tsx';

  const surface =
    categoryId === 'official_cover'
      ? 'explore_featured'
      : categoryId === 'mood_icon' || categoryId === 'mood_icon_active'
        ? 'lounge_mood_bar'
        : categoryId === 'gift_sticker' || categoryId === 'gift_fx'
          ? 'lounge_card'
          : categoryId === 'brand_logo'
            ? 'life_theater_home'
            : 'platform_surface';

  return {
    surface,
    component: baseComponent,
    description: `${resourceId} 在 ${surface} 场景使用。`,
    zIndexHint: categoryId === 'gift_fx' ? 20 : undefined,
  };
}

function defaultQaRule(categoryId: PlatformAssetCategoryId): PlatformAssetQaRule {
  return {
    minContrastRatio: categoryId === 'mood_icon' || categoryId === 'mood_icon_active' ? 3.8 : 2.6,
    outlineRequired:
      categoryId === 'mood_icon' ||
      categoryId === 'mood_icon_active' ||
      categoryId === 'gift_sticker',
    safePaddingPx: categoryId === 'gift_sticker' ? 8 : 6,
    noTextWatermark: true,
  };
}

function defaultFinalizeRule(categoryId: PlatformAssetCategoryId): PlatformAssetFinalizeRule {
  if (categoryId === 'mood_icon' || categoryId === 'mood_icon_active') {
    return { presetId: 'icon_chroma_cutout' };
  }
  if (categoryId === 'gift_sticker' || categoryId === 'gift_fx') {
    return { presetId: 'sticker_chroma_cutout' };
  }
  if (
    categoryId === 'official_cover' ||
    categoryId === 'lounge_state' ||
    categoryId === 'empty_state'
  ) {
    return { presetId: 'cover_16_9' };
  }
  if (categoryId === 'brand_logo') {
    return { presetId: 'brand_transparent' };
  }
  return { presetId: 'platform_default' };
}

function normalizeResource(input: unknown, fallbackGroup: string): PlatformAssetEntry | null {
  if (!input || typeof input !== 'object') return null;
  const row = input as Record<string, unknown>;
  const resourceId = String(row.resourceId || '').trim();
  if (!resourceId) return null;

  const group = String(row.group || fallbackGroup || '').trim() || fallbackGroup;
  const slot = String(row.slot || '').trim() || 'generic';
  const categoryId = inferCategoryId(resourceId, slot, row.categoryId);

  const displayName = normalizeLocaleText(row.displayName || row.localeText || {});
  const localeText = normalizeLocaleText(row.localeText || row.displayName || {});
  const promptTemplate = String(
    row.promptTemplate || (row.generation as any)?.promptTemplate || '',
  ).trim();

  const specBase = defaultSpecByCategory(categoryId);
  const incomingSpec = (row.spec && typeof row.spec === 'object' ? row.spec : {}) as Record<
    string,
    unknown
  >;
  const spec: PlatformAssetSpec = {
    width: Math.round(toFiniteNumber(incomingSpec.width, specBase.width, 16, 4096)),
    height: Math.round(toFiniteNumber(incomingSpec.height, specBase.height, 16, 4096)),
    aspectRatio: String(incomingSpec.aspectRatio || specBase.aspectRatio || '1:1'),
    format:
      (String(incomingSpec.format || specBase.format) as PlatformAssetSpec['format']) ||
      specBase.format,
    fit: (String(incomingSpec.fit || specBase.fit) as PlatformAssetSpec['fit']) || specBase.fit,
    maxBytes: Math.round(
      toFiniteNumber(incomingSpec.maxBytes, specBase.maxBytes, 1, 10 * 1024 * 1024),
    ),
    retina: normalizeRetina(incomingSpec.retina || specBase.retina),
  };

  const alphaBase = defaultAlphaByCategory(categoryId);
  const incomingAlpha = (row.alpha && typeof row.alpha === 'object' ? row.alpha : {}) as Record<
    string,
    unknown
  >;
  const alpha: PlatformAssetAlphaRule = {
    mode:
      (String(incomingAlpha.mode || alphaBase.mode) as PlatformAssetAlphaMode) || alphaBase.mode,
    chromaKeyColor:
      String(incomingAlpha.chromaKeyColor || alphaBase.chromaKeyColor || '').trim() || undefined,
    removeBg: incomingAlpha.removeBg == null ? alphaBase.removeBg : Boolean(incomingAlpha.removeBg),
    tolerance: Math.round(toFiniteNumber(incomingAlpha.tolerance, alphaBase.tolerance, 0, 255)),
    feather: Math.round(toFiniteNumber(incomingAlpha.feather, alphaBase.feather, 0, 255)),
    autoDetectFromCorners:
      incomingAlpha.autoDetectFromCorners == null
        ? alphaBase.autoDetectFromCorners
        : Boolean(incomingAlpha.autoDetectFromCorners),
  };

  const qaBase = defaultQaRule(categoryId);
  const incomingQa = (row.qa && typeof row.qa === 'object' ? row.qa : {}) as Record<
    string,
    unknown
  >;
  const qa: PlatformAssetQaRule = {
    minContrastRatio: Number(
      toFiniteNumber(incomingQa.minContrastRatio, qaBase.minContrastRatio, 1, 21).toFixed(2),
    ),
    outlineRequired:
      incomingQa.outlineRequired == null
        ? qaBase.outlineRequired
        : Boolean(incomingQa.outlineRequired),
    safePaddingPx: Math.round(
      toFiniteNumber(incomingQa.safePaddingPx, qaBase.safePaddingPx, 0, 64),
    ),
    noTextWatermark:
      incomingQa.noTextWatermark == null
        ? qaBase.noTextWatermark
        : Boolean(incomingQa.noTextWatermark),
  };

  const usageBase = defaultUsage(group, categoryId, resourceId);
  const incomingUsage = (row.usage && typeof row.usage === 'object' ? row.usage : {}) as Record<
    string,
    unknown
  >;
  const usage: PlatformAssetUsage = {
    surface: String(incomingUsage.surface || usageBase.surface || '').trim() || usageBase.surface,
    component:
      String(incomingUsage.component || usageBase.component || '').trim() || usageBase.component,
    description:
      String(incomingUsage.description || usageBase.description || '').trim() ||
      usageBase.description,
    zIndexHint:
      incomingUsage.zIndexHint == null
        ? usageBase.zIndexHint
        : Math.round(toFiniteNumber(incomingUsage.zIndexHint, 0, -1000, 1000)),
  };

  const incomingGeneration = (
    row.generation && typeof row.generation === 'object' ? row.generation : {}
  ) as Record<string, unknown>;
  const generation: PlatformAssetGenerationRule = {
    promptTemplate: String(incomingGeneration.promptTemplate || promptTemplate).trim(),
    negativePrompt: String(incomingGeneration.negativePrompt || '').trim() || undefined,
    stylePreset:
      String(incomingGeneration.stylePreset || 'platform_default').trim() || 'platform_default',
  };

  const incomingFinalize = (
    row.finalize && typeof row.finalize === 'object' ? row.finalize : {}
  ) as Record<string, unknown>;
  const finalize: PlatformAssetFinalizeRule = {
    presetId: String(incomingFinalize.presetId || defaultFinalizeRule(categoryId).presetId).trim(),
  };

  const fallbackAssetPath = String(row.fallbackAssetPath || '').trim();
  const currentAssetPath = String(row.currentAssetPath || '').trim() || fallbackAssetPath;

  return {
    resourceId,
    group,
    categoryId,
    slot,
    displayName,
    localeText,
    usage,
    spec,
    alpha,
    qa,
    generation,
    finalize,
    promptTemplate: generation.promptTemplate,
    fallbackAssetPath,
    currentAssetPath,
    status: (String(row.status || 'draft').trim() as PlatformAssetStatus) || 'draft',
    owner: String(row.owner || 'content-team').trim() || 'content-team',
    reviewer: String(row.reviewer || 'content-lead').trim() || 'content-lead',
    lastReviewedAt: Math.round(
      toFiniteNumber(row.lastReviewedAt, Number(row.updatedAt || Date.now()), 0),
    ),
    changeNote: String(row.changeNote || '').trim(),
    updatedAt: Math.round(toFiniteNumber(row.updatedAt, Date.now(), 0)),
  };
}

function normalizeManifest(input: unknown, fallbackGroup: string): PlatformAssetManifest {
  const row = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const resourcesInput = Array.isArray(row.resources) ? row.resources : [];
  return {
    version: String(row.version || '1.0.0'),
    group: String(row.group || fallbackGroup || '').trim() || fallbackGroup,
    updatedAt: Number(row.updatedAt || Date.now()),
    resources: resourcesInput
      .map((item) => normalizeResource(item, fallbackGroup))
      .filter((item): item is PlatformAssetEntry => Boolean(item)),
  };
}

const manifestsByGroup: Record<string, PlatformAssetManifest> = {};
const manifestVersionByGroup: Record<string, number> = {};
for (const [file, mod] of Object.entries(manifestModules)) {
  const group = extractGroup(file);
  if (!group) continue;
  const nextVersion = parseVersion(file);
  const currentVersion = manifestVersionByGroup[group] ?? -1;
  if (nextVersion < currentVersion) continue;
  manifestsByGroup[group] = normalizeManifest(mod.default, group);
  manifestVersionByGroup[group] = nextVersion;
}

const OFFICIAL_TITLES: Record<string, Record<LocaleCode, string>> = {
  'renjian-shuangcheng': {
    'zh-CN': '人间双程',
    'en-US': 'When We Grow Old',
  },
  'midlife-reboot': {
    'zh-CN': '中年再启',
    'en-US': 'Midlife Reboot',
  },
  'sv-founder': {
    'zh-CN': '硅谷创业者',
    'en-US': 'Silicon Valley Founder',
  },
  'warring-realms': {
    'zh-CN': '诸国权谋',
    'en-US': 'Warring Realms',
  },
};

const OFFICIAL_COVER_FALLBACK: Record<string, string> = {
  'renjian-shuangcheng': '/Assets/life-theater/life-theater-bg-midlife-placeholder.png',
  'midlife-reboot': '/Assets/life-theater/life-theater-bg-midlife-placeholder.png',
  'sv-founder': '/Assets/life-theater/life-theater-bg-sv-placeholder.png',
  'warring-realms': '/Assets/life-theater/life-theater-bg-warring-placeholder.png',
};

function readPlatformManifestOverride(group: string): PlatformAssetManifest | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(`${PLATFORM_MANIFEST_OVERRIDE_KEY_PREFIX}${group}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const normalized = normalizeManifest(parsed, group);
    manifestsByGroup[group] = normalized;
    return normalized;
  } catch {
    return null;
  }
}

export function listPlatformAssetGroups(): string[] {
  const discovered = new Set<string>(Object.keys(manifestsByGroup));
  SUPPORTED_GROUPS.forEach((group) => discovered.add(group));
  const ordered: string[] = [];
  SUPPORTED_GROUPS.forEach((group) => {
    if (discovered.has(group)) ordered.push(group);
  });
  for (const group of Array.from(discovered).sort()) {
    if (!ordered.includes(group)) {
      ordered.push(group);
    }
  }
  return ordered;
}

export function getPlatformAssetManifest(group = 'lounge'): PlatformAssetManifest {
  const safeGroup = String(group || 'lounge').trim() || 'lounge';
  if (typeof window !== 'undefined') {
    const override = readPlatformManifestOverride(safeGroup);
    if (override) return override;
  }
  const manifest = manifestsByGroup[safeGroup];
  if (manifest) return manifest;
  return {
    version: '1.0.0',
    group: safeGroup,
    updatedAt: Date.now(),
    resources: [],
  };
}

export function persistPlatformManifestOverride(
  group: string,
  manifest: PlatformAssetManifest,
): void {
  const safeGroup = String(group || '').trim() || 'lounge';
  const normalized = normalizeManifest(manifest, safeGroup);
  manifestsByGroup[safeGroup] = normalized;
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      `${PLATFORM_MANIFEST_OVERRIDE_KEY_PREFIX}${safeGroup}`,
      JSON.stringify(normalized),
    );
  } catch {
    // Ignore localStorage write failures.
  }
}

export function listPlatformAssets(group = 'lounge'): PlatformAssetEntry[] {
  return [...getPlatformAssetManifest(group).resources].sort((a, b) => {
    if (a.categoryId !== b.categoryId) return a.categoryId.localeCompare(b.categoryId);
    if (a.slot !== b.slot) return a.slot.localeCompare(b.slot);
    return a.resourceId.localeCompare(b.resourceId);
  });
}

export function listAllPlatformAssets(): PlatformAssetEntry[] {
  return listPlatformAssetGroups().flatMap((group) => listPlatformAssets(group));
}

export function getPlatformAssetById(
  resourceId: string,
  group?: string,
): PlatformAssetEntry | null {
  const target = String(resourceId || '').trim();
  if (!target) return null;

  if (group) {
    return (
      getPlatformAssetManifest(group).resources.find((item) => item.resourceId === target) || null
    );
  }

  for (const nextGroup of listPlatformAssetGroups()) {
    const hit = getPlatformAssetManifest(nextGroup).resources.find(
      (item) => item.resourceId === target,
    );
    if (hit) return hit;
  }
  return null;
}

export function resolvePlatformAssetPath(
  resourceId: string,
  options?: {
    group?: string;
    fallback?: string;
  },
): string {
  const fallback = options?.fallback || '';
  const hit = getPlatformAssetById(resourceId, options?.group);
  if (hit?.currentAssetPath) return hit.currentAssetPath;
  if (hit?.fallbackAssetPath) return hit.fallbackAssetPath;
  return fallback;
}

type MoodType = 'peaceful' | 'dreamy' | 'warm' | 'blue' | 'healing' | 'awe';

const MOOD_RESOURCE_BASE: Record<MoodType, string> = {
  peaceful: 'mood_icon_peaceful',
  dreamy: 'mood_icon_dreamy',
  warm: 'mood_icon_warm',
  blue: 'mood_icon_blue',
  healing: 'mood_icon_healing',
  awe: 'mood_icon_awe',
};

const STICKER_RESOURCE_BY_STICKER_ID: Record<string, string> = {
  's-tea': 'gift_sticker_visual_01',
  's-cloud': 'gift_sticker_visual_02',
  's-book': 'gift_sticker_visual_03',
  's-fox': 'gift_sticker_visual_04',
  's-disk': 'gift_sticker_visual_05',
  's-bot': 'gift_sticker_visual_06',
  's-alien': 'gift_sticker_visual_07',
  's-hacker': 'gift_sticker_visual_08',
  's-taxi': 'gift_sticker_visual_09',
  's-ramen': 'gift_sticker_visual_10',
  's-tower': 'gift_sticker_visual_11',
};

const STICKER_RESOURCE_BY_EMOJI: Record<string, string> = {
  '🍵': 'gift_sticker_visual_01',
  '☁️': 'gift_sticker_visual_02',
  '📖': 'gift_sticker_visual_03',
  '🦊': 'gift_sticker_visual_04',
  '💾': 'gift_sticker_visual_05',
  '🤖': 'gift_sticker_visual_06',
  '👾': 'gift_sticker_visual_07',
  '🐱‍💻': 'gift_sticker_visual_08',
  '🚕': 'gift_sticker_visual_09',
  '🍜': 'gift_sticker_visual_10',
  '🗼': 'gift_sticker_visual_11',
};

export function resolveMoodIconPath(
  moodType: MoodType,
  options?: {
    active?: boolean;
    fallback?: string;
  },
): string {
  const base = MOOD_RESOURCE_BASE[moodType];
  if (!base) return options?.fallback || '';
  const resourceId = options?.active ? `${base}_active` : base;
  return resolvePlatformAssetPath(resourceId, {
    group: 'lounge',
    fallback: options?.fallback || '',
  });
}

export function resolveGiftStickerPath(stickerIdOrResourceId: string, fallback = ''): string {
  const raw = String(stickerIdOrResourceId || '').trim();
  if (!raw) return fallback;
  const resourceId = raw.startsWith('gift_sticker_visual_')
    ? raw
    : STICKER_RESOURCE_BY_STICKER_ID[raw] || STICKER_RESOURCE_BY_EMOJI[raw] || '';
  if (!resourceId) return fallback;
  return resolvePlatformAssetPath(resourceId, { group: 'lounge', fallback });
}

export function resolveSystemAssetDisplayName(
  entry: PlatformAssetEntry,
  locale: LocaleCode,
  fallback?: string,
): string {
  const normalizedLocale = normalizeLocale(locale) ?? 'zh-CN';
  return (
    entry.displayName[normalizedLocale] ||
    entry.localeText[normalizedLocale] ||
    entry.displayName['zh-CN'] ||
    entry.localeText['zh-CN'] ||
    fallback ||
    entry.resourceId
  );
}

export function resolveOfficialProjectTitle(
  projectId: string,
  locale: LocaleCode,
  fallback?: string,
): string {
  const normalizedLocale = normalizeLocale(locale) ?? 'zh-CN';
  const localized = OFFICIAL_TITLES[projectId]?.[normalizedLocale];
  if (localized) return localized;
  return OFFICIAL_TITLES[projectId]?.['zh-CN'] || fallback || '';
}

export function resolveOfficialProjectCover(projectId: string, fallback?: string): string {
  const fromManifest = resolvePlatformAssetPath(`official_cover_${projectId}`, {
    group: 'lounge',
    fallback: '',
  });
  if (fromManifest) return fromManifest;
  const fallbackFromSystem = resolvePlatformAssetPath('fallback_cover_default', {
    group: 'platform-shell',
    fallback: '',
  });
  if (fallbackFromSystem) return fallbackFromSystem;
  return (
    fallback ||
    OFFICIAL_COVER_FALLBACK[projectId] ||
    '/Assets/life-theater/life-theater-bg-midlife-placeholder.png'
  );
}

export function listOfficialProjectIds(): string[] {
  return Object.keys(OFFICIAL_TITLES);
}
