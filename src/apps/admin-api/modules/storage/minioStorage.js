import { Client as MinioClient } from 'minio';

function toBool(value) {
  const raw = String(value || '')
    .trim()
    .toLowerCase();
  return raw === '1' || raw === 'true' || raw === 'yes' || raw === 'on';
}

function normalizeConfig(config = {}) {
  const endPoint = String(config.endPoint || process.env.MINIO_ENDPOINT || '127.0.0.1').trim();
  const port = Number(config.port || process.env.MINIO_PORT || 9000);
  const useSSL = toBool(config.useSSL ?? process.env.MINIO_USE_SSL);
  const accessKey = String(config.accessKey || process.env.MINIO_ACCESS_KEY || '').trim();
  const secretKey = String(config.secretKey || process.env.MINIO_SECRET_KEY || '').trim();
  const bucket = String(config.bucket || process.env.MINIO_BUCKET || 'sanctuary-dev').trim();

  const missing = [];
  if (!accessKey) missing.push('MINIO_ACCESS_KEY');
  if (!secretKey) missing.push('MINIO_SECRET_KEY');

  return {
    missing,
    ready: missing.length === 0,
    endPoint,
    port: Number.isFinite(port) ? Math.max(1, Math.floor(port)) : 9000,
    useSSL,
    accessKey,
    secretKey,
    bucket,
  };
}

export function createMinioStorageDriver(config = {}) {
  const resolved = normalizeConfig(config);
  const client = resolved.ready
    ? new MinioClient({
        endPoint: resolved.endPoint,
        port: resolved.port,
        useSSL: resolved.useSSL,
        accessKey: resolved.accessKey,
        secretKey: resolved.secretKey,
      })
    : null;

  async function ensureBucket() {
    if (!client) return;
    const exists = await client.bucketExists(resolved.bucket).catch(() => false);
    if (!exists) {
      await client.makeBucket(resolved.bucket, process.env.MINIO_REGION || 'us-east-1');
    }
  }

  return {
    kind: 'minio',
    bucket: resolved.bucket,
    ready: resolved.ready,
    missing: resolved.missing,
    async init() {
      if (!client) return;
      await ensureBucket();
    },
    async putObject(key, data, meta = {}) {
      if (!client) throw new Error(`minio not configured: missing ${resolved.missing.join(', ')}`);
      await ensureBucket();
      await client.putObject(resolved.bucket, key, data, meta);
      return { bucket: resolved.bucket, key };
    },
    async removeObject(key) {
      if (!client) throw new Error(`minio not configured: missing ${resolved.missing.join(', ')}`);
      await client.removeObject(resolved.bucket, key);
      return { bucket: resolved.bucket, key };
    },
    async getObjectUrl(key, expiresSec = 3600) {
      if (!client) throw new Error(`minio not configured: missing ${resolved.missing.join(', ')}`);
      const url = await client.presignedGetObject(resolved.bucket, key, expiresSec);
      return { bucket: resolved.bucket, key, url };
    },
    async health() {
      if (!client) {
        return { ok: false, kind: 'minio', missing: resolved.missing };
      }
      try {
        await ensureBucket();
        await client.listBuckets();
        return { ok: true, kind: 'minio', bucket: resolved.bucket };
      } catch (error) {
        return {
          ok: false,
          kind: 'minio',
          detail: error instanceof Error ? error.message : String(error),
        };
      }
    },
  };
}
