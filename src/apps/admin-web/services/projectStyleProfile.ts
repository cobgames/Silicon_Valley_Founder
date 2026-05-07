import type { RulesetManifest } from '@domain/creator/packTypes';

interface ProjectStyleProfile {
  gameStyle: string;
  defaultThemeId?: string;
}

const PROJECT_STYLE_PROFILES: Record<string, ProjectStyleProfile> = {
  'midlife-reboot': {
    gameStyle: [
      'Midlife Reboot satirical editorial cartoon',
      'warm low-saturation palette',
      'grounded social realism',
      'adult emotional nuance',
      'clean 2D linework',
    ].join(' / '),
    defaultThemeId: 'midlife_ash',
  },
  'sv-founder': {
    gameStyle: [
      'Silicon Valley startup meme comic',
      'Corporate Memphis satire',
      'thick black outlines',
      'flat high-saturation color blocks',
      'exaggerated expressions',
      'internet-culture absurdity',
    ].join(' / '),
    defaultThemeId: 'anime_pop',
  },
  'warring-realms': {
    gameStyle: [
      'Warring Realms strategy drama illustration',
      'ink-bronze palette',
      'political tension',
      'symbolic composition',
      'dramatic lighting',
    ].join(' / '),
  },
  'renjian-shuangcheng': {
    gameStyle: [
      'Chinese era-spanning romance illustration',
      'poetic realism',
      'warm nostalgic palette',
      'gentle domestic details',
      'cinematic emotional framing',
    ].join(' / '),
    defaultThemeId: 'rural_sepia',
  },
};

export function resolveProjectGameStyle(projectId: string, ruleset?: RulesetManifest): string {
  const key = String(projectId || '')
    .trim()
    .toLowerCase();
  const profile = PROJECT_STYLE_PROFILES[key];
  return profile?.gameStyle || ruleset?.title || projectId;
}

export function resolveProjectDefaultThemeId(projectId: string, fallbackThemeId: string): string {
  const key = String(projectId || '')
    .trim()
    .toLowerCase();
  const profile = PROJECT_STYLE_PROFILES[key];
  return profile?.defaultThemeId || fallbackThemeId;
}
