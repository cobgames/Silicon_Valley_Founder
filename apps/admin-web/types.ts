import type { Card, Role, Ending } from '@/domain/engine/gameTypes';
import type { RulesetManifest } from '@/domain/creator/packTypes';

// ============================================================================
// Navigation
// ============================================================================

export type AssetCategory = 'roles' | 'cards' | 'endings';

export interface ProjectInfo {
  id: string;
  title: string;
  roleCount: number;
  cardCount: number;
  endingCount: number;
}

// ============================================================================
// Unified asset wrapper
// ============================================================================

export type AssetItem =
  | { type: 'role'; data: Role }
  | { type: 'card'; data: Card }
  | { type: 'ending'; data: Ending };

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
  seed?: number;
  timestamp: number;
  mimeType?: string;
  originalPath?: string;
  originalAbsolutePath?: string;
}

export type GenerationStatus = 'idle' | 'generating' | 'done' | 'error';
