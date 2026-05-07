import type { RulesetManifest } from '@domain/creator/packTypes';
import type { StatKey } from '@domain/engine/gameTypes';
import { STAT_KEYS, getStatAssetId } from '@core/statAssets';
import type { StatAsset } from '../types';
import { getPromptStatLabels } from './statPromptContext';
import { resolveProjectGameStyle } from './projectStyleProfile';

const STAT_VISUAL_GUIDES: Record<
  StatKey,
  {
    fallbackLabel: string;
    description: string;
    subject: string;
    accent: string;
    narrativeIntent?: string;
    constraints?: string[];
  }
> = {
  money: {
    fallbackLabel: '现金流',
    description: '反映收入、支出与现金安全垫。',
    subject: 'a leather briefcase with subtle cash signal',
    accent: 'warm olive-gold',
    narrativeIntent: 'show financial safety margin and breathing room',
  },
  sanity: {
    fallbackLabel: '稳定性',
    description: '反映压力承受、心态和节奏平衡。',
    subject: 'a calm bubble cluster with soft reflective highlights',
    accent: 'powder cyan',
    narrativeIntent: 'show emotional stability under pressure',
  },
  team: {
    fallbackLabel: '支持度',
    description: '反映协作支持、社会关系与可用资源。',
    subject: 'an interlocking puzzle piece with a friendly curve',
    accent: 'muted lime green',
    narrativeIntent: 'show trust and collaboration reliability',
  },
  hype: {
    fallbackLabel: '能见度',
    description: '反映曝光度、影响力与话题扩散。',
    subject: 'a compact megaphone with clear directional energy',
    accent: 'amber orange',
    narrativeIntent: 'show public visibility and amplification momentum',
  },
};

const PROJECT_STAT_VISUAL_OVERRIDES: Record<
  string,
  Partial<
    Record<
      StatKey,
      Partial<{
        description: string;
        subject: string;
        accent: string;
        narrativeIntent: string;
        constraints: string[];
      }>
    >
  >
> = {
  'midlife-reboot': {
    money: {
      subject: 'an emergency savings envelope beside a work briefcase and monthly budget ledger',
      narrativeIntent: 'show practical cash buffer for real-life household risk',
    },
    sanity: {
      subject: 'a calm heartbeat ring around a tea cup and soft breathing bubbles',
      narrativeIntent: 'show stable rhythm and stress recovery capacity',
    },
    team: {
      subject: 'supportive hands stabilizing interlocked puzzle pieces',
      narrativeIntent: 'show dependable support system from family and peers',
    },
    hype: {
      subject: 'a focused desk lamp and subtle mic symbol highlighting a resume card',
      narrativeIntent: 'show low-noise but effective visibility in job market',
    },
  },
  'sv-founder': {
    money: {
      subject: 'flying cash stack strapped to a tiny startup rocket with exaggerated meme energy',
      accent: 'neon cash green with yellow pop',
      narrativeIntent: 'show chaotic fundraising and cash burn tension',
    },
    sanity: {
      subject: 'a cracked brain-battery hybrid with coffee drip and reset bolt',
      accent: 'electric cyan with cool violet edge',
      narrativeIntent: 'show burnout risk and mental load in startup grind',
    },
    team: {
      subject: 'three cofounder silhouettes connected by a noisy node ring and handshake core',
      accent: 'fresh lime with teal support',
      narrativeIntent: 'show fragile but high-leverage founder collaboration',
    },
    hype: {
      subject: 'a trending rocket trail with notification bursts and spotlight ring',
      accent: 'hot orange with red accent',
      narrativeIntent: 'show virality momentum and attention economy pressure',
    },
  },
  'warring-realms': {
    money: {
      description: '反映军饷、粮草与国库可持续性。',
      subject: 'a bronze treasury chest with coin stacks and grain tally scroll',
      accent: 'bronze gold',
      narrativeIntent: 'show wartime logistics and treasury endurance',
      constraints: ['no modern currency symbol', 'no modern office objects'],
    },
    sanity: {
      description: '反映民心与内政稳定。',
      subject: 'a protected lantern flame held by many hands above city walls',
      accent: 'slate blue',
      narrativeIntent: 'show public support and social stability under conflict',
      constraints: ['no sci-fi glow effects', 'avoid modern psychology symbols'],
    },
    team: {
      description: '反映盟友、部曲与军阵协同。',
      subject: 'crossed alliance war banners bound by a wax-sealed knot',
      accent: 'jade green',
      narrativeIntent: 'show alliance cohesion and banner loyalty',
      constraints: ['no puzzle icon shape', 'no modern team avatar glyph'],
    },
    hype: {
      description: '反映正统名分与天下号召力。',
      subject: 'an imperial jade seal above a throne halo and orthodox dragon motif',
      accent: 'vermillion amber',
      narrativeIntent: 'show legitimacy, rightful mandate, and throne claim',
      constraints: ['no megaphone', 'no social media symbols', 'no rocket motif'],
    },
  },
};

