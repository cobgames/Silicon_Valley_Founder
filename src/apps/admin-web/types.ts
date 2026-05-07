import type { Card, Role, Ending, StatKey } from '@domain/engine/gameTypes';
import type { RulesetManifest } from '@domain/creator/packTypes';
import type { LocaleCode } from '@shared/i18n/types';

// ============================================================================
// Navigation
// ============================================================================

export type AssetCategory = 'roles' | 'cards' | 'endings' | 'stats' | 'platform_resources';

export type SystemAssetProjectId = 'platform-assets';

export type SystemAssetGroup = 'lounge' | 'life-theater' | 'platform-shell';

export const SYSTEM_ASSET_GROUPS: SystemAssetGroup[] = ['lounge', 'life-theater', 'platform-shell'];

export type SystemAssetCategoryId =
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

export const SYSTEM_ASSET_CATEGORIES: SystemAssetCategoryId[] = [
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

export type SystemAssetAlphaMode = 'required' | 'forbidden' | 'optional';

export interface ProjectInfo {
  id: string;
  title: string;
  roleCount: number;
  cardCount: number;
  endingCount: number;
  kind?: 'pgc' | 'system';
}

export interface StatAsset {
  id: string;
  key: StatKey;
  label: string;
  icon: string;
  description: string;
  originalPrompt: string;
}

export interface PlatformResourceAsset {
  id: string;
  resourceId: string;
  group: SystemAssetGroup | string;
  categoryId: SystemAssetCategoryId | string;
  slot: string;
  displayName?: Partial<Record<LocaleCode, string>>;
  localeText: {
    'zh-CN'?: string;
    'en-US'?: string;
  };
  usage: {
    surface: string;
    component: string;
    description: string;
    zIndexHint?: number;
  };
  spec: {
    width: number;
    height: number;
    aspectRatio: string;
    format: 'png' | 'jpg' | 'webp' | 'svg';
    fit: 'contain' | 'cover';
    maxBytes: number;
    retina: number[];
  };
  alpha: {
    mode: SystemAssetAlphaMode;
    chromaKeyColor?: string;
    removeBg: boolean;
    tolerance: number;
    feather: number;
    autoDetectFromCorners: boolean;
  };
  qa: {
    minContrastRatio: number;
    outlineRequired: boolean;
    safePaddingPx: number;
    noTextWatermark: boolean;
  };
  generation: {
    promptTemplate: string;
    negativePrompt?: string;
    stylePreset: string;
  };
  finalize: {
    presetId: string;
  };
  promptTemplate: string;
  fallbackAssetPath?: string;
  currentAssetPath: string;
  status: 'draft' | 'pending' | 'active' | 'archived';
  owner: string;
  reviewer: string;
  lastReviewedAt: number;
  changeNote: string;
  updatedAt: number;
}

// ============================================================================
// Unified asset wrapper
// ============================================================================

export type AssetItem =
  | { type: 'role'; data: Role }
  | { type: 'card'; data: Card }
  | { type: 'ending'; data: Ending }
  | { type: 'stat'; data: StatAsset }
  | { type: 'platform_resource'; data: PlatformResourceAsset };

export function getAssetId(item: AssetItem): string {
  return item.data.id;
}

export function getAssetLabel(item: AssetItem): string {
  switch (item.type) {
    case 'role':
      return item.data.name;
    case 'card':
      return item.data.text.slice(0, 60);
    case 'ending':
      return item.data.title;
    case 'stat':
      return item.data.label;
    case 'platform_resource':
      return (
        item.data.displayName?.['zh-CN'] ||
        item.data.displayName?.['en-US'] ||
        item.data.localeText['zh-CN'] ||
        item.data.localeText['en-US'] ||
        item.data.resourceId
      );
  }
}

export function getAssetCategory(item: AssetItem): string {
  switch (item.type) {
    case 'role':
      return item.data.id;
    case 'card':
      return item.data.category;
    case 'ending':
      return item.data.type;
    case 'stat':
      return item.data.key;
    case 'platform_resource':
      return item.data.categoryId;
  }
}

// ============================================================================
// Prompt & Generation (Phase 2+)
// ============================================================================

export type PromptSlot = 'image' | 'avatar' | 'portrait' | 'background';

export interface PromptVersion {
  version: number;
  originalPrompt: string;
  enhancedPrompt: string;
  negativePrompt?: string;
  model: string;
  timestamp: number;
  isEdited: boolean;
}

export interface ImageVersion {
  promptVersion: number;
  imageIndex: number;
  imageBase64: string;
  thumbnailBase64: string;
  model: string;
  seed?: number | string;
  timestamp: number;
  mimeType?: string;
  originalPath?: string;
  originalAbsolutePath?: string;
}

export type GenerationStatus = 'idle' | 'generating' | 'done' | 'error';
