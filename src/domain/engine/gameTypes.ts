// ADR-0009 §1: Stats and Effect are now open key/value maps so each game
// declares its own attribute names via `RulesetManifest.stats: string[]`.
// The legacy `min_money / min_sanity / min_team / min_hype / max_sanity`
// fields on `Condition` stay readable for already-published bundles, but
// new content should use `minStats / maxStats` exclusively.
export type StatKey = string;

export type Stats = Record<string, number>;

export type Effect = Record<string, number>;

export interface Condition {
  /** Generic per-stat lower bounds. */
  minStats?: Record<string, number>;
  /** Generic per-stat upper bounds. */
  maxStats?: Record<string, number>;
  min_turn?: number;
  has_tag?: string[];
  /** Single-stat comparison; both stat/op/val must be set together. */
  stat?: StatKey;
  op?: '<' | '<=' | '>' | '>=';
  val?: number;
  /** @deprecated migrate to `minStats.money`. */
  min_money?: number;
  /** @deprecated migrate to `minStats.sanity`. */
  min_sanity?: number;
  /** @deprecated migrate to `minStats.team`. */
  min_team?: number;
  /** @deprecated migrate to `minStats.hype`. */
  min_hype?: number;
  /** @deprecated migrate to `maxStats.sanity`. */
  max_sanity?: number;
}

export interface PromptVersionMeta {
  version: number;
  last_updated?: string;
  hash?: string;
}

/**
 * ADR-0009 §4: bundle.json self-describing asset path. When set, the runtime
 * uses this as the canonical source for the asset (highest priority below
 * admin-web localStorage edits + published snapshots), removing the need
 * to maintain a parallel `default-asset-map.json`.
 */
export interface AssetPathRef {
  /** Public URL relative to the site root, e.g. `/Assets/projects/.../v2.1.jpg`. */
  path: string;
  mimeType?: string;
  width?: number;
  height?: number;
  /** `final` if it has gone through finalize pipeline; default `original`. */
  source?: 'original' | 'final';
}

export interface Choice {
  text: string;
  effects: Effect;
  add_tag?: string[];
  remove_tag?: string[];
  trigger_ending?: string;
}

export interface Card {
  id: string;
  category: string;
  text: string;
  weight: number;
  image_prompt: string;
  left: Choice;
  right: Choice;
  conditions?: Condition;
  is_urgent?: boolean;
  config?: {
    unique?: boolean;
  };
  prompt_versions?: {
    image_prompt?: PromptVersionMeta;
  };
  /** ADR-0009 §4: self-describing `slot=image` asset. */
  image?: AssetPathRef;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  price: number;
  icon: string;
  start_stats: Stats;
  start_tags: string[];
  avatar_prompt: string;
  portrait_prompt?: string;
  background_prompt?: string;
  prompt_versions?: {
    avatar_prompt?: PromptVersionMeta;
    portrait_prompt?: PromptVersionMeta;
    background_prompt?: PromptVersionMeta;
  };
  /** ADR-0009 §4: self-describing per-slot assets (avatar / portrait / background). */
  images?: {
    avatar?: AssetPathRef;
    portrait?: AssetPathRef;
    background?: AssetPathRef;
  };
}

export type EndingType =
  | 'BAD_END'
  | 'GOOD_END'
  | 'LEGENDARY_END'
  | 'NORMAL_END'
  | 'WEIRD_END'
  | 'SCIFI_END';

export interface Ending {
  id: string;
  title: string;
  type: EndingType;
  condition?: Condition;
  text: string;
  image_prompt: string;
  source_story?: string;
  prompt_versions?: {
    image_prompt?: PromptVersionMeta;
  };
  /** ADR-0009 §4: self-describing `slot=image` asset. */
  image?: AssetPathRef;
}

export type GameMode = 'NORMAL' | 'DAILY' | 'CUSTOM';

export interface GameState {
  stats: Stats;
  tags: string[];
  turnCount: number;
  currentCard: Card | null;
  history: string[];
  isGameOver: boolean;
  ending: Ending | null;
  seed: string;
  gameMode: GameMode;
}

/**
 * Mapping from canonical legacy condition fields to (boundType, statKey).
 * Used by engine and schema validators so we can keep reading old bundles.
 */
export const LEGACY_CONDITION_FIELDS = {
  min_money: ['min', 'money'],
  min_sanity: ['min', 'sanity'],
  min_team: ['min', 'team'],
  min_hype: ['min', 'hype'],
  max_sanity: ['max', 'sanity'],
} as const satisfies Record<string, readonly ['min' | 'max', string]>;
