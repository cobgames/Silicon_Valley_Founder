import type { PromptGenerationOutput } from '@/services/ai/storage/types';
import type { PromptSlot } from '../types';
import type { StatKey } from '@/domain/engine/gameTypes';

export const LOCAL_PROMPT_COMPOSER_MODEL = 'local-prompt-composer-v1';

interface SlotProfile {
  framing: string;
  composition: string;
  styleFocus: string;
  extraConstraint?: string;
}

interface ProjectStylePreset {
  styleAnchor: string;
  qualityAnchor: string;
  slotConstraints?: Partial<Record<PromptSlot, string>>;
  negativeAdditions?: Partial<Record<PromptSlot, string[]>>;
}

interface RoleColorAnchor {
  name: string;
  hex: string;
}

interface AssetImageContext {
  assetType?: 'role' | 'card' | 'ending' | 'stat';
  assetCategory?: string;
  endingType?: string;
  statKey?: StatKey;
  assetTitle?: string;
  assetNarrative?: string;
  leftChoiceText?: string;
  rightChoiceText?: string;
  statLabels?: Partial<Record<StatKey, string>>;
  statContextSummary?: string;
}

const SLOT_PROFILES: Record<PromptSlot, SlotProfile> = {
  avatar: {
    framing: 'head-and-shoulders portrait',
    composition: '3:4 vertical composition, centered subject, clear facial readability',
    styleFocus: 'strong character identity, controlled expression, clean silhouette',
    extraConstraint: 'single character only, isolated subject, solid flat background color, no environment scene',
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

const PROJECT_STYLE_PRESETS: Record<string, ProjectStylePreset> = {
  'midlife-reboot': {
    styleAnchor: [
      'satirical editorial cartoon illustration',
      'clean 2D line art',
      'thick dark outlines',
      'soft flat shading',
      'warm peach-beige ambience with muted blue-gray accents',
      'expressive yet grounded adult emotion',
    ].join(', '),
    qualityAnchor: [
      'production-ready game illustration',
      'cohesive visual language across avatar, portrait, background, and card art',
      'clear silhouette',
      'readable at mobile size',
    ].join(', '),
    slotConstraints: {
      avatar: 'strict portrait only; no room, no desk, no props around subject; use a role-specific solid flat background color without texture',
      portrait: 'full-body character in a chaotic-but-warm life moment; office/life props allowed; keep humorous tension',
      background: 'character-free background scene in the same cartoon style; storytelling props and depth layers only',
      image: 'decision card scene should keep the same cartoon line style and warm palette continuity',
    },
    negativeAdditions: {
      avatar: ['background scene', 'office interior', 'full-body shot', 'extra character', 'cluttered props', 'transparent background', 'alpha channel cutout', 'checkerboard background'],
      background: ['person', 'face', 'body', 'crowd', 'character portrait'],
    },
  },
};

const MIDLIFE_ROLE_AVATAR_BG_COLOR: Record<string, RoleColorAnchor> = {
  role_mid_manager: { name: 'warm gray orange', hex: '#D8B08A' },
  role_returning_home: { name: 'light beige yellow', hex: '#E9D9A8' },
  role_caregiver: { name: 'soft rose beige', hex: '#DDB8AF' },
  role_legacy_engineer: { name: 'muted steel blue', hex: '#AEBCC9' },
  role_freelancer: { name: 'warm sage', hex: '#B8C2A0' },
  role_system_transfer: { name: 'cool parchment gray', hex: '#C8C4B8' },
  role_former_founder: { name: 'dusk amber brown', hex: '#C79B7A' },
};

const CARD_CATEGORY_SOCIAL_ANCHORS: Record<string, string> = {
  CORE: 'mid-career disruption, layoffs and compensation negotiation pressure',
  FAMILY: 'care burden, generational expectations, emotional labor in households',
  SKILL: 'reskilling anxiety, age pressure, technology replacement fear',
  OPPORTUNITY: 'salary downgrade tradeoff, hidden referral economy, fragile job market',
  HEALTH: 'sub-health, medical costs, delayed self-care among adults',
  RELATION: 'network value, mentorship friction, social capital redistribution',
  WORK: 'organizational politics, KPI pressure, structural uncertainty',
  MONEY: 'mortgage burden, debt cycles, cashflow stress',
  SYSTEM: 'institutional transition and rules mismatch',
};

const ENDING_TYPE_VISUAL_ANCHORS: Record<string, string> = {
  GOOD_END: 'quiet upward closure, earned stability, grounded hope',
  LEGENDARY_END: 'rare breakthrough, dignified spotlight, restrained triumph',
  BAD_END: 'controlled collapse, exhaustion, pause-for-recovery realism',
  NORMAL_END: 'steady continuation, practical compromise, long-game resilience',
  WEIRD_END: 'ironic twist, absurd but believable social coincidence',
  SCIFI_END: 'speculative metaphor layered on real-world pressure',
};

function normalizeText(value: string): string {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function clipText(value: string, maxLen = 180): string {
  const normalized = normalizeText(value);
  if (!normalized) return '';
  if (normalized.length <= maxLen) return normalized;
  return `${normalized.slice(0, maxLen - 1).trim()}…`;
}

function sanitizeOriginalPrompt(originalPrompt: string): string {
  const normalized = normalizeText(originalPrompt);
  if (!normalized) return 'narrative game illustration';
  return /[.!?]$/.test(normalized) ? normalized : `${normalized}.`;
}

function getProjectStylePreset(projectId: string): ProjectStylePreset | null {
  const key = String(projectId || '').trim().toLowerCase();
  return PROJECT_STYLE_PRESETS[key] || null;
}

function getAvatarRoleBgColorAnchor(projectId: string, assetId: string, slot: PromptSlot): string {
  if (slot !== 'avatar') return '';
  if (String(projectId || '').trim().toLowerCase() !== 'midlife-reboot') return '';
  const key = String(assetId || '').trim();
  const anchor = MIDLIFE_ROLE_AVATAR_BG_COLOR[key];
  if (!anchor) return '';
  return `avatar background color anchor: ${anchor.name} (${anchor.hex}), solid flat background only, no gradient, no texture, no environment.`;
}

function getCardCategorySocialAnchor(category: string): string {
  const key = normalizeText(category).toUpperCase();
  return CARD_CATEGORY_SOCIAL_ANCHORS[key] || 'contemporary adult social pressure and real-life tradeoff';
}

function getEndingTypeAnchor(endingType: string): string {
  const key = normalizeText(endingType).toUpperCase();
  return ENDING_TYPE_VISUAL_ANCHORS[key] || 'realistic emotional closure with social context';
}

function buildImageNarrativeAnchor(slot: PromptSlot, context: AssetImageContext): string {
  if (slot !== 'image') return '';
  const statContextLine = context.statContextSummary
    ? `four-axis stat mapping: ${clipText(context.statContextSummary, 320)}.`
    : '';
  if (context.assetType === 'stat') {
    const statKey = clipText(context.statKey || context.assetCategory || '', 40);
    const label = clipText(context.assetTitle || '', 80);
    return [
      'asset type: gameplay stat icon.',
      statKey ? `stat key: ${statKey}.` : '',
      label ? `stat label context: ${label}.` : '',
      statContextLine,
      'composition guidance: single centered icon, bold silhouette, readable at 24-36px, transparent background.',
      'output guidance: icon-only visual, no scene, no characters, no text.',
    ]
      .filter(Boolean)
      .join(' ');
  }
  if (context.assetType === 'card') {
    const categoryAnchor = getCardCategorySocialAnchor(context.assetCategory || '');
    const narrative = clipText(context.assetNarrative || '');
    const leftChoice = clipText(context.leftChoiceText || '', 80);
    const rightChoice = clipText(context.rightChoiceText || '', 80);
    return [
      'asset type: decision event card illustration.',
      `social reality anchor: ${categoryAnchor}.`,
      narrative ? `story beat: ${narrative}.` : '',
      leftChoice || rightChoice
        ? `choice tension: left "${leftChoice || 'N/A'}" vs right "${rightChoice || 'N/A'}".`
        : '',
      statContextLine,
      'composition guidance: depict one decisive moment with one clear protagonist and 2-3 symbolic props; include subtle meme-like metaphor from real social life; avoid empty still-life.',
    ]
      .filter(Boolean)
      .join(' ');
  }

  if (context.assetType === 'ending') {
    const endingTone = getEndingTypeAnchor(context.endingType || '');
    const title = clipText(context.assetTitle || '', 80);
    const narrative = clipText(context.assetNarrative || '');
    return [
      'asset type: ending poster illustration.',
      `ending tone anchor: ${endingTone}.`,
      title ? `ending title context: ${title}.` : '',
      narrative ? `ending message: ${narrative}.` : '',
      statContextLine,
      'composition guidance: iconic closure scene, strong silhouette, symbolic environment, low clutter, emotional readability first.',
    ]
      .filter(Boolean)
      .join(' ');
  }

  return '';
}

function buildImageContextNegative(slot: PromptSlot, context: AssetImageContext): string[] {
  if (slot !== 'image') return [];
  if (context.assetType === 'stat') {
    return [
      'background scene',
      'office interior',
      'human figure',
      'full-body shot',
      'text label',
      'letters',
      'number',
      'ui button',
      'photo realism',
    ];
  }
  if (context.assetType === 'card') {
    return [
      'empty still-life only',
      'no protagonist',
      'crowded collage',
      'small unreadable focal point',
    ];
  }
  if (context.assetType === 'ending') {
    return [
      'multi-panel comic layout',
      'busy crowd scene',
      'chaotic clutter',
      'weak silhouette',
    ];
  }
  return [];
}

function buildStatAxisAnchor(context: AssetImageContext): string {
  const labels = context.statLabels || {};
  const money = normalizeText(labels.money || 'cashflow');
  const sanity = normalizeText(labels.sanity || 'stability');
  const team = normalizeText(labels.team || 'support');
  const hype = normalizeText(labels.hype || 'visibility');
  return `core gameplay axes: ${money}, ${sanity}, ${team}, ${hype}; visual storytelling should imply pressure or relief on these four axes.`;
}

function buildNegativePrompt(slot: PromptSlot, preset?: ProjectStylePreset | null): string {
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
  if (preset?.negativeAdditions?.[slot]) {
    base.push(...preset.negativeAdditions[slot]!);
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
  assetType?: 'role' | 'card' | 'ending' | 'stat';
  assetCategory?: string;
  endingType?: string;
  statKey?: StatKey;
  assetTitle?: string;
  assetNarrative?: string;
  leftChoiceText?: string;
  rightChoiceText?: string;
  statLabels?: Partial<Record<StatKey, string>>;
  statContextSummary?: string;
}

export function composePromptLocally(input: LocalPromptComposeInput): PromptGenerationOutput {
  const slotProfile = SLOT_PROFILES[input.slot];
  const preset = getProjectStylePreset(input.projectId);
  const original = sanitizeOriginalPrompt(input.originalPrompt);
  const styleAnchor = [
    `game style anchor: ${normalizeText(input.gameStyle) || input.projectId}.`,
    `theme anchor: ${normalizeText(input.themeId) || 'default'}.`,
    preset ? `project visual preset: ${preset.styleAnchor}.` : '',
  ]
    .filter(Boolean)
    .join(' ');
  const qualityAnchor = preset?.qualityAnchor
    ? `${preset.qualityAnchor}.`
    : 'high-detail digital illustration, cinematic but grounded lighting, cohesive low-saturation palette, production-ready game asset.';
  const noUiAnchor = 'no UI chrome, no subtitle text, no watermark.';
  const projectSlotConstraint = preset?.slotConstraints?.[input.slot]
    ? `${preset.slotConstraints[input.slot]}.`
    : '';
  const isStatIconAsset = input.assetType === 'stat' && input.slot === 'image';
  const slotConstraint = isStatIconAsset
    ? 'strict icon mode: single icon only, transparent background, no text, no decorative border frame, no environment scene.'
    : projectSlotConstraint;
  const roleColorAnchor = getAvatarRoleBgColorAnchor(input.projectId, input.assetId, input.slot);
  const imageNarrativeAnchor = buildImageNarrativeAnchor(input.slot, {
    assetType: input.assetType,
    assetCategory: input.assetCategory,
    endingType: input.endingType,
    statKey: input.statKey,
    assetTitle: input.assetTitle,
    assetNarrative: input.assetNarrative,
    leftChoiceText: input.leftChoiceText,
    rightChoiceText: input.rightChoiceText,
    statLabels: input.statLabels,
    statContextSummary: input.statContextSummary,
  });
  const statAxisAnchor = buildStatAxisAnchor({
    statLabels: input.statLabels,
  });

  const enhancedPrompt = [
    original,
    styleAnchor,
    `slot intent: ${slotProfile.framing}.`,
    `composition: ${slotProfile.composition}.`,
    `style focus: ${slotProfile.styleFocus}.`,
    slotProfile.extraConstraint ? `${slotProfile.extraConstraint}.` : '',
    slotConstraint,
    statAxisAnchor,
    roleColorAnchor,
    imageNarrativeAnchor,
    qualityAnchor,
    noUiAnchor,
  ]
    .filter(Boolean)
    .join(' ');

  const negativePromptBase = buildNegativePrompt(input.slot, preset);
  const negativeContext = buildImageContextNegative(input.slot, {
    assetType: input.assetType,
    assetCategory: input.assetCategory,
    endingType: input.endingType,
    assetTitle: input.assetTitle,
    assetNarrative: input.assetNarrative,
    leftChoiceText: input.leftChoiceText,
    rightChoiceText: input.rightChoiceText,
  });

  return {
    enhancedPrompt,
    negativePrompt: [negativePromptBase, ...negativeContext].filter(Boolean).join(', '),
  };
}
