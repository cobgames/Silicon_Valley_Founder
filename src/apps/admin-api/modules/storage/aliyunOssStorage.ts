// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
// admin-api/modules/storage/aliyunOssStorage.ts — depth: src/apps/admin-api/modules/storage

import OSS from 'ali-oss';

interface AliyunOssConfigInput {
  region?: string;
  bucket?: string;
  accessKeyId?: string;
  accessKeySecret?: string;
  endpoint?: string;
}

interface ResolvedAliyunConfig {
  ready: boolean;
  missing: string[];
  region: string;
  bucket: string;
  accessKeyId: string;
  accessKeySecret: string;
  endpoint: string;
}

function normalizeConfig(config: AliyunOssConfigInput = {}): ResolvedAliyunConfig {
  const region = String(config.region || process.env.ALI_OSS_REGION || '').trim();
  const bucket = String(config.bucket || process.env.ALI_OSS_BUCKET || '').trim();
  const accessKeyId = String(config.accessKeyId || process.env.ALI_OSS_ACCESS_KEY_ID || '').trim();
  const accessKeySecret = String(
    config.accessKeySecret || process.env.ALI_OSS_ACCESS_KEY_SECRET || '',
  ).trim();
  const endpoint = String(config.endpoint || process.env.ALI_OSS_ENDPOINT || '').trim();

  const missing: string[] = [];
  if (!region) missing.push('ALI_OSS_REGION');
  if (!bucket) missing.push('ALI_OSS_BUCKET');
  if (!accessKeyId) missing.push('ALI_OSS_ACCESS_KEY_ID');
  if (!accessKeySecret) missing.push('ALI_OSS_ACCESS_KEY_SECRET');

  return {
    ready: missing.length === 0,
    missing,
    region,
    bucket,
    accessKeyId,
    accessKeySecret,
    endpoint,
  };
}

export function createAliyunOssStorageDriver(config: AliyunOssConfigInput = {}) {
  const resolved = normalizeConfig(config);
  const client = resolved.ready
    ? new OSS({
        region: resolved.region,
        bucket: resolved.bucket,
        accessKeyId: resolved.accessKeyId,
        accessKeySecret: resolved.accessKeySecret,
        endpoint: resolved.endpoint || undefined,
        secure: true,
      })
    : null;

  return {
    kind: 'aliyun' as const,
    bucket: resolved.bucket,
    ready: resolved.ready,
    missing: resolved.missing,
    async init() {
      return true as const;
    },
    async putObject(key: string, data: Buffer | string, meta: Record<string, unknown> = {}) {
      if (!client) {
        throw new Error(`aliyun oss not configured: missing ${resolved.missing.join(', ')}`);
      }
      await client.put(key, data as any, { headers: meta as any });
      return { bucket: resolved.bucket, key };
    },
    async removeObject(key: string) {
      if (!client) {
        throw new Error(`aliyun oss not configured: missing ${resolved.missing.join(', ')}`);
      }
      await client.delete(key);
      return { bucket: resolved.bucket, key };
    },
    async getObjectUrl(key: string, expiresSec = 3600) {
      if (!client) {
        throw new Error(`aliyun oss not configured: missing ${resolved.missing.join(', ')}`);
      }
      const url = client.signatureUrl(key, { expires: expiresSec });
      return { bucket: resolved.bucket, key, url };
    },
    async health() {
      if (!client) {
        return { ok: false, kind: 'aliyun' as const, missing: resolved.missing };
      }
      try {
        await client.list({ 'max-keys': 1 } as any, {});
        return { ok: true, kind: 'aliyun' as const, bucket: resolved.bucket };
      } catch (error) {
        return {
          ok: false,
          kind: 'aliyun' as const,
          detail: error instanceof Error ? error.message : String(error),
        };
      }
    },
  };
}
