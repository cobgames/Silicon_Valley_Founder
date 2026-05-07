// admin-api/modules/auth/providers/sms/mockSmsProvider.ts — depth: src/apps/admin-api/modules/auth/providers/sms

import { makeId, now } from '../../../dataStore.js';
import { resolveOrCreateUser } from '../identityLinker.js';
import type { CacheClient } from '../../../cache/redisClient.js';
import type { Repository } from '../../../repository/index.js';
import type { IdentityProfile, ProviderUser, SmsSendResult } from '../types.js';

const SMS_CODE_TTL_SEC = Math.max(60, Number(process.env.AUTH_SMS_CODE_TTL_SEC || 300));
const SMS_SEND_INTERVAL_SEC = Math.max(10, Number(process.env.AUTH_SMS_SEND_INTERVAL_SEC || 30));

interface SendArgs {
  repository: Repository;
  cache: CacheClient;
  phone: unknown;
}

interface VerifyArgs {
  repository: Repository;
  cache: CacheClient;
  phone: unknown;
  code: unknown;
}

function normalizePhone(input: unknown): string {
  const value = String(input || '').trim();
  if (!value) throw new Error('phone is required');
  const normalized = value.replace(/\s+/g, '');
  if (!/^\+?[0-9]{8,18}$/.test(normalized)) {
    throw new Error('invalid phone format');
  }
  return normalized;
}

function createCode(): string {
  return `${Math.floor(100000 + Math.random() * 900000)}`;
}

function ensureSmsState(db: any): void {
  db.auth = db.auth && typeof db.auth === 'object' ? db.auth : {};
  db.auth.auditLogs =
    db.auth.auditLogs && typeof db.auth.auditLogs === 'object' ? db.auth.auditLogs : {};
}

function buildSmsCodeCacheKey(phone: string): string {
  return `sms:code:${phone}`;
}

function buildSmsLimitCacheKey(phone: string): string {
  return `sms:send_limit:${phone}`;
}

function toUserShape(profile: IdentityProfile): ProviderUser {
  return {
    id: profile.userId,
    phone: profile.phone || null,
    email: profile.email || null,
    displayName: profile.displayName,
    provider: 'sms',
    region: 'cn',
    created_at: new Date(profile.createdAt || now()).toISOString(),
    updated_at: new Date(profile.updatedAt || now()).toISOString(),
  };
}

export async function sendSmsCodeByMock({
  repository,
  cache,
  phone,
}: SendArgs): Promise<SmsSendResult> {
  const normalizedPhone = normalizePhone(phone);
  const code = createCode();

  const limitKey = buildSmsLimitCacheKey(normalizedPhone);
  const existed = await cache.get(limitKey);
  if (existed) {
    throw new Error('SMS send too frequent');
  }

  await cache.set(limitKey, String(now()), SMS_SEND_INTERVAL_SEC);
  await cache.set(
    buildSmsCodeCacheKey(normalizedPhone),
    JSON.stringify({
      phone: normalizedPhone,
      code,
      createdAt: now(),
      expiresAt: now() + SMS_CODE_TTL_SEC * 1000,
      attempts: 0,
    }),
    SMS_CODE_TTL_SEC,
  );

  await repository.write((db: any) => {
    ensureSmsState(db);
    const auditId = makeId('audit');
    db.auth.auditLogs[auditId] = {
      id: auditId,
      action: 'sms_send',
      provider: 'sms',
      region: 'cn',
      payload: {
        phone: normalizedPhone,
      },
      createdAt: now(),
    };
  });

  return {
    sent: true,
    expiresInSec: SMS_CODE_TTL_SEC,
    devCode: process.env.NODE_ENV === 'production' ? undefined : code,
  };
}

export async function verifySmsCodeByMock({
  repository,
  cache,
  phone,
  code,
}: VerifyArgs): Promise<ProviderUser> {
  const normalizedPhone = normalizePhone(phone);
  const normalizedCode = String(code || '').trim();
  if (!/^\d{4,8}$/.test(normalizedCode)) throw new Error('invalid code format');

  const cacheKey = buildSmsCodeCacheKey(normalizedPhone);
  const payloadRaw = await cache.get(cacheKey);
  if (!payloadRaw) {
    throw new Error('code not found');
  }

  let payload: { code?: string; expiresAt?: number } | null = null;
  try {
    payload = JSON.parse(String(payloadRaw));
  } catch {
    payload = null;
  }
  if (!payload || String(payload.code || '') !== normalizedCode) {
    throw new Error('invalid code');
  }
  if (Number(payload.expiresAt || 0) <= now()) {
    throw new Error('code expired');
  }

  await cache.del(cacheKey);

  const user = await repository.write((db: any) => {
    ensureSmsState(db);
    const resolved = resolveOrCreateUser(db, {
      provider: 'sms',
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
      action: 'sms_verify',
      provider: 'sms',
      region: 'cn',
      userId: resolved.userId,
      payload: {
        phone: normalizedPhone,
      },
      createdAt: now(),
    };

    return toUserShape(resolved.profile);
  });

  return user;
}
