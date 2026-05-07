// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
import { createWechatAuthUrlByMock, verifyWechatCallbackByMock } from './mockWechatProvider.js';
import { createWechatAuthUrlByReal, verifyWechatCallbackByReal } from './realWechatProvider.js';

function resolveWechatProvider() {
  const mode = String(process.env.AUTH_CN_WECHAT_PROVIDER || 'mock')
    .trim()
    .toLowerCase();
  if (mode === 'real') return 'real';
  return 'mock';
}

function allowWechatMock() {
  const raw = String(process.env.AUTH_CN_WECHAT_ALLOW_MOCK || '')
    .trim()
    .toLowerCase();
  if (!raw) return true;
  return raw === 'true';
}

function resolveRealWechatReady() {
  return Boolean(
    String(process.env.WECHAT_APP_ID || '').trim() &&
    String(process.env.WECHAT_APP_SECRET || '').trim(),
  );
}

export function normalizeWechatChannel(input) {
  const value = String(input || '')
    .trim()
    .toLowerCase();
  if (value === 'ios') return 'ios';
  if (value === 'pc') return 'pc';
  return 'h5';
}

function selectWechatHandlers() {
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

export async function createWechatAuthUrl(params) {
  const handlers = selectWechatHandlers();
  return handlers.createWechatAuthUrl(params);
}

export async function verifyWechatCallback(params) {
  const handlers = selectWechatHandlers();
  return handlers.verifyWechatCallback(params);
}
