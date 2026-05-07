// admin-api/modules/auth/providers/aliyunNumberAuthProvider.ts — depth: src/apps/admin-api/modules/auth/providers

import type { OneClickChannel, OneClickCredential, OneClickPreauthResult } from './types.js';

interface PreauthArgs {
  channel: OneClickChannel;
  traceId: string;
}

interface VerifyArgs {
  credentialToken?: unknown;
  traceId?: unknown;
  channel?: unknown;
}

interface BaseConfig {
  endpoint: string;
  accessKeyId: string;
  accessKeySecret: string;
  scene: string;
}

function normalizePhone(input: unknown): string {
  const value = String(input || '')
    .trim()
    .replace(/\s+/g, '');
  if (!value) throw new Error('phone is required');
  if (!/^\+?[0-9]{8,18}$/.test(value)) {
    throw new Error('invalid phone format from aliyun');
  }
  return value;
}

function requiredEnv(name: string): string {
  const value = String(process.env[name] || '').trim();
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function resolveBaseConfig(): BaseConfig {
  return {
    endpoint: requiredEnv('ALIYUN_NUMBER_AUTH_ENDPOINT'),
    accessKeyId: requiredEnv('ALIYUN_NUMBER_AUTH_ACCESS_KEY_ID'),
    accessKeySecret: requiredEnv('ALIYUN_NUMBER_AUTH_ACCESS_KEY_SECRET'),
    scene: String(process.env.ALIYUN_NUMBER_AUTH_SCENE || 'sanctuary_login').trim(),
  };
}

export async function createAliyunPreauth({
  channel,
  traceId,
}: PreauthArgs): Promise<OneClickPreauthResult> {
  const config = resolveBaseConfig();
  return {
    vendor: 'aliyun',
    traceId,
    expiresInSec: 180,
    sdkPayload: {
      endpoint: config.endpoint,
      scene: config.scene,
      channel,
      traceId,
    },
  };
}

export async function verifyAliyunCredential({
  credentialToken,
  traceId,
  channel,
}: VerifyArgs): Promise<OneClickCredential> {
  const config = resolveBaseConfig();
  const token = String(credentialToken || '').trim();
  const normalizedTraceId = String(traceId || '').trim();
  const normalizedChannel = String(channel || 'h5')
    .trim()
    .toLowerCase();

  if (!token) throw new Error('credentialToken is required');
  if (!normalizedTraceId) throw new Error('traceId is required');

  const response = await fetch(config.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-aliyun-access-key-id': config.accessKeyId,
      'x-aliyun-access-key-secret': config.accessKeySecret,
    },
    body: JSON.stringify({
      credentialToken: token,
      traceId: normalizedTraceId,
      scene: config.scene,
      channel: normalizedChannel,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    data?: { phone?: unknown; carrier?: unknown; traceId?: unknown };
    phone?: unknown;
    carrier?: unknown;
    traceId?: unknown;
  };
  if (!response.ok || payload?.ok === false) {
    throw new Error(payload?.error || `aliyun number auth verify failed (${response.status})`);
  }

  const data = payload?.data && typeof payload.data === 'object' ? payload.data : payload;
  const phone = normalizePhone(data?.phone);
  const carrier = String(data?.carrier || 'unknown')
    .trim()
    .toLowerCase();

  return {
    phone,
    carrier,
    traceId: String(data?.traceId || normalizedTraceId),
  };
}
