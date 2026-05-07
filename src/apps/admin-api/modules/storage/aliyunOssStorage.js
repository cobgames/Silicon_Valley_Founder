import OSS from 'ali-oss';

function normalizeConfig(config = {}) {
  const region = String(config.region || process.env.ALI_OSS_REGION || '').trim();
  const bucket = String(config.bucket || process.env.ALI_OSS_BUCKET || '').trim();
  const accessKeyId = String(config.accessKeyId || process.env.ALI_OSS_ACCESS_KEY_ID || '').trim();
  const accessKeySecret = String(
    config.accessKeySecret || process.env.ALI_OSS_ACCESS_KEY_SECRET || '',
  ).trim();
  const endpoint = String(config.endpoint || process.env.ALI_OSS_ENDPOINT || '').trim();

  const missing = [];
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

export function createAliyunOssStorageDriver(config = {}) {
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
    kind: 'aliyun',
    bucket: resolved.bucket,
    ready: resolved.ready,
    missing: resolved.missing,
    async init() {
      return true;
    },
    async putObject(key, data, meta = {}) {
      if (!client)
        throw new Error(`aliyun oss not configured: missing ${resolved.missing.join(', ')}`);
      await client.put(key, data, { headers: meta });
      return { bucket: resolved.bucket, key };
    },
    async removeObject(key) {
      if (!client)
        throw new Error(`aliyun oss not configured: missing ${resolved.missing.join(', ')}`);
      await client.delete(key);
      return { bucket: resolved.bucket, key };
    },
    async getObjectUrl(key, expiresSec = 3600) {
      if (!client)
        throw new Error(`aliyun oss not configured: missing ${resolved.missing.join(', ')}`);
      const url = client.signatureUrl(key, {
        expires: expiresSec,
      });
      return { bucket: resolved.bucket, key, url };
    },
    async health() {
      if (!client) {
        return { ok: false, kind: 'aliyun', missing: resolved.missing };
      }
      try {
        await client.list({ 'max-keys': 1 });
        return { ok: true, kind: 'aliyun', bucket: resolved.bucket };
      } catch (error) {
        return {
          ok: false,
          kind: 'aliyun',
          detail: error instanceof Error ? error.message : String(error),
        };
      }
    },
  };
}
