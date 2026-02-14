import type { RulesetManifest } from '@/domain/creator/packTypes';
import type { StatKey } from '@/domain/engine/gameTypes';
import { STAT_KEYS, getStatAssetId } from '@/core/statAssets';
import type { StatAsset } from '../types';
import { getPromptStatLabels } from './statPromptContext';

const STAT_VISUAL_GUIDES: Record<
  StatKey,
  {
    fallbackLabel: string;
    description: string;
    subject: string;
    accent: string;
  }
> = {
  money: {
    fallbackLabel: '现金流',
    description: '反映收入、支出与现金安全垫。',
    subject: 'a leather briefcase with subtle cash signal',
    accent: 'warm olive-gold',
  },
  sanity: {
    fallbackLabel: '稳定性',
    description: '反映压力承受、心态和节奏平衡。',
    subject: 'a calm bubble cluster with soft reflective highlights',
    accent: 'powder cyan',
  },
  team: {
    fallbackLabel: '支持度',
    description: '反映协作支持、社会关系与可用资源。',
    subject: 'an interlocking puzzle piece with a friendly curve',
    accent: 'muted lime green',
  },
  hype: {
    fallbackLabel: '能见度',
    description: '反映曝光度、影响力与话题扩散。',
    subject: 'a compact megaphone with clear directional energy',
    accent: 'amber orange',
  },
};

function buildStatIconPrompt(input: {
  statKey: StatKey;
  label: string;
  projectTitle: string;
}): string {
  const guide = STAT_VISUAL_GUIDES[input.statKey];
  return [
    `Design a mobile game stat icon for "${input.label}" (${input.statKey}) in project "${input.projectTitle}".`,
    `Subject: ${guide.subject}.`,
    'Style: satirical editorial cartoon icon, clean 2D vector-like shading, thick dark outline, soft highlight.',
    `Color direction: ${guide.accent}, low-saturation, no neon.`,
    'Composition: centered single icon, square 1:1, generous padding.',
    'Background: transparent PNG.',
    'No text, no letters, no numbers, no UI frame, no watermark.',
  ].join(' ');
}

export function buildStatAssets(ruleset?: RulesetManifest): StatAsset[] {
  const labels = getPromptStatLabels(ruleset);
  const projectTitle = ruleset?.title || 'project';

  return STAT_KEYS.map((key) => {
    const guide = STAT_VISUAL_GUIDES[key];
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
        projectTitle,
      }),
    };
  });
}
