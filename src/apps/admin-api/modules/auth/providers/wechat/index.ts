// admin-api/modules/auth/providers/wechat/index.ts — depth: src/apps/admin-api/modules/auth/providers/wechat

import { createWechatAuthUrlByMock, verifyWechatCallbackByMock } from './mockWechatProvider.js';
import { createWechatAuthUrlByReal, verifyWechatCallbackByReal } from './realWechatProvider.js';
import type { Repository } from '../../../repository/index.js';
import type { ProviderUser, WechatAuthUrlResult, WechatChannel } from '../types.js';

interface CreateUrlArgs {
  repository: Repository;
  redirectUri?: unknown;
  channel?: unknown;
  userAgent?: unknown;
}

interface VerifyArgs {
  repository: Repository;
  code?: unknown;
  state?: unknown;
  channel?: unknown;
  traceId?: unknown;
}

interface WechatHandlers {
  createWechatAuthUrl: (args: CreateUrlArgs) => Promise<WechatAuthUrlResult>;
  verifyWechatCallback: (args: VerifyArgs) => Promise<ProviderUser>;
}

function resolveWechatProvider(): 'real' | 'mock' {
  const mode = String(process.env.AUTH_CN_WECHAT_PROVIDER || 'mock')
    .trim()
    .toLowerCase();
  if (mode === 'real') return 'real';
  return 'mock';
}

function allowWechatMock(): boolean {
  const raw = String(process.env.AUTH_CN_WECHAT_ALLOW_MOCK || '')
    .trim()
    .toLowerCase();
  if (!raw) return true;
  return raw === 'true';
}

function resolveRealWechatReady(): boolean {
  return Boolean(
    String(process.env.WECHAT_APP_ID || '').trim() &&
    String(process.env.WECHAT_APP_SECRET || '').trim(),
  );
}

export function normalizeWechatChannel(input: unknown): WechatChannel {
  const value = String(input || '')
    .trim()
    .toLowerCase();
  if (value === 'ios') return 'ios';
  if (value === 'pc') return 'pc';
  return 'h5';
}

function selectWechatHandlers(): WechatHandlers {
  const provider = resolveWechatProvider();
  if (provider === 'real') {
    if (resolveRealWechatReady()) {
      return {
        createWechatAuthUrl: createWechatAuthUrlByReal,
        verifyWechatCallback: verifyWechatCallbackByReal,
      };
    }
    if (!allowWechatMock()) {
      throw new Error('wechat provider is not configured');
    }
  }
  return {
    createWechatAuthUrl: createWechatAuthUrlByMock,
    verifyWechatCallback: verifyWechatCallbackByMock,
  };
}

export async function createWechatAuthUrl(params: CreateUrlArgs): Promise<WechatAuthUrlResult> {
  const handlers = selectWechatHandlers();
  return handlers.createWechatAuthUrl(params);
}

export async function verifyWechatCallback(params: VerifyArgs): Promise<ProviderUser> {
  const handlers = selectWechatHandlers();
  return handlers.verifyWechatCallback(params);
}
