import type { LocaleCode } from '@/src/i18n/types';

export type MembershipTier = 'none' | 'wanderer' | 'resident' | 'architect';

export interface WalletState {
  sparks: number;
  membership: MembershipTier;
  membershipExpiresAt: number | null;
  walletVersion: number;
  freeQuota: {
    storyPack: number;
    previewImages: number;
  };
  inventory: Record<string, number>;
  inventoryVersion: number;
  lastDailyGacha: number;
}

export interface WalletResponse {
  ok: boolean;
  userId: string;
  wallet: WalletState;
}

export interface StoryPackCreateRequest {
  title: string;
  intent: string;
  style: string;
  locale?: LocaleCode;
}

export interface StoryPackCreateResponse {
  ok: boolean;
  userId: string;
  artifactId: string;
  cost: number;
  usedFreeQuota: boolean;
  previewImages: string[];
  draft: {
    id: string;
    userId: string;
    title: string;
    intent: string;
    style: string;
    seed: number;
    previewImages: string[];
    config: unknown;
    visibility: 'private' | 'public';
    createdAt: number;
    updatedAt: number;
  };
  wallet: WalletState;
}

export interface RegenerateAssetRequest {
  artifactId: string;
  assetType:
    | 'card_text'
    | 'ending_text'
    | 'stat_text'
    | 'card_image'
    | 'ending_image'
    | 'role_image';
  assetId?: string;
  locale?: LocaleCode;
}

export interface RegenerateAssetResponse {
  ok: boolean;
  userId: string;
  artifactId: string;
  cost: number;
  updatedAsset: {
    assetType: string;
    assetId: string;
    regeneratedAt: number;
    content: string;
  };
  wallet: WalletState;
}

export interface CommunityPost {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  imageUrl: string;
  title: string;
  generationData: {
    prompt: string;
    seed: string;
    style?: string;
    lora?: string;
  };
  placedStickers: Array<{
    id: string;
    emoji: string;
    x: number;
    y: number;
  }>;
  echoesCount?: number;
  likesCount?: number;
  createdAt?: number;
  updatedAt?: number;
  visibility?: string;
  releaseId?: string | null;
  artifactId?: string | null;
}

export interface FeedResponse {
  ok: boolean;
  posts: CommunityPost[];
  sort: 'latest' | 'hot';
}

export interface PublishArtifactRequest {
  artifactId: string;
  title?: string;
  imageUrl?: string;
}

export interface PublishArtifactResponse {
  ok: boolean;
  userId: string;
  post: CommunityPost;
  wallet: WalletState;
}

export interface EchoPostRequest {
  postId: string;
  echoType: string;
}

export interface EchoPostResponse {
  ok: boolean;
  userId: string;
  post: CommunityPost;
  idempotent: boolean;
}

export interface GiftStickerRequest {
  postId: string;
  stickerId: string;
}

export interface GiftStickerResponse {
  ok: boolean;
  senderId: string;
  receiverId: string;
  post: CommunityPost;
  senderWallet: WalletState;
}

export interface DrawGachaRequest {
  packId: string;
  count: 1 | 10;
}

export interface DrawGachaResponse {
  ok: boolean;
  userId: string;
  packId: string;
  count: number;
  cost: number;
  results: Array<{
    id: string;
    name: string;
    emoji: string;
    rarity: string;
  }>;
  wallet: WalletState;
}

export interface MintStickerRequest {
  imageUrl: string;
  name?: string;
}

export interface MintStickerResponse {
  ok: boolean;
  userId: string;
  cost: number;
  sticker: {
    id: string;
    packId: string;
    name: string;
    emoji: string;
    rarity: string;
    imageUrl: string;
  };
  wallet: WalletState;
}

export interface CreateWebPaymentRequest {
  productType: 'sparks' | 'membership';
  productId?: string;
  tier?: 'wanderer' | 'resident' | 'architect';
  amountRmb?: number;
  sparks?: number;
  channel: 'wechat' | 'alipay';
}

export interface CreateWebPaymentResponse {
  ok: boolean;
  userId: string;
  order: {
    id: string;
    productId: string;
    productType: 'sparks' | 'membership';
    tier: 'wanderer' | 'resident' | 'architect' | null;
    sparks: number;
    amountRmb: number;
    channel: string;
    status: string;
  };
  wallet: WalletState;
  payment: {
    payUrl: string;
    qrCode: string;
  };
}

export interface NotifyWebPaymentRequest {
  orderId: string;
  status: 'paid' | 'failed' | 'cancelled';
}

export interface NotifyWebPaymentResponse {
  ok: boolean;
  userId: string;
  order: {
    id: string;
    productId: string;
    productType: string;
    tier: string | null;
    sparks: number;
    amountRmb: number;
    channel: string;
    status: string;
    appliedAt: number | null;
  };
  wallet: WalletState;
  idempotent?: boolean;
}

export interface VerifyIapRequest {
  transactionId: string;
  productId: string;
  productType: 'sparks' | 'membership';
  tier?: 'wanderer' | 'resident' | 'architect';
  sparks?: number;
  days?: number;
}

export interface VerifyIapResponse {
  ok: boolean;
  userId: string;
  wallet: WalletState;
  order: {
    id: string;
    status: string;
    productId: string;
    productType: string;
    creditedSparks: number;
    membershipTier: string | null;
    verifiedAt: number;
    source: string;
  };
  idempotent?: boolean;
}

export interface ApiStoryCard {
  id: string;
  title: string;
  coverImage: string;
  author: {
    name: string;
    avatar: string;
  };
  stats: {
    heat: number;
    likes: number;
  };
  tags: string[];
}

export interface StoriesResponse {
  ok: boolean;
  stories: ApiStoryCard[];
}
