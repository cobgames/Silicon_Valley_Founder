// admin-api/modules/storage/aliyunOssStorage.test.ts
//
// Verify the Aliyun OSS driver reports unconfigured state instead of crashing
// when env vars are absent. Live OSS calls are out of scope.

import { describe, expect, it } from 'vitest';
import { createAliyunOssStorageDriver } from './aliyunOssStorage.js';

describe('createAliyunOssStorageDriver (no config)', () => {
  it('reports missing fields and stays not-ready', () => {
    const driver = createAliyunOssStorageDriver({
      region: '',
      bucket: '',
      accessKeyId: '',
      accessKeySecret: '',
    });
    expect(driver.kind).toBe('aliyun');
    expect(driver.ready).toBe(false);
    expect(driver.missing).toContain('ALI_OSS_REGION');
    expect(driver.missing).toContain('ALI_OSS_BUCKET');
  });

  it('throws on putObject when not configured', async () => {
    const driver = createAliyunOssStorageDriver({
      region: '',
      bucket: '',
      accessKeyId: '',
      accessKeySecret: '',
    });
    await expect(driver.putObject('k', Buffer.from('hello'))).rejects.toThrow(
      /aliyun oss not configured/,
    );
  });

  it('reports health.ok=false when not configured', async () => {
    const driver = createAliyunOssStorageDriver({
      region: '',
      bucket: '',
      accessKeyId: '',
      accessKeySecret: '',
    });
    const health = await driver.health();
    expect(health.ok).toBe(false);
    expect(health.kind).toBe('aliyun');
  });
});
