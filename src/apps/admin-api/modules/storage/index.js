import { createAliyunOssStorageDriver } from './aliyunOssStorage.js';
import { createMinioStorageDriver } from './minioStorage.js';

function normalizeDriver(value) {
  const raw = String(value || '')
    .trim()
    .toLowerCase();
  if (raw === 'aliyun' || raw === 'oss') return 'aliyun';
  return 'minio';
}

export function createStorageDriver() {
  const driver = normalizeDriver(process.env.OSS_DRIVER || process.env.STORAGE_DRIVER || 'minio');
  if (driver === 'aliyun') {
    return createAliyunOssStorageDriver();
  }
  return createMinioStorageDriver();
}
