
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

export type EndingType = 'BAD_END' | 'GOOD_END' | 'LEGENDARY_END' | 'NORMAL_END' | 'WEIRD_END' | 'SCIFI_END';

export interface Ending {
  id: string;
  title: string;
  type: EndingType;
  condition?: Condition;
  text: string;
  image_prompt: string;
  source_story?: string;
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

export interface MetaData {
  coins: number;
  sparks: number;
  unlockedRoles: string[];
  unlockedEndings: string[];
  unlockedRelics: string[];
  collectedArtifacts: string[];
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
    stat_max_reached?: string;
    ending_id?: string;
  };
}

export interface UserProfile {
  name: string;
  avatar: string;
  sparks: number;
  membership: 'FREE' | 'COZY_CLUB';
  stats: {
    totalReads: number;
    followers: number;
  };
}

export interface LoungePost {
  id: string;
  userId: string;
  userName: string;
  type: 'inspiration' | 'help' | 'showcase';
  imageUrl?: string;
  contentText: string;
  promptMetadata?: {
    seed: string;
    style: string;
    prompt: string;
  };
  stickers: Record<string, number>;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  icon: string;
  category: 'energy' | 'club' | 'gift';
  sparkValue?: number;
}

export interface StoryAuthor {
  name: string;
  avatar: string;
}

export interface StoryCardData {
  id: string;
  title: string;
  coverImage: string;
  author: StoryAuthor;
  stats: {
    heat: number;
    likes: number;
  };
  tags: string[];
}

export interface StoryProject {
  id: string;
  title: string;
  status: 'draft' | 'published';
  lastEdited: string;
  reads: number;
  coverImage: string;
}
