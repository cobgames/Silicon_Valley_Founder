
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

export type MembershipTier = 'none' | 'wanderer' | 'resident' | 'architect';

export interface MetaData {
  coins: number;
  sparks: number;
  unlockedRoles: string[];
  unlockedEndings: string[];
  unlockedRelics: string[];
  collectedArtifacts: string[];
  likedStories: string[];
  preferredViewMode: 'grid' | 'stream';
  isMember?: boolean; 
  activeMembership?: MembershipTier;
  // Map of stickerId -> count
  inventory: Record<string, number>;
  lastDailyGacha?: number;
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

export type Rarity = 'common' | 'rare' | 'legendary' | 'mythic';

export interface Sticker {
  id: string;
  packId: string;
  name: string;
  emoji: string;
  rarity: Rarity;
  visualStyle?: string; // CSS class for background
}

export interface GachaPack {
  id: string;
  name: string;
  price: number; // in Sparks
  currency: 'sparks' | 'coins';
  description: string;
  icon: string;
  style: {
    bg: string;
    accent: string;
    foil?: boolean; // Metallic shader
  };
  pool: string[]; // Sticker IDs
  rates: Record<Rarity, number>;
}

export interface PlacedSticker {
  id: string;
  emoji: string;
  x: number;
  y: number;
}

export interface LoungePost {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  imageUrl: string;
  title: string;
  generationData: {
    prompt: string;
    seed: string;
    lora?: string;
    style?: string;
  };
  placedStickers: PlacedSticker[];
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: string;
  icon: string; // Emoji or Lucide icon name fallback
  spriteId?: string; // ID in the spritesheet JSON
  category: 'energy' | 'membership';
  sparkValue?: number;
  tag?: string;
  visual?: {
    color: string;
    heightClass: string; // tailwind height
    shape: 'cup' | 'jar' | 'keg' | 'silo';
  }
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
  status: 'draft' | 'published' | 'review';
  lastEdited: string;
  reads: number;
  likes: number;
  subscribers: number;
  dailyNewReads: number;
  coverImage: string;
}

// --- SpriteSheet Types ---
export interface SpriteFrame {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SpriteSheetData {
  frames: Record<string, { frame: SpriteFrame }>;
  meta: {
    size: { w: number; h: number };
    scale: number;
  };
}
