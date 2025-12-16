
export type StatKey = 'money' | 'sanity' | 'team' | 'hype';

export interface Stats {
  money: number;
  sanity: number;
  team: number;
  hype: number;
}

export interface Condition {
  stat?: StatKey;
  op?: '<' | '<=' | '>' | '>=';
  val?: number;
  has_tag?: string[];
  min_money?: number; // Shorthand used in JSON
  max_sanity?: number; // Shorthand
  min_sanity?: number; // Shorthand
  min_turn?: number;
  min_hype?: number;
  min_team?: number;
}

export interface Effect {
  money?: number;
  sanity?: number;
  team?: number;
  hype?: number;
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
  conditions?: Condition;
  is_urgent?: boolean;
  left: Choice;
  right: Choice;
  config?: {
    unique?: boolean;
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
}

export interface Ending {
  id: string;
  title: string;
  type: 'BAD_END' | 'NORMAL_END' | 'LEGENDARY_END' | 'GOOD_END' | 'WEIRD_END' | 'SCIFI_END';
  source_story?: string;
  condition?: Condition;
  text: string;
  image_prompt: string;
}

export type GameMode = 'NORMAL' | 'DAILY' | 'CUSTOM';

export interface GameState {
  stats: Stats;
  tags: string[];
  turnCount: number;
  currentCard: Card | null;
  history: string[]; // IDs of cards seen
  isGameOver: boolean;
  ending: Ending | null;
  seed: string; // The seed used for this run
  gameMode: GameMode;
}

export interface MetaData {
  coins: number;
  unlockedRoles: string[];
  unlockedEndings: string[];
  unlockedRelics: string[]; // New: IDs of unlocked relics
}

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  price: number;
  icon: string;
  effect: Effect;
}

export interface Relic {
  id: string;
  name: string;
  description: string;
  icon: string;
  condition: {
    ending_id?: string;
    stat_max_reached?: StatKey;
  };
}
