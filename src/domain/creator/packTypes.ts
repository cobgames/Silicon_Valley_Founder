import type { Card, Ending, Role, StatKey } from '../engine/gameTypes';

export type CreatorTier = 'tier0' | 'tier1' | 'tier2';
export type RecommendedLength = 'short' | 'medium';
export type SharePosterRatio = '9:16' | '4:5' | '1:1';
export type ShareBrandingLevel = 'light' | 'medium' | 'strong';

export interface ShareProfile {
  poster_ratio: SharePosterRatio;
  branding_level: ShareBrandingLevel;
  style_variant?: string;
}

export interface StatDisplay {
  icon: string;
  label: string;
}

export interface RulesetManifest {
  pack_id: string;
  version: string;
  title: string;
  description?: string;
  /** Stat keys this game declares; engine treats them as opaque strings. */
  stats: StatKey[];
  /** Optional display config (icon/label) keyed by the same stat strings. */
  stat_display?: Record<string, StatDisplay>;
  recommended_length?: RecommendedLength;
  creator_tier_required?: CreatorTier;
  default_theme_id?: string;
  available_theme_ids?: string[];
  share_profile?: ShareProfile;
}

export interface RulesetBundle {
  ruleset: RulesetManifest;
  roles?: Role[];
  cards: Card[];
  endings: Ending[];
}

export type ValidationSeverity = 'error' | 'warning';

export interface PackIssue {
  severity: ValidationSeverity;
  code: string;
  message: string;
  path?: string;
}
