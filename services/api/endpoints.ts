import type { MetaData } from '../../types';
import { apiRequest, makeIdempotencyKey } from './client';
import { getRuntimeLocale } from '@/src/i18n/runtime';
import type {
  CreateWebPaymentRequest,
  CreateWebPaymentResponse,
  DrawGachaRequest,
  DrawGachaResponse,
  EchoPostRequest,
  EchoPostResponse,
  FeedResponse,
  GiftStickerRequest,
  GiftStickerResponse,
  MintStickerRequest,
  MintStickerResponse,
  NotifyWebPaymentRequest,
  NotifyWebPaymentResponse,
  PublishArtifactRequest,
  PublishArtifactResponse,
  RegenerateAssetRequest,
  RegenerateAssetResponse,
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

export async function createStoryPack(input: StoryPackCreateRequest): Promise<StoryPackCreateResponse> {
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

export async function regenerateAsset(input: RegenerateAssetRequest): Promise<RegenerateAssetResponse> {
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

export async function fetchCommunityFeed(sort: 'latest' | 'hot' = 'latest'): Promise<FeedResponse> {
  const qs = new URLSearchParams({ sort }).toString();
  return apiRequest<FeedResponse>(`/api/mobile/feed?${qs}`);
}

export async function fetchOfficialStories(): Promise<StoriesResponse> {
  return apiRequest<StoriesResponse>('/api/mobile/stories');
}

export async function publishArtifact(input: PublishArtifactRequest): Promise<PublishArtifactResponse> {
  return apiRequest<PublishArtifactResponse>('/api/mobile/artifact/publish', {
    method: 'POST',
    body: input,
    idempotencyKey: makeIdempotencyKey('publish'),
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

export async function createWebPaymentOrder(input: CreateWebPaymentRequest): Promise<CreateWebPaymentResponse> {
  return apiRequest<CreateWebPaymentResponse>('/api/web/wallet/pay/create', {
    method: 'POST',
    body: input,
  });
}

export async function notifyWebPayment(input: NotifyWebPaymentRequest): Promise<NotifyWebPaymentResponse> {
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
