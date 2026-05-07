// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
import { makeId } from '../../dataStore.js';

const MOCK_TOKEN_TTL_SEC = Math.max(30, Number(process.env.AUTH_CN_ONE_CLICK_MOCK_TTL_SEC || 180));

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

function pickMockPhone() {
  const suffix = `${Math.floor(10000000 + Math.random() * 90000000)}`;
  return `+86139${suffix}`;
}

function mockCredentialCacheKey(token) {
  return `auth:oneclick:mock:${token}`;
}

export async function createMockOneClickPreauth({ cache, channel, traceId }) {
  const credentialToken = `mock_oc_${makeId('token')}`;
  const phone = pickMockPhone();
  const carrier = 'mock';

  await cache.set(
    mockCredentialCacheKey(credentialToken),
    JSON.stringify({
      credentialToken,
      traceId,
      channel,
      phone,
      carrier,
      createdAt: Date.now(),
    }),
    MOCK_TOKEN_TTL_SEC,
  );

  return {
    vendor: 'mock',
    traceId,
    credentialToken,
    expiresInSec: MOCK_TOKEN_TTL_SEC,
    sdkPayload: {
      mock: true,
      channel,
      traceId,
    },
  };
}

export async function verifyMockOneClickCredential({ cache, credentialToken, traceId, channel }) {
  const token = String(credentialToken || '').trim();
  const normalizedTraceId = String(traceId || '').trim();
  const normalizedChannel = String(channel || 'h5')
    .trim()
    .toLowerCase();
  if (!token) throw new Error('credentialToken is required');

  const raw = await cache.get(mockCredentialCacheKey(token));
  if (!raw) {
    throw new Error('one-click credential expired or invalid');
  }

  let payload = null;
  try {
    payload = JSON.parse(String(raw));
  } catch {
    payload = null;
  }
  if (!payload || String(payload.credentialToken || '') !== token) {
    throw new Error('invalid one-click credential');
  }

  if (normalizedTraceId && String(payload.traceId || '') !== normalizedTraceId) {
    throw new Error('traceId mismatch');
  }

  if (String(payload.channel || '').toLowerCase() !== normalizedChannel) {
    throw new Error('channel mismatch');
  }

  await cache.del(mockCredentialCacheKey(token));

  return {
    phone: normalizePhone(payload.phone),
    carrier: String(payload.carrier || 'mock').toLowerCase(),
    traceId: String(payload.traceId || normalizedTraceId),
  };
}
