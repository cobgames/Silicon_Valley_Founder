import { makeId, now } from '../../dataStore.js';

const SMS_CODE_TTL_SEC = Math.max(60, Number(process.env.AUTH_SMS_CODE_TTL_SEC || 300));
const SMS_SEND_INTERVAL_SEC = Math.max(10, Number(process.env.AUTH_SMS_SEND_INTERVAL_SEC || 30));

function normalizePhone(input) {
  const value = String(input || '').trim();
  if (!value) throw new Error('phone is required');
  if (!/^\+?[0-9]{8,18}$/.test(value.replace(/\s+/g, ''))) {
    throw new Error('invalid phone format');
  }
  return value.replace(/\s+/g, '');
}

function createCode() {
  return `${Math.floor(100000 + Math.random() * 900000)}`;
}

function ensureSmsState(db) {
  db.auth = db.auth && typeof db.auth === 'object' ? db.auth : {};
  db.auth.auditLogs = db.auth.auditLogs && typeof db.auth.auditLogs === 'object' ? db.auth.auditLogs : {};
}

function buildSmsCodeCacheKey(phone) {
  return `sms:code:${phone}`;
}

function buildSmsLimitCacheKey(phone) {
  return `sms:send_limit:${phone}`;
}

export async function sendSmsCode({ repository, cache, phone }) {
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
    SMS_CODE_TTL_SEC
  );

  await repository.write((db) => {
    ensureSmsState(db);
    const auditId = makeId('audit');
    db.auth.auditLogs[auditId] = {
      id: auditId,
      action: 'sms_send',
      phone: normalizedPhone,
      createdAt: now(),
    };
  });

  return {
    sent: true,
    expiresInSec: SMS_CODE_TTL_SEC,
    devCode: process.env.NODE_ENV === 'production' ? undefined : code,
  };
}

export async function verifySmsCode({ repository, cache, phone, code }) {
  const normalizedPhone = normalizePhone(phone);
  const normalizedCode = String(code || '').trim();
  if (!/^\d{4,8}$/.test(normalizedCode)) throw new Error('invalid code format');

  const cacheKey = buildSmsCodeCacheKey(normalizedPhone);
  const payloadRaw = await cache.get(cacheKey);
  if (!payloadRaw) {
    throw new Error('code not found');
  }

  let payload = null;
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

  const user = await repository.write((db) => {
    ensureSmsState(db);

    const userId = `cn_${normalizedPhone.replace(/\D+/g, '')}`;
    db.users = db.users && typeof db.users === 'object' ? db.users : {};
    const existing = db.users[userId] || {};
    const profile = {
      ...existing,
      userId,
      displayName: existing.displayName || `用户${normalizedPhone.slice(-4)}`,
      phone: normalizedPhone,
      email: existing.email || null,
      provider: 'sms',
      region: 'cn',
      createdAt: existing.createdAt || now(),
      updatedAt: now(),
    };
    db.users[userId] = profile;

    const auditId = makeId('audit');
    db.auth.auditLogs[auditId] = {
      id: auditId,
      action: 'sms_verify',
      phone: normalizedPhone,
      userId,
      createdAt: now(),
    };

    return {
      id: userId,
      phone: normalizedPhone,
      displayName: profile.displayName,
      provider: 'sms',
      region: 'cn',
      created_at: new Date(profile.createdAt).toISOString(),
      updated_at: new Date(profile.updatedAt).toISOString(),
    };
  });

  return user;
}
