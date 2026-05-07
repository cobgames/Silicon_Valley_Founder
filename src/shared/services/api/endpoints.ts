import type { MetaData } from '@shared/types';
import { apiRequest, makeIdempotencyKey } from './client';
import { getRuntimeLocale } from '@shared/i18n/runtime';
import type {
  AuthAppleVerifyRequest,
  AuthConfigResponse,
  AuthEmailSigninRequest,
  AuthEmailSignupRequest,
  AuthLogoutRequest,
  AuthMeResponse,
  AuthOneClickPreauthRequest,
  AuthOneClickPreauthResponse,
  AuthOneClickVerifyRequest,
  AuthRefreshRequest,
  AuthSessionResponse,
  AuthSmsSendRequest,
  AuthSmsSendResponse,
  AuthSmsVerifyRequest,
  AuthSupabaseExchangeRequest,
  AuthWechatStartRequest,
  AuthWechatCallbackRequest,
  AuthWechatUrlResponse,
  BlockResponse,
  CreateWebPaymentRequest,
  CreateWebPaymentResponse,
  DrawGachaRequest,
  DrawGachaResponse,
  EchoPostRequest,
  EchoPostResponse,
  FeedResponse,
  FollowResponse,
  GiftStickerRequest,
  GiftStickerResponse,
  LeaderboardResponse,
  LoungeProfilePostsResponse,
  LoungeProfileResponse,
  MintStickerRequest,
  MintStickerResponse,
  NotificationReadResponse,
  NotificationsResponse,
  NotifyWebPaymentRequest,
  NotifyWebPaymentResponse,
  PublishArtifactRequest,
  PublishArtifactResponse,
  PublishEndingRequest,
  PublishEndingResponse,
  PushTokenRequest,
  PushTokenResponse,
  RegenerateAssetRequest,
  RegenerateAssetResponse,
  ReportRequest,
  ReportResponse,
  StoriesResponse,
  StoryPackCreateRequest,
  StoryPackCreateResponse,
  VerifyIapRequest,
  VerifyIapResponse,
  WalletResponse,
  WalletState,
} from './types';

export function walletToMetaPatch(wallet: WalletState): Partial<MetaData> {
  const activeMembership = wallet.membership === 'none' ? 'none' : wallet.membership;
  return {
    sparks: wallet.sparks,
    activeMembership,
    membershipExpiresAt: wallet.membershipExpiresAt,
    freeQuota: {
      storyPack: wallet.freeQuota.storyPack,
      previewImages: wallet.freeQuota.previewImages,
    },
    walletVersion: wallet.walletVersion,
    inventory: { ...wallet.inventory },
    inventoryVersion: wallet.inventoryVersion,
    lastDailyGacha: wallet.lastDailyGacha,
  };
}

export async function fetchWallet(): Promise<WalletResponse> {
  return apiRequest<WalletResponse>('/api/mobile/wallet');
}

export async function fetchAuthConfig(): Promise<AuthConfigResponse> {
  return apiRequest<AuthConfigResponse>('/api/mobile/auth/config');
}

export async function sendAuthSmsCode(input: AuthSmsSendRequest): Promise<AuthSmsSendResponse> {
  return apiRequest<AuthSmsSendResponse>('/api/mobile/auth/sms/send', {
    method: 'POST',
    body: input,
  });
}

export async function verifyAuthSmsCode(input: AuthSmsVerifyRequest): Promise<AuthSessionResponse> {
  return apiRequest<AuthSessionResponse>('/api/mobile/auth/sms/verify', {
    method: 'POST',
    body: input,
  });
}

export async function signupWithEmailTest(
  input: AuthEmailSignupRequest,
): Promise<AuthSessionResponse> {
  return apiRequest<AuthSessionResponse>('/api/mobile/auth/email/signup', {
    method: 'POST',
    body: input,
  });
}

export async function signinWithEmailTest(
  input: AuthEmailSigninRequest,
): Promise<AuthSessionResponse> {
  return apiRequest<AuthSessionResponse>('/api/mobile/auth/email/signin', {
    method: 'POST',
    body: input,
  });
}

export async function fetchOneClickPreauth(
  input: AuthOneClickPreauthRequest,
): Promise<AuthOneClickPreauthResponse> {
  return apiRequest<AuthOneClickPreauthResponse>('/api/mobile/auth/oneclick/preauth', {
    method: 'POST',
    body: input,
  });
}

export async function verifyOneClick(
  input: AuthOneClickVerifyRequest,
): Promise<AuthSessionResponse> {
  return apiRequest<AuthSessionResponse>('/api/mobile/auth/oneclick/verify', {
    method: 'POST',
    body: input,
  });
}

export async function fetchWechatAuthUrl(
  input: AuthWechatStartRequest = {},
): Promise<AuthWechatUrlResponse> {
  const params = new URLSearchParams();
  if (input.redirectUri) params.set('redirectUri', input.redirectUri);
  if (input.channel) params.set('channel', input.channel);
  const query = params.toString();
  const path = query ? `/api/mobile/auth/wechat/url?${query}` : '/api/mobile/auth/wechat/url';
  return apiRequest<AuthWechatUrlResponse>(path);
}

