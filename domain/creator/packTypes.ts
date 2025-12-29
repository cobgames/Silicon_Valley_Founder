import type { Card, Ending, Role, StatKey } from '../engine/gameTypes';

export type CreatorTier = 'tier0' | 'tier1' | 'tier2';
export type RecommendedLength = 'short' | 'medium';

export interface RulesetManifest {
  pack_id: string;
  version: string;
  title: string;
  description?: string;
  stats: StatKey[];
  recommended_length?: RecommendedLength;
  creator_tier_required?: CreatorTier;
  default_theme_id?: string;
  available_theme_ids?: string[];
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
