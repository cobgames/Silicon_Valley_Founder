// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
import { makeId, now } from '../../dataStore.js';
import { createAliyunPreauth, verifyAliyunCredential } from './aliyunNumberAuthProvider.js';
import { createMockOneClickPreauth, verifyMockOneClickCredential } from './mockOneClickProvider.js';
import { resolveOrCreateUser } from './identityLinker.js';

function normalizePhone(input) {
  const value = String(input || '')
    .trim()
    .replace(/\s+/g, '');
  if (!value) throw new Error('phone is required');
  if (!/^\+?[0-9]{8,18}$/.test(value)) {
    throw new Error('invalid phone format');
  }
  return value;
}

function resolveProviderMode() {
  const mode = String(process.env.AUTH_CN_ONE_CLICK_PROVIDER || 'aliyun')
    .trim()
    .toLowerCase();
  if (mode === 'mock') return 'mock';
  return 'aliyun';
}

function allowMockFallback() {
  return (
    String(process.env.AUTH_CN_ONE_CLICK_ALLOW_MOCK || '')
      .trim()
      .toLowerCase() === 'true'
  );
}

function resolveAliyunReady() {
  return [
    'ALIYUN_NUMBER_AUTH_ENDPOINT',
    'ALIYUN_NUMBER_AUTH_ACCESS_KEY_ID',
    'ALIYUN_NUMBER_AUTH_ACCESS_KEY_SECRET',
  ].every((key) => String(process.env[key] || '').trim().length > 0);
}

function ensureAuthState(db) {
  db.auth = db.auth && typeof db.auth === 'object' ? db.auth : {};
  db.auth.auditLogs =
    db.auth.auditLogs && typeof db.auth.auditLogs === 'object' ? db.auth.auditLogs : {};
}

async function preauthByMode({ cache, channel, traceId }) {
  const mode = resolveProviderMode();
  if (mode === 'mock') {
    return createMockOneClickPreauth({ cache, channel, traceId });
  }

  if (!resolveAliyunReady()) {
    if (!allowMockFallback()) {
      throw new Error('aliyun one-click provider is not configured');
    }
    return createMockOneClickPreauth({ cache, channel, traceId });
  }

  return createAliyunPreauth({ channel, traceId });
}

async function verifyByMode({ cache, credentialToken, traceId, channel }) {
  const mode = resolveProviderMode();
  if (mode === 'mock') {
    return verifyMockOneClickCredential({ cache, credentialToken, traceId, channel });
  }

  if (!resolveAliyunReady()) {
    if (!allowMockFallback()) {
      throw new Error('aliyun one-click provider is not configured');
    }
    return verifyMockOneClickCredential({ cache, credentialToken, traceId, channel });
  }

  return verifyAliyunCredential({ credentialToken, traceId, channel });
}

export async function createOneClickPreauth({ cache, channel }) {
  const normalizedChannel =
    String(channel || 'h5')
      .trim()
      .toLowerCase() === 'ios'
      ? 'ios'
      : 'h5';
  const traceId = makeId('oc_trace');
  return preauthByMode({ cache, channel: normalizedChannel, traceId });
}

export async function verifyOneClickCredential({
  repository,
  cache,
  credentialToken,
  traceId,
  channel,
}) {
  const normalizedChannel =
    String(channel || 'h5')
      .trim()
      .toLowerCase() === 'ios'
      ? 'ios'
      : 'h5';
  const resolved = await verifyByMode({
    cache,
    credentialToken,
    traceId,
    channel: normalizedChannel,
  });

  const normalizedPhone = normalizePhone(resolved.phone);
  const user = await repository.write((db) => {
    ensureAuthState(db);
    const resolvedUser = resolveOrCreateUser(db, {
      provider: 'one_click',
      providerUserId: normalizedPhone,
      region: 'cn',
      preferredUserId: `cn_${normalizedPhone.replace(/\D+/g, '')}`,
      phone: normalizedPhone,
      displayName: `用户${normalizedPhone.slice(-4)}`,
      preferPhoneMatch: true,
    });

    const auditId = makeId('audit');
    db.auth.auditLogs[auditId] = {
      id: auditId,
      action: 'oneclick_verify',
      userId: resolvedUser.userId,
      provider: 'one_click',
      region: 'cn',
      payload: {
        traceId: resolved.traceId,
        channel: normalizedChannel,
        carrier: resolved.carrier || 'unknown',
      },
      createdAt: now(),
    };

    return {
      id: resolvedUser.userId,
      phone: normalizedPhone,
      email: resolvedUser.profile.email || undefined,
      displayName: resolvedUser.profile.displayName,
      provider: 'one_click',
      region: 'cn',
      created_at: new Date(resolvedUser.profile.createdAt || now()).toISOString(),
      updated_at: new Date(resolvedUser.profile.updatedAt || now()).toISOString(),
    };
  });

  return user;
}
