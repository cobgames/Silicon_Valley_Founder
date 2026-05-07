// admin-api/modules/auth/tokenService.test.ts
//
// ADR-0009 §8: in production, refuse to boot when the JWT secrets are still
// the dev placeholders or shorter than the minimum length.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// `assertProductionSecretsHardened` reads ACCESS_SECRET / REFRESH_SECRET at
// module-load time, so each test resets modules + env before importing.
const ORIG = { ...process.env };

beforeEach(() => {
  vi.resetModules();
  process.env = { ...ORIG };
});

afterEach(() => {
  process.env = { ...ORIG };
});

describe('assertProductionSecretsHardened', () => {
  it('is a no-op in dev mode regardless of placeholder secrets', async () => {
    process.env.NODE_ENV = 'development';
    process.env.AUTH_ACCESS_SECRET = 'dev_access_secret_change_me';
    process.env.AUTH_REFRESH_SECRET = 'dev_refresh_secret_change_me';
    const { assertProductionSecretsHardened } = await import('./tokenService.js');
    expect(() => assertProductionSecretsHardened()).not.toThrow();
  });

  it('throws in production when access secret is the dev placeholder', async () => {
    process.env.NODE_ENV = 'production';
    process.env.AUTH_ACCESS_SECRET = 'dev_access_secret_change_me';
    process.env.AUTH_REFRESH_SECRET = 'a'.repeat(40);
    const { assertProductionSecretsHardened } = await import('./tokenService.js');
    expect(() => assertProductionSecretsHardened()).toThrow(/AUTH_ACCESS_SECRET/);
  });

  it('throws when refresh secret is shorter than 32 chars', async () => {
    process.env.NODE_ENV = 'production';
    process.env.AUTH_ACCESS_SECRET = 'a'.repeat(40);
    process.env.AUTH_REFRESH_SECRET = 'short';
    const { assertProductionSecretsHardened } = await import('./tokenService.js');
    expect(() => assertProductionSecretsHardened()).toThrow(/AUTH_REFRESH_SECRET/);
  });

  it('passes when both secrets are unique and long enough', async () => {
    process.env.NODE_ENV = 'production';
    process.env.AUTH_ACCESS_SECRET = 'a'.repeat(40);
    process.env.AUTH_REFRESH_SECRET = 'b'.repeat(40);
    const { assertProductionSecretsHardened } = await import('./tokenService.js');
    expect(() => assertProductionSecretsHardened()).not.toThrow();
  });
});
