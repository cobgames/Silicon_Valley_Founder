// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
import { makeId, now } from '../../../dataStore.js';
import { resolveOrCreateUser } from '../identityLinker.js';

const WECHAT_STATE_TTL_MS = 5 * 60 * 1000;

function normalizeWechatChannel(input) {
  const value = String(input || '')
    .trim()
    .toLowerCase();
  if (value === 'ios') return 'ios';
  if (value === 'pc') return 'pc';
  return 'h5';
}

function ensureWechatState(db) {
  db.auth = db.auth && typeof db.auth === 'object' ? db.auth : {};
  db.auth.wechatStates =
    db.auth.wechatStates && typeof db.auth.wechatStates === 'object' ? db.auth.wechatStates : {};
  db.auth.auditLogs =
    db.auth.auditLogs && typeof db.auth.auditLogs === 'object' ? db.auth.auditLogs : {};
}

function resolveWechatMode(channel) {
  if (channel === 'ios') return 'app';
  if (channel === 'pc') return 'qr';
  return 'oauth';
}

function buildMockCode(channel, traceId) {
  return `wx_mock_${channel}_${traceId.slice(-8)}`;
}

function buildMockPhone() {
  const suffix = `${Math.floor(10000000 + Math.random() * 90000000)}`;
  return `+86139${suffix}`;
}

function toUserShape(profile) {
  return {
    id: profile.userId,
    email: profile.email || undefined,
    phone: profile.phone || undefined,
    displayName: profile.displayName,
    provider: 'wechat',
    region: 'cn',
    created_at: new Date(profile.createdAt || now()).toISOString(),
    updated_at: new Date(profile.updatedAt || now()).toISOString(),
  };
}

export async function createWechatAuthUrlByMock({ repository, redirectUri, channel }) {
  const normalizedChannel = normalizeWechatChannel(channel);
  const mode = resolveWechatMode(normalizedChannel);
  const state = makeId('wx_state');
  const traceId = makeId('wx_trace');
  const mockCode = buildMockCode(normalizedChannel, traceId);
  const mockPhone = buildMockPhone();

  await repository.write((db) => {
    ensureWechatState(db);
    db.auth.wechatStates[state] = {
      state,
      traceId,
      channel: normalizedChannel,
      mode,
      redirectUri: String(redirectUri || ''),
      mockCode,
      mockPhone,
      createdAt: now(),
      expiresAt: now() + WECHAT_STATE_TTL_MS,
      used: false,
    };
  });

  const callback = encodeURIComponent(
    String(redirectUri || 'https://example.com/auth/wechat/callback'),
  );
  const baseUrl = `https://mock.weixin.local/auth?state=${encodeURIComponent(state)}&traceId=${encodeURIComponent(traceId)}`;

  return {
    mode,
    state,
    traceId,
    url: `${baseUrl}&redirect_uri=${callback}`,
    sdkPayload: {
      mock: true,
      traceId,
      state,
      channel: normalizedChannel,
      mockCode,
      mockPhone,
    },
  };
}

export async function verifyWechatCallbackByMock({ repository, code, state, channel, traceId }) {
  const normalizedCode = String(code || '').trim();
  const normalizedState = String(state || '').trim();
  const normalizedTraceId = String(traceId || '').trim();
  const normalizedChannel = normalizeWechatChannel(channel);
  if (!normalizedCode) throw new Error('code is required');
  if (!normalizedState) throw new Error('state is required');

  const user = await repository.write((db) => {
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

    const wechatOpenId = `wx_${normalizedCode.slice(-18)}`;
    const mockPhone = String(stateRecord.mockPhone || '').trim();
    const resolved = resolveOrCreateUser(db, {
      provider: 'wechat',
      providerUserId: wechatOpenId,
      region: 'cn',
      preferredUserId: `cn_${wechatOpenId}`,
      displayName: `微信用户${wechatOpenId.slice(-4)}`,
      phone: mockPhone || undefined,
      extra: {
        wechatOpenId,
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
        wechatOpenId,
        state: normalizedState,
        traceId: stateRecord.traceId || null,
        channel: stateRecord.channel || normalizedChannel,
        mockPhone: mockPhone || null,
      },
      createdAt: now(),
    };

    return toUserShape(resolved.profile);
  });

  return user;
}
