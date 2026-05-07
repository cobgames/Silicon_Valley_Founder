// admin-api/modules/auth/providers/types.ts — depth: src/apps/admin-api/modules/auth/providers

import type { CacheClient } from '../../cache/redisClient.js';
import type { Repository } from '../../repository/index.js';
import type { UserProfile } from '../tokenService.js';

export type Region = 'cn' | 'global';
export type WechatChannel = 'h5' | 'pc' | 'ios';
export type OneClickChannel = 'h5' | 'ios';

export type ProviderUser = UserProfile;

export interface IdentityProfile {
  userId: string;
  displayName: string;
  phone: string | null;
  email: string | null;
  provider: string;
  region: string;
  createdAt: number;
  updatedAt: number;
  wechatOpenId?: string;
  appleSub?: string;
  supabaseSub?: string;
  [key: string]: unknown;
}

export interface ResolvedIdentity {
  userId: string;
  profile: IdentityProfile;
}

export interface ResolveOrCreateOptions {
  provider: string;
  region?: string;
  providerUserId?: string;
  preferredUserId?: string;
  phone?: string;
  email?: string;
  displayName?: string;
  preferPhoneMatch?: boolean;
  extra?: Record<string, unknown>;
}

export interface OneClickPreauthResult {
  vendor: string;
  traceId: string;
  expiresInSec: number;
  credentialToken?: string;
  sdkPayload: Record<string, unknown>;
}

export interface OneClickCredential {
  phone: string;
  carrier: string;
  traceId: string;
}

export interface WechatAuthUrlResult {
  mode: 'app' | 'qr' | 'oauth';
  state: string;
  traceId: string;
  url?: string;
  sdkPayload?: Record<string, unknown>;
}

export interface SmsSendResult {
  sent: boolean;
  expiresInSec: number;
  devCode?: string;
}

export interface ProviderContext {
  repository: Repository;
  cache: CacheClient;
}
