import type { PromptGenerationOutput } from '@/services/ai/storage/types';
import type { PromptSlot } from '../types';

export const LOCAL_PROMPT_COMPOSER_MODEL = 'local-prompt-composer-v1';

interface SlotProfile {
  framing: string;
  composition: string;
  styleFocus: string;
  extraConstraint?: string;
}

const SLOT_PROFILES: Record<PromptSlot, SlotProfile> = {
  avatar: {
    framing: 'head-and-shoulders portrait',
    composition: '3:4 vertical composition, centered subject, clear facial readability',
    styleFocus: 'strong character identity, controlled expression, clean silhouette',
  },
  portrait: {
    framing: 'full-body character illustration',
    composition: '3:4 vertical composition, subject centered with readable pose',
    styleFocus: 'costume details and body language should support narrative role',
  },
  background: {
    framing: 'environment concept art',
    composition: '9:16 vertical composition, layered depth, playable space feeling',
    styleFocus: 'scene storytelling through props and lighting',
    extraConstraint: 'no people or characters in scene',
  },
  image: {
    framing: 'narrative game card key art',
    composition: '1:1 composition, clear focal point, high readability in small card view',
    styleFocus: 'strong emotional beat aligned with decision moment',
  },
};

function normalizeText(value: string): string {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeOriginalPrompt(originalPrompt: string): string {
  const normalized = normalizeText(originalPrompt);
  if (!normalized) return 'narrative game illustration';
  return /[.!?]$/.test(normalized) ? normalized : `${normalized}.`;
}

function buildNegativePrompt(slot: PromptSlot): string {
  const base = [
    'low quality',
    'blurry',
    'pixelated',
    'watermark',
    'logo',
    'signature',
    'text overlay',
    'caption',
    'ui elements',
    'duplicate face',
    'deformed anatomy',
    'oversaturated neon colors',
  ];
  if (slot === 'background') {
    base.push('human figure', 'character portrait');
  }
  return base.join(', ');
}

export interface LocalPromptComposeInput {
  projectId: string;
  assetId: string;
  slot: PromptSlot;
  originalPrompt: string;
  gameStyle: string;
  themeId: string;
}

export function composePromptLocally(input: LocalPromptComposeInput): PromptGenerationOutput {
  const slotProfile = SLOT_PROFILES[input.slot];
  const original = sanitizeOriginalPrompt(input.originalPrompt);
  const styleAnchor = `game style anchor: ${normalizeText(input.gameStyle) || input.projectId}. theme anchor: ${normalizeText(input.themeId) || 'default'}.`;
  const qualityAnchor = 'high-detail digital illustration, cinematic but grounded lighting, cohesive low-saturation palette, production-ready game asset.';
  const noUiAnchor = 'no UI chrome, no subtitle text, no watermark.';

  const enhancedPrompt = [
    original,
    styleAnchor,
    `slot intent: ${slotProfile.framing}.`,
    `composition: ${slotProfile.composition}.`,
    `style focus: ${slotProfile.styleFocus}.`,
    slotProfile.extraConstraint ? `${slotProfile.extraConstraint}.` : '',
    qualityAnchor,
    noUiAnchor,
  ]
    .filter(Boolean)
    .join(' ');

  return {
    enhancedPrompt,
    negativePrompt: buildNegativePrompt(input.slot),
  };
}

