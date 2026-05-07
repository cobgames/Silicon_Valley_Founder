import type { Ending } from '@domain/engine/gameTypes';

export interface ProjectShareProfile {
  projectId: string;
  brandName: string;
  ctaText: string;
  hashtags: string[];
  palette: {
    bgTop: string;
    bgBottom: string;
    cardSurface: string;
    cardBorder: string;
    badgeBg: string;
    badgeText: string;
    title: string;
    body: string;
    brandBg: string;
    brandText: string;
  };
}

type ShareProfileOverrides = Partial<ProjectShareProfile['palette']>;

const DEFAULT_PROFILE: ProjectShareProfile = {
  projectId: 'default',
  brandName: 'Life Theater',
  ctaText: '进入主题开玩',
  hashtags: ['#LifeTheater'],
  palette: {
    bgTop: '#5A6B86',
    bgBottom: '#273347',
    cardSurface: 'rgba(240, 247, 255, 0.92)',
    cardBorder: 'rgba(255, 255, 255, 0.78)',
    badgeBg: 'rgba(17, 30, 57, 0.88)',
    badgeText: '#F4F8FF',
    title: '#1A2438',
    body: '#334762',
    brandBg: 'rgba(17, 30, 57, 0.9)',
    brandText: '#EFF4FF',
  },
};

const PROJECT_PROFILES: Record<string, ProjectShareProfile> = {
  'midlife-reboot': {
    projectId: 'midlife-reboot',
    brandName: 'Midlife Reboot',
    ctaText: '慢一点，也可以重新开始',
    hashtags: ['#MidlifeReboot', '#人生小剧场'],
    palette: {
      bgTop: '#D8C2A7',
      bgBottom: '#8A6E5B',
      cardSurface: 'rgba(245, 250, 255, 0.9)',
      cardBorder: 'rgba(255, 255, 255, 0.8)',
      badgeBg: 'rgba(117, 101, 89, 0.92)',
      badgeText: '#F8F3EC',
      title: '#1E2B44',
      body: '#425772',
      brandBg: 'rgba(17, 30, 57, 0.92)',
      brandText: '#EDF4FF',
    },
  },
  'sv-founder': {
    projectId: 'sv-founder',
    brandName: 'Silicon Valley Founder',
    ctaText: 'Join the chaos. Ship it tonight.',
    hashtags: ['#SVFounder', '#StartupMeme'],
    palette: {
      bgTop: '#12B0FF',
      bgBottom: '#FF8800',
      cardSurface: 'rgba(255, 252, 245, 0.9)',
      cardBorder: 'rgba(0, 0, 0, 0.35)',
      badgeBg: 'rgba(0, 0, 0, 0.78)',
      badgeText: '#F9FF6D',
      title: '#131313',
      body: '#1F1F1F',
      brandBg: 'rgba(16, 24, 38, 0.92)',
      brandText: '#FFFFFF',
    },
  },
  'warring-realms': {
    projectId: 'warring-realms',
    brandName: 'Warring Realms',
    ctaText: '入局诸国，争一线天命',
    hashtags: ['#WarringRealms', '#诸国权谋'],
    palette: {
      bgTop: '#6E5C42',
      bgBottom: '#231A14',
      cardSurface: 'rgba(242, 232, 214, 0.9)',
      cardBorder: 'rgba(196, 163, 112, 0.78)',
      badgeBg: 'rgba(60, 38, 20, 0.9)',
      badgeText: '#F7E8CB',
      title: '#2F2013',
      body: '#5A4028',
      brandBg: 'rgba(39, 27, 18, 0.92)',
      brandText: '#F2DFC0',
    },
  },
  'renjian-shuangcheng': {
    projectId: 'renjian-shuangcheng',
    brandName: 'When We Grow Old',
    ctaText: '从年少走到白头',
    hashtags: ['#人间双程', '#WhenWeGrowOld', '#人生小剧场'],
    palette: {
      bgTop: '#E3BE8B',
      bgBottom: '#6B4D35',
      cardSurface: 'rgba(252, 246, 236, 0.92)',
      cardBorder: 'rgba(255, 255, 255, 0.84)',
      badgeBg: 'rgba(112, 76, 49, 0.9)',
      badgeText: '#FFF4E5',
      title: '#2E1F14',
      body: '#5A3F2B',
      brandBg: 'rgba(64, 43, 30, 0.92)',
      brandText: '#FCEEDB',
    },
  },
};

const STYLE_VARIANT_OVERRIDES: Record<string, ShareProfileOverrides> = {
  midlife_story: {
    cardSurface: 'rgba(244, 250, 255, 0.92)',
    badgeBg: 'rgba(105, 90, 78, 0.92)',
  },
  startup_meme: {
    badgeBg: 'rgba(6, 18, 48, 0.9)',
    brandBg: 'rgba(8, 15, 31, 0.92)',
  },
  dynasty_chronicle: {
    cardSurface: 'rgba(243, 233, 214, 0.92)',
    brandBg: 'rgba(49, 34, 20, 0.94)',
  },
  love_epic: {
    cardSurface: 'rgba(253, 248, 240, 0.93)',
    badgeBg: 'rgba(130, 86, 52, 0.9)',
    brandBg: 'rgba(78, 52, 35, 0.94)',
  },
};

const ENDING_BADGE_LABELS: Partial<Record<Ending['type'], string>> = {
  BAD_END: 'BAD END',
  GOOD_END: 'GOOD END',
  LEGENDARY_END: 'LEGENDARY',
  NORMAL_END: 'NORMAL END',
  WEIRD_END: 'WEIRD END',
  SCIFI_END: 'SCI-FI END',
};

export function resolveProjectShareProfile(
  projectId?: string | null,
  styleVariant?: string,
): ProjectShareProfile {
  if (!projectId) return DEFAULT_PROFILE;
  const base = PROJECT_PROFILES[projectId] ?? DEFAULT_PROFILE;
  if (!styleVariant) return base;
  const override = STYLE_VARIANT_OVERRIDES[styleVariant];
  if (!override) return base;
  return {
    ...base,
    palette: {
      ...base.palette,
      ...override,
    },
  };
}

export function resolveEndingBadgeLabel(endingType: Ending['type']): string {
  return ENDING_BADGE_LABELS[endingType] ?? endingType.replace('_', ' ');
}