export async function verifyWechatCallback(
  input: AuthWechatCallbackRequest,
): Promise<AuthSessionResponse> {
  return apiRequest<AuthSessionResponse>('/api/mobile/auth/wechat/callback', {
    method: 'POST',
    body: input,
  });
}

export async function verifyAppleSignIn(
  input: AuthAppleVerifyRequest,
): Promise<AuthSessionResponse> {
  return apiRequest<AuthSessionResponse>('/api/mobile/auth/apple/verify', {
    method: 'POST',
    body: input,
  });
}

export async function exchangeSupabaseAuth(
  input: AuthSupabaseExchangeRequest,
): Promise<AuthSessionResponse> {
  return apiRequest<AuthSessionResponse>('/api/mobile/auth/supabase/exchange', {
    method: 'POST',
    body: input,
  });
}

export async function refreshAuthSession(input: AuthRefreshRequest): Promise<AuthSessionResponse> {
  return apiRequest<AuthSessionResponse>('/api/mobile/auth/refresh', {
    method: 'POST',
    body: input,
  });
}

export async function logoutAuthSession(input: AuthLogoutRequest): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>('/api/mobile/auth/logout', {
    method: 'POST',
    body: input,
  });
}

export async function fetchAuthMe(): Promise<AuthMeResponse> {
  return apiRequest<AuthMeResponse>('/api/mobile/auth/me');
}

export async function createStoryPack(
  input: StoryPackCreateRequest,
): Promise<StoryPackCreateResponse> {
  const payload: StoryPackCreateRequest = {
    ...input,
    locale: input.locale || getRuntimeLocale(),
  };
  return apiRequest<StoryPackCreateResponse>('/api/mobile/ai/storypack/create', {
    method: 'POST',
    body: payload,
    idempotencyKey: makeIdempotencyKey('storypack'),
  });
}

export async function regenerateAsset(
  input: RegenerateAssetRequest,
): Promise<RegenerateAssetResponse> {
  const payload: RegenerateAssetRequest = {
    ...input,
    locale: input.locale || getRuntimeLocale(),
  };
  return apiRequest<RegenerateAssetResponse>('/api/mobile/ai/asset/regenerate', {
    method: 'POST',
    body: payload,
    idempotencyKey: makeIdempotencyKey('regenerate'),
  });
}

export async function fetchCommunityFeed(options?: {
  tab?: 'for_you' | 'following' | 'latest';
  sort?: 'latest' | 'hot';
  cursor?: string;
  limit?: number;
  viewerContext?: Record<string, unknown>;
}): Promise<FeedResponse> {
  const params = new URLSearchParams();
  if (options?.tab) params.set('tab', options.tab);
  if (options?.sort) params.set('sort', options.sort);
  if (options?.cursor) params.set('cursor', options.cursor);
  if (typeof options?.limit === 'number') params.set('limit', String(options.limit));
  if (options?.viewerContext) {
    params.set('viewerContext', JSON.stringify(options.viewerContext));
  }
  const qs = params.toString();
  const path = qs ? `/api/mobile/feed?${qs}` : '/api/mobile/feed';
  return apiRequest<FeedResponse>(path);
}

export async function fetchOfficialStories(): Promise<StoriesResponse> {
  return apiRequest<StoriesResponse>('/api/mobile/stories');
}

export async function publishArtifact(
  input: PublishArtifactRequest,
): Promise<PublishArtifactResponse> {
  return apiRequest<PublishArtifactResponse>('/api/mobile/artifact/publish', {
    method: 'POST',
    body: input,
    idempotencyKey: makeIdempotencyKey('publish'),
  });
}

export async function publishEndingToLounge(
  input: PublishEndingRequest,
): Promise<PublishEndingResponse> {
  return apiRequest<PublishEndingResponse>('/api/mobile/lounge/publish-ending', {
    method: 'POST',
    body: input,
    idempotencyKey: makeIdempotencyKey('publish_ending'),
  });
}

export async function sendEcho(input: EchoPostRequest): Promise<EchoPostResponse> {
  return apiRequest<EchoPostResponse>('/api/mobile/social/echo', {
    method: 'POST',
    body: input,
  });
}

export async function giftSticker(input: GiftStickerRequest): Promise<GiftStickerResponse> {
  return apiRequest<GiftStickerResponse>('/api/mobile/social/gift', {
    method: 'POST',
    body: input,
    idempotencyKey: makeIdempotencyKey('gift'),
  });
}

export async function followAuthor(targetUserId: string): Promise<FollowResponse> {
  return apiRequest<FollowResponse>('/api/mobile/social/follow', {
    method: 'POST',
    body: { targetUserId },
  });
}

export async function unfollowAuthor(targetUserId: string): Promise<FollowResponse> {
  return apiRequest<FollowResponse>('/api/mobile/social/unfollow', {
    method: 'POST',
    body: { targetUserId },
  });
}

