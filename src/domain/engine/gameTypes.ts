export type StatKey = 'money' | 'sanity' | 'team' | 'hype';

export interface Stats {
  money: number;
  sanity: number;
  team: number;
  hype: number;
}

export interface Effect {
  money?: number;
  sanity?: number;
  team?: number;
  hype?: number;
}

export interface Condition {
  min_money?: number;
  min_sanity?: number;
  min_team?: number;
  min_hype?: number;
  max_sanity?: number;
  min_turn?: number;
  has_tag?: string[];
  stat?: StatKey;
  op?: '<' | '<=' | '>' | '>=';
  val?: number;
}

export interface PromptVersionMeta {
  version: number;
  last_updated?: string;
  hash?: string;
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
