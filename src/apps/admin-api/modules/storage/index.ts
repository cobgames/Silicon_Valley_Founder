// admin-api/modules/storage/index.ts — depth: src/apps/admin-api/modules/storage

import { createAliyunOssStorageDriver } from './aliyunOssStorage.js';
import { createMinioStorageDriver } from './minioStorage.js';

export interface StorageDriver {
  kind: 'minio' | 'aliyun';
  bucket: string;
  ready: boolean;
  missing: string[];
  init(): Promise<void | true>;
  putObject(
    key: string,
    data: Buffer | string,
    meta?: Record<string, unknown>,
  ): Promise<{ bucket: string; key: string }>;
  removeObject(key: string): Promise<{ bucket: string; key: string }>;
  getObjectUrl(
    key: string,
    expiresSec?: number,
  ): Promise<{ bucket: string; key: string; url: string }>;
  health(): Promise<{
    ok: boolean;
    kind: string;
    bucket?: string;
    missing?: string[];
    detail?: string;
  }>;
}

function normalizeDriver(value: unknown): 'aliyun' | 'minio' {
  const raw = String(value || '')
    .trim()
    .toLowerCase();
  if (raw === 'aliyun' || raw === 'oss') return 'aliyun';
  return 'minio';
}

export function createStorageDriver(): StorageDriver {
  const driver = normalizeDriver(process.env.OSS_DRIVER || process.env.STORAGE_DRIVER || 'minio');
  if (driver === 'aliyun') {
    return createAliyunOssStorageDriver() as StorageDriver;
  }
  return createMinioStorageDriver() as StorageDriver;
}