export async function blockAuthor(targetUserId: string): Promise<BlockResponse> {
  return apiRequest<BlockResponse>('/api/mobile/social/block', {
    method: 'POST',
    body: { targetUserId },
  });
}

export async function unblockAuthor(targetUserId: string): Promise<BlockResponse> {
  return apiRequest<BlockResponse>('/api/mobile/social/unblock', {
    method: 'POST',
    body: { targetUserId },
  });
}

export async function reportPost(input: ReportRequest): Promise<ReportResponse> {
  return apiRequest<ReportResponse>('/api/mobile/social/report', {
    method: 'POST',
    body: input,
  });
}

export async function fetchCreatorProfile(userId: string): Promise<LoungeProfileResponse> {
  return apiRequest<LoungeProfileResponse>(
    `/api/mobile/lounge/profile/${encodeURIComponent(userId)}`,
  );
}

export async function fetchCreatorPosts(
  userId: string,
  options?: { cursor?: string; limit?: number },
): Promise<LoungeProfilePostsResponse> {
  const params = new URLSearchParams();
  if (options?.cursor) params.set('cursor', options.cursor);
  if (typeof options?.limit === 'number') params.set('limit', String(options.limit));
  const qs = params.toString();
  const base = `/api/mobile/lounge/profile/${encodeURIComponent(userId)}/posts`;
  return apiRequest<LoungeProfilePostsResponse>(qs ? `${base}?${qs}` : base);
}

export async function fetchNotifications(options?: {
  cursor?: string;
  limit?: number;
}): Promise<NotificationsResponse> {
  const params = new URLSearchParams();
  if (options?.cursor) params.set('cursor', options.cursor);
  if (typeof options?.limit === 'number') params.set('limit', String(options.limit));
  const qs = params.toString();
  const path = qs ? `/api/mobile/notifications?${qs}` : '/api/mobile/notifications';
  return apiRequest<NotificationsResponse>(path);
}

export async function markNotificationRead(
  notificationId: string,
): Promise<NotificationReadResponse> {
  return apiRequest<NotificationReadResponse>('/api/mobile/notifications/read', {
    method: 'POST',
    body: { notificationId },
  });
}

export async function markAllNotificationsRead(): Promise<NotificationReadResponse> {
  return apiRequest<NotificationReadResponse>('/api/mobile/notifications/read-all', {
    method: 'POST',
  });
}

export async function fetchLeaderboard(options?: {
  type?: 'works' | 'creators';
  period?: 'day' | 'week';
  cursor?: string;
  limit?: number;
}): Promise<LeaderboardResponse> {
  const params = new URLSearchParams();
  if (options?.type) params.set('type', options.type);
  if (options?.period) params.set('period', options.period);
  if (options?.cursor) params.set('cursor', options.cursor);
  if (typeof options?.limit === 'number') params.set('limit', String(options.limit));
  const qs = params.toString();
  const path = qs ? `/api/mobile/leaderboard?${qs}` : '/api/mobile/leaderboard';
  return apiRequest<LeaderboardResponse>(path);
}

export async function registerPushToken(input: PushTokenRequest): Promise<PushTokenResponse> {
  return apiRequest<PushTokenResponse>('/api/mobile/push/register', {
    method: 'POST',
    body: input,
  });
}

export async function unregisterPushToken(input: {
  token?: string;
  platform: 'ios' | 'web';
  deviceId?: string;
}): Promise<PushTokenResponse> {
  return apiRequest<PushTokenResponse>('/api/mobile/push/unregister', {
    method: 'POST',
    body: input,
  });
}

export async function drawGachaPack(input: DrawGachaRequest): Promise<DrawGachaResponse> {
  return apiRequest<DrawGachaResponse>('/api/mobile/stickers/gacha/draw', {
    method: 'POST',
    body: input,
    idempotencyKey: makeIdempotencyKey('gacha'),
  });
}

export async function mintSticker(input: MintStickerRequest): Promise<MintStickerResponse> {
  return apiRequest<MintStickerResponse>('/api/mobile/stickers/mint', {
    method: 'POST',
    body: input,
    idempotencyKey: makeIdempotencyKey('mint'),
  });
}

export async function createWebPaymentOrder(
  input: CreateWebPaymentRequest,
): Promise<CreateWebPaymentResponse> {
  return apiRequest<CreateWebPaymentResponse>('/api/web/wallet/pay/create', {
    method: 'POST',
    body: input,
  });
}

export async function notifyWebPayment(
  input: NotifyWebPaymentRequest,
): Promise<NotifyWebPaymentResponse> {
  return apiRequest<NotifyWebPaymentResponse>('/api/web/wallet/pay/notify', {
    method: 'POST',
    body: input,
    idempotencyKey: makeIdempotencyKey('webpay_notify'),
  });
}

export async function verifyIapPurchase(input: VerifyIapRequest): Promise<VerifyIapResponse> {
  return apiRequest<VerifyIapResponse>('/api/mobile/wallet/iap/verify', {
    method: 'POST',
    body: input,
    idempotencyKey: makeIdempotencyKey('iap_verify'),
  });
}
