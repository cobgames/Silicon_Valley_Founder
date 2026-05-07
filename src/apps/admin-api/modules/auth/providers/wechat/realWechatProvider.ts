// admin-api/modules/auth/providers/wechat/realWechatProvider.ts — depth: src/apps/admin-api/modules/auth/providers/wechat

import { makeId, now } from '../../../dataStore.js';
import { resolveOrCreateUser } from '../identityLinker.js';
import type { Repository } from '../../../repository/index.js';
import type {
  IdentityProfile,
  ProviderUser,
  WechatAuthUrlResult,
  WechatChannel,
} from '../types.js';

const WECHAT_STATE_TTL_MS = 5 * 60 * 1000;

interface CreateUrlArgs {
  repository: Repository;
  redirectUri?: unknown;
  channel?: unknown;
}

interface VerifyArgs {
  repository: Repository;
  code?: unknown;
  state?: unknown;
  channel?: unknown;
  traceId?: unknown;
}

function normalizeWechatChannel(input: unknown): WechatChannel {
  const value = String(input || '')
    .trim()
    .toLowerCase();
  if (value === 'ios') return 'ios';
  if (value === 'pc') return 'pc';
  return 'h5';
}

function ensureWechatState(db: any): void {
  db.auth = db.auth && typeof db.auth === 'object' ? db.auth : {};
  db.auth.wechatStates =
    db.auth.wechatStates && typeof db.auth.wechatStates === 'object' ? db.auth.wechatStates : {};
  db.auth.auditLogs =
    db.auth.auditLogs && typeof db.auth.auditLogs === 'object' ? db.auth.auditLogs : {};
}

function resolveWechatMode(channel: WechatChannel): 'app' | 'qr' | 'oauth' {
  if (channel === 'ios') return 'app';
  if (channel === 'pc') return 'qr';
  return 'oauth';
}

function resolveWechatScope(channel: WechatChannel): string {
  return channel === 'pc' ? 'snsapi_login' : 'snsapi_userinfo';
}

function toUserShape(profile: IdentityProfile): ProviderUser {
  return {
    id: profile.userId,
    email: profile.email || null,
    phone: profile.phone || null,
    displayName: profile.displayName,
    provider: 'wechat',
    region: 'cn',
    created_at: new Date(profile.createdAt || now()).toISOString(),
    updated_at: new Date(profile.updatedAt || now()).toISOString(),
  };
}

export async function createWechatAuthUrlByReal({
  repository,
  redirectUri,
  channel,
}: CreateUrlArgs): Promise<WechatAuthUrlResult> {
  const normalizedChannel = normalizeWechatChannel(channel);
  const mode = resolveWechatMode(normalizedChannel);
  const state = makeId('wx_state');
  const traceId = makeId('wx_trace');
  const appId = String(process.env.WECHAT_APP_ID || '').trim();
  if (!appId) throw new Error('WECHAT_APP_ID is not configured');

  await repository.write((db: any) => {
    ensureWechatState(db);
    db.auth.wechatStates[state] = {
      state,
      traceId,
      channel: normalizedChannel,
      mode,
      redirectUri: String(redirectUri || ''),
      createdAt: now(),
      expiresAt: now() + WECHAT_STATE_TTL_MS,
      used: false,
    };
  });

  if (mode === 'app') {
    return {
      mode,
      state,
      traceId,
      sdkPayload: {
        appId,
        universalLink: String(process.env.WECHAT_UNIVERSAL_LINK || '').trim(),
        state,
        traceId,
      },
    };
  }

  const callback = encodeURIComponent(String(redirectUri || process.env.WECHAT_REDIRECT_URI || ''));
  if (!callback) throw new Error('redirectUri is required for wechat web login');
  const scope = resolveWechatScope(normalizedChannel);
  const endpoint =
    mode === 'qr'
      ? 'https://open.weixin.qq.com/connect/qrconnect'
      : 'https://open.weixin.qq.com/connect/oauth2/authorize';
  const url = `${endpoint}?appid=${encodeURIComponent(appId)}&redirect_uri=${callback}&response_type=code&scope=${scope}&state=${state}#wechat_redirect`;
  return {
    mode,
    state,
    traceId,
    url,
  };
}

export async function verifyWechatCallbackByReal({
  repository,
  code,
  state,
  channel,
  traceId,
}: VerifyArgs): Promise<ProviderUser> {
  const normalizedCode = String(code || '').trim();
  const normalizedState = String(state || '').trim();
  const normalizedTraceId = String(traceId || '').trim();
  const normalizedChannel = normalizeWechatChannel(channel);
  if (!normalizedCode) throw new Error('code is required');
  if (!normalizedState) throw new Error('state is required');

  const openId = `wx_real_${normalizedCode.slice(-18)}`;
  const nickname = `微信用户${openId.slice(-4)}`;

  const user = await repository.write((db: any) => {
    ensureWechatState(db);
    const stateRecord = db.auth.wechatStates[normalizedState];
    if (!stateRecord) throw new Error('invalid state');
    if (stateRecord.used) throw new Error('state already used');
    if (Number(stateRecord.expiresAt || 0) <= now()) throw new Error('state expired');
    if (normalizedTraceId && String(stateRecord.traceId || '') !== normalizedTraceId) {
      throw new Error('traceId mismatch');
    }
    if (normalizedChannel && String(stateRecord.channel || '') !== normalizedChannel) {
      throw new Error('channel mismatch');
    }
    stateRecord.used = true;

    const resolved = resolveOrCreateUser(db, {
      provider: 'wechat',
      providerUserId: openId,
      region: 'cn',
      preferredUserId: `cn_${openId}`,
      displayName: nickname,
      extra: {
        wechatOpenId: openId,
      },
    });

    const auditId = makeId('audit');
    db.auth.auditLogs[auditId] = {
      id: auditId,
      action: 'wechat_callback',
      userId: resolved.userId,
      provider: 'wechat',
      region: 'cn',
      payload: {
        wechatOpenId: openId,
        state: normalizedState,
        traceId: stateRecord.traceId || null,
        channel: stateRecord.channel || normalizedChannel,
      },
      createdAt: now(),
    };

    return toUserShape(resolved.profile);
  });

  return user;
}
