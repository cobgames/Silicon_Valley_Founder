// admin-api/modules/auth/providers/mockOneClickProvider.ts — depth: src/apps/admin-api/modules/auth/providers

import { makeId } from '../../dataStore.js';
import type { CacheClient } from '../../cache/redisClient.js';
import type { OneClickChannel, OneClickCredential, OneClickPreauthResult } from './types.js';

const MOCK_TOKEN_TTL_SEC = Math.max(30, Number(process.env.AUTH_CN_ONE_CLICK_MOCK_TTL_SEC || 180));

interface PreauthArgs {
  cache: CacheClient;
  channel: OneClickChannel;
  traceId: string;
}

interface VerifyArgs {
  cache: CacheClient;
  credentialToken?: unknown;
  traceId?: unknown;
  channel?: unknown;
}

function normalizePhone(input: unknown): string {
  const value = String(input || '')
    .trim()
    .replace(/\s+/g, '');
  if (!value) throw new Error('phone is required');
  if (!/^\+?[0-9]{8,18}$/.test(value)) {
    throw new Error('invalid phone format');
  }
  return value;
}

function pickMockPhone(): string {
  const suffix = `${Math.floor(10000000 + Math.random() * 90000000)}`;
  return `+86139${suffix}`;
}

function mockCredentialCacheKey(token: string): string {
  return `auth:oneclick:mock:${token}`;
}

export async function createMockOneClickPreauth({
  cache,
  channel,
  traceId,
}: PreauthArgs): Promise<OneClickPreauthResult> {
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

export async function verifyMockOneClickCredential({
  cache,
  credentialToken,
  traceId,
  channel,
}: VerifyArgs): Promise<OneClickCredential> {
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

  let payload: {
    credentialToken?: string;
    traceId?: string;
    channel?: string;
    phone?: unknown;
    carrier?: unknown;
  } | null = null;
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