interface ProjectStatIconPreset {
  style: string;
  rendering: string;
  colorDirection: string;
  background: string;
  composition: string;
  perStatAccent?: Partial<Record<StatKey, string>>;
}

const PROJECT_STAT_ICON_PRESETS: Record<string, ProjectStatIconPreset> = {
  'midlife-reboot': {
    style:
      'grounded satirical editorial icon style, clean 2D, soft expression, restrained contrast',
    rendering: 'soft flat shading, subtle highlight, avoid glossy hard reflections',
    colorDirection: 'warm low-saturation palette',
    background: 'transparent PNG',
    composition: 'centered single icon, square 1:1, generous safe padding',
    perStatAccent: {
      money: 'muted olive gold',
      sanity: 'powder cyan',
      team: 'sage lime',
      hype: 'amber orange',
    },
  },
  'sv-founder': {
    style:
      'startup meme comic icon style, corporate memphis influence, thick bold black outlines, playful exaggerated shape language',
    rendering: 'flat 2D hard color blocks, no realistic texture, no painterly brush',
    colorDirection: 'vivid high-saturation palette with strong contrast',
    background: 'transparent PNG',
    composition: 'centered single icon, square 1:1, bold silhouette optimized for mobile stat bar',
    perStatAccent: {
      money: 'neon cash green with yellow pop',
      sanity: 'electric cyan with cool violet edge',
      team: 'fresh lime with teal support',
      hype: 'hot orange with red accent',
    },
  },
  'warring-realms': {
    style: 'strategy emblem icon style, symbolic and authoritative, clear hierarchy',
    rendering: 'clean contour with controlled shading, avoid photorealism',
    colorDirection: 'ink-bronze palette with restrained jewel accents',
    background: 'transparent PNG',
    composition: 'centered single emblem icon, square 1:1, readable at small size',
    perStatAccent: {
      money: 'bronze gold',
      sanity: 'slate blue',
      team: 'jade green',
      hype: 'vermillion amber',
    },
  },
};

const DEFAULT_STAT_ICON_PRESET: ProjectStatIconPreset = {
  style: 'satirical editorial cartoon icon',
  rendering: 'clean 2D vector-like shading, thick outline, soft highlight',
  colorDirection: 'balanced readable palette',
  background: 'transparent PNG',
  composition: 'centered single icon, square 1:1, generous padding',
};

function getProjectStatIconPreset(projectId: string): ProjectStatIconPreset {
  const key = String(projectId || '')
    .trim()
    .toLowerCase();
  return PROJECT_STAT_ICON_PRESETS[key] || DEFAULT_STAT_ICON_PRESET;
}

function getProjectStatVisualGuide(
  projectId: string,
  statKey: StatKey,
): {
  fallbackLabel: string;
  description: string;
  subject: string;
  accent: string;
  narrativeIntent?: string;
  constraints?: string[];
} {
  const base = STAT_VISUAL_GUIDES[statKey];
  const key = String(projectId || '')
    .trim()
    .toLowerCase();
  const override = PROJECT_STAT_VISUAL_OVERRIDES[key]?.[statKey];
  if (!override) return base;
  return {
    ...base,
    ...override,
  };
}

function buildStatIconPrompt(input: {
  statKey: StatKey;
  label: string;
  gameStyle: string;
  projectId: string;
}): string {
  const guide = getProjectStatVisualGuide(input.projectId, input.statKey);
  const preset = getProjectStatIconPreset(input.projectId);
  const accent = preset.perStatAccent?.[input.statKey] || guide.accent;
  return [
    `Design a mobile game stat icon for "${input.label}" (${input.statKey}) in style "${input.gameStyle}".`,
    `Project icon style preset: ${preset.style}.`,
    `Subject: ${guide.subject}.`,
    guide.narrativeIntent ? `Narrative intent: ${guide.narrativeIntent}.` : '',
    `Rendering direction: ${preset.rendering}.`,
    `Color direction: ${accent}; ${preset.colorDirection}.`,
    `Composition: ${preset.composition}.`,
    `Background: ${preset.background}.`,
    ...(Array.isArray(guide.constraints)
      ? guide.constraints.map((item) => `Constraint: ${item}.`)
      : []),
    'No text, no letters, no numbers, no UI frame, no watermark.',
  ].join(' ');
}

export function buildStatAssets(ruleset?: RulesetManifest): StatAsset[] {
  const labels = getPromptStatLabels(ruleset);
  const projectId = ruleset?.pack_id || 'project';
  const gameStyle = resolveProjectGameStyle(projectId, ruleset);

  return STAT_KEYS.map((key) => {
    const guide = getProjectStatVisualGuide(projectId, key);
    const label = String(labels[key] || guide.fallbackLabel);
    return {
      id: getStatAssetId(key),
      key,
      label,
      icon: ruleset?.stat_display?.[key]?.icon || '',
      description: guide.description,
      originalPrompt: buildStatIconPrompt({
        statKey: key,
        label,
        gameStyle,
        projectId,
      }),
    };
  });
}
