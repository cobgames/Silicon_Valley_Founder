import type { LocaleCode } from '@shared/i18n/types';
import type { AuthConfig, Session } from '@shared/services/platform/types';

export type MembershipTier = 'none' | 'wanderer' | 'resident' | 'architect';

export type EchoType = 'peaceful' | 'dreamy' | 'warm' | 'blue' | 'healing' | 'awe';

export interface EchoBreakdown {
  peaceful: number;
  dreamy: number;
  warm: number;
  blue: number;
  healing: number;
  awe: number;
}

export interface MoodTopItem {
  type: EchoType;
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

export interface PlacedStickerPayload {
  id: string;
  stickerId?: string;
  emoji: string;
  x: number;
  y: number;
  size?: number;
  rotation?: number;
  zIndex?: number;
}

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

export interface AuthConfigResponse {
  ok: boolean;
  config: AuthConfig;
}

export interface AuthSmsSendRequest {
  phone: string;
}

export interface AuthSmsSendResponse {
  ok: boolean;
  data: {
    sent: boolean;
    expiresInSec: number;
    devCode?: string;
  };
}

export interface AuthSmsVerifyRequest {
  phone: string;
  code: string;
}

export interface AuthEmailSignupRequest {
  email: string;
  password: string;
}

export interface AuthEmailSigninRequest {
  email: string;
  password: string;
}

export interface AuthWechatUrlResponse {
  ok: boolean;
  data: {
    mode: 'oauth' | 'qr' | 'app';
    state: string;
    traceId?: string;
    url?: string;
    sdkPayload?: Record<string, unknown>;
  };
}

export interface AuthWechatStartRequest {
  redirectUri?: string;
  channel?: 'h5' | 'pc' | 'ios';
}

export interface AuthOneClickPreauthRequest {
  channel: 'h5' | 'ios';
}

export interface AuthOneClickPreauthResponse {
  ok: boolean;
  data: {
    vendor: 'aliyun' | 'mock';
    traceId: string;
    expiresInSec: number;
    credentialToken?: string;
    sdkPayload?: Record<string, unknown>;
  };
}

export interface AuthOneClickVerifyRequest {
  credentialToken: string;
  traceId: string;
  channel: 'h5' | 'ios';
}

export interface AuthWechatCallbackRequest {
  code: string;
  state: string;
  channel?: 'h5' | 'pc' | 'ios';
  traceId?: string;
}

export interface AuthAppleVerifyRequest {
  identityToken: string;
  authorizationCode?: string;
}

export interface AuthSupabaseExchangeRequest {
  accessToken: string;
  refreshToken?: string;
}

export interface AuthRefreshRequest {
  refreshToken: string;
}

export interface AuthLogoutRequest {
  refreshToken?: string;
}

export interface AuthSessionResponse {
  ok: boolean;
  session: Session;
}

export interface AuthMeResponse {
  ok: boolean;
  user: Session['user'] | null;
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
  tags: string[];
  placedStickers: PlacedStickerPayload[];
  echoesCount: number;
  echoBreakdown: EchoBreakdown;
  moodTop: MoodTopItem[];
  giftCount: number;
  giftPreview: GiftPreview;
  likesCount: number;
  createdAt: number;
  updatedAt: number;
  visibility: 'private' | 'public';
  reviewState: 'pending' | 'approved' | 'rejected';
  rankScore: number;
  isFollowedAuthor: boolean;
  isBlockedAuthor: boolean;
  releaseId?: string | null;
  artifactId?: string | null;
}

export interface FeedResponse {
  ok: boolean;
  posts: CommunityPost[];
  tab: 'for_you' | 'following' | 'latest';
  sort: 'latest' | 'hot' | 'for_you';
  cursor: string;
  nextCursor: string | null;
  viewerContext?: Record<string, unknown>;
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

export interface PublishEndingRequest {
  projectId?: string;
  seriesTitle: string;
  endingId: string;
  endingType: string;
  endingTitle: string;
  endingText: string;
  coverImageUrl: string;
}

export interface PublishEndingResponse {
  ok: boolean;
  userId: string;
  idempotent: boolean;
  post: CommunityPost;
}

export interface EchoPostRequest {
  postId: string;
  echoType: EchoType;
}

export interface EchoPostResponse {
  ok: boolean;
  userId: string;
  post: CommunityPost;
  idempotent: boolean;
  rateLimit: {
    postHourRemaining: number;
    dayRemaining: number;
    resetAt: number;
  };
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
  rateLimit: {
    postHourRemaining: number;
    dayRemaining: number;
    resetAt: number;
  };
}

export interface FollowResponse {
  ok: boolean;
  followerId: string;
  targetUserId: string;
  isFollowing: boolean;
  idempotent: boolean;
  counters: {
    follower: {
      followers: number;
      following: number;
      updatedAt: number;
    };
    target: {
      followers: number;
      following: number;
      updatedAt: number;
    };
  };
}

export interface BlockResponse {
  ok: boolean;
  blockerId: string;
  targetUserId: string;
  isBlocked: boolean;
  idempotent: boolean;
}

export interface ReportRequest {
  postId?: string;
  targetUserId?: string;
  reason: string;
  detail?: string;
}

export interface ReportResponse {
  ok: boolean;
  reporterId: string;
  report: {
    id: string;
    reporterId: string;
    postId: string | null;
    targetUserId: string | null;
    reason: string;
    detail: string;
    status: string;
    createdAt: number;
    updatedAt: number;
  };
  queueId: string;
}

export interface LoungeCreatorProfile {
  userId: string;
  userName: string;
  userAvatar: string;
  hiddenMode: boolean;
  followers: number;
  following: number;
  totalPosts: number;
  totalEchoes: number;
  totalGifts: number;
  moodPortrait?: {
    last7: EchoBreakdown;
    last30: EchoBreakdown;
    top7: MoodTopItem[];
    top30: MoodTopItem[];
  };
  xp: number;
  level: string;
  badges: string[];
  isFollowing: boolean;
  isBlocked: boolean;
}

export interface LoungeProfileResponse {
  ok: boolean;
  profile: LoungeCreatorProfile;
}

export interface LoungeProfilePostsResponse {
  ok: boolean;
  posts: CommunityPost[];
  cursor: string;
  nextCursor: string | null;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: 'echo' | 'gift' | 'follow' | 'rank' | 'review_result' | 'report_result' | 'system';
  title: string;
  body: string;
  payload: Record<string, unknown>;
  read: boolean;
  createdAt: number;
}

export interface NotificationsResponse {
  ok: boolean;
  userId: string;
  unread: number;
  items: NotificationItem[];
  cursor: string;
  nextCursor: string | null;
}

export interface NotificationReadResponse {
  ok: boolean;
  userId: string;
  unread: number;
  notificationId?: string;
  updated?: number;
}

export interface LeaderboardEntry {
  id: string;
  rank: number;
  score: number;
  userId: string;
  userName: string;
  userAvatar: string;
  title?: string;
  imageUrl?: string;
  postId?: string;
  echoesCount?: number;
  giftCount?: number;
  likesCount?: number;
  posts?: number;
  echoes?: number;
  gifts?: number;
  likes?: number;
  createdAt?: number;
}

export interface LeaderboardResponse {
  ok: boolean;
  type: 'works' | 'creators';
  period: 'day' | 'week';
  viewerId: string;
  cursor: string;
  nextCursor: string | null;
  generatedAt: number;
  entries: LeaderboardEntry[];
}

export interface PushTokenRequest {
  token: string;
  platform: 'ios' | 'web';
  deviceId?: string;
  locale?: LocaleCode;
  appVersion?: string;
}

export interface PushTokenResponse {
  ok: boolean;
  userId: string;
  tokenId?: string;
  platform?: 'ios' | 'web';
  removed?: number;
  quietHours?: {
    start: string;
    end: string;
  };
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
