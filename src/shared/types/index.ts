export type {
  Card,
  Choice,
  Condition,
  Effect,
  Ending,
  EndingType,
  GameMode,
  GameState,
  Role,
  StatKey,
  Stats,
} from '@domain/engine/gameTypes';

import type { Effect } from '@domain/engine/gameTypes';

export type MembershipTier = 'none' | 'wanderer' | 'resident' | 'architect';

export interface MetaData {
  coins: number;
  sparks: number;
  freeQuota: {
    storyPack: number;
    previewImages: number;
  };
  walletVersion: number;
  unlockedRoles: string[];
  unlockedEndings: string[];
  unlockedRelics: string[];
  collectedArtifacts: string[];
  likedStories: string[];
  preferredViewMode: 'grid' | 'stream';
  isMember?: boolean;
  activeMembership?: MembershipTier;
  membershipExpiresAt?: number | null;
  // Map of stickerId -> count
  inventory: Record<string, number>;
  inventoryVersion: number;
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

export type Rarity = 'N' | 'R' | 'SR' | 'SSR' | 'SP';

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
  stickerId?: string;
  emoji: string;
  x: number;
  y: number;
  size?: number;
  rotation?: number;
  zIndex?: number;
}

export interface MoodTopItem {
  type: 'peaceful' | 'dreamy' | 'warm' | 'blue' | 'healing' | 'awe';
  count: number;
  ratio: number;
}

export interface GiftPreviewItem {
  id: string;
  emoji: string;
  count: number;
  size?: number;
  rotation?: number;
  zIndex?: number;
}

export interface GiftPreview {
  items: GiftPreviewItem[];
  overflow: number;
  total: number;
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
  tags?: string[];
  placedStickers: PlacedSticker[];
  echoesCount?: number;
  echoBreakdown?: {
    peaceful: number;
    dreamy: number;
    warm: number;
    blue: number;
    healing: number;
    awe: number;
  };
  moodTop?: MoodTopItem[];
  giftCount?: number;
  giftPreview?: GiftPreview;
  likesCount?: number;
  createdAt?: number;
  updatedAt?: number;
  visibility?: 'private' | 'public';
  reviewState?: 'pending' | 'approved' | 'rejected';
  rankScore?: number;
  isFollowedAuthor?: boolean;
  isBlockedAuthor?: boolean;
  releaseId?: string | null;
  artifactId?: string | null;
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
  };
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

export type {
  ArtifactDraft,
  ArtifactInteraction,
  ArtifactRelease,
  ArtifactSeries,
  InteractionType,
  VisibilityLevel,
} from '@domain/artifacts/artifactTypes';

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
