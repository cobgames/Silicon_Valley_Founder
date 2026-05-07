// admin-api/modules/repository/repository.test.ts
//
// Pure function coverage for the repository config layer. The Postgres
// transaction logic (loadStateForUpdate / storeState) is exercised by the
// real `migrate-cn` workflow + the wallet/admin integration tests; here we
// pin down the env-var resolution surface so misconfigurations get caught
// before runtime.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resolvePgConfig } from './pgPool.js';
import { createRepository } from './index.js';

const ENV_KEYS_TO_SCRUB = [
  'PG_CONNECTION_STRING',
  'DATABASE_URL',
  'PGHOST',
  'PGPORT',
  'PGDATABASE',
  'PGUSER',
  'PGPASSWORD',
  'PGSSL',
  'SUPABASE_PG_CONNECTION_STRING',
  'SUPABASE_DATABASE_URL',
  'SUPABASE_PGHOST',
  'SUPABASE_PGDATABASE',
  'SUPABASE_PGUSER',
  'PG_POOL_MAX',
  'PG_IDLE_TIMEOUT_MS',
  'PG_CONN_TIMEOUT_MS',
  'RELEASE_REGION',
];

let savedEnv: Record<string, string | undefined>;

beforeEach(() => {
  savedEnv = {};
  for (const key of ENV_KEYS_TO_SCRUB) {
    savedEnv[key] = process.env[key];
    delete process.env[key];
  }
});

afterEach(() => {
  for (const key of ENV_KEYS_TO_SCRUB) {
    if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
});

describe('resolvePgConfig', () => {
  it('reports missing env when nothing is set', () => {
    const r = resolvePgConfig();
    expect(r.ready).toBe(false);
    expect(r.missing).toContain('PGHOST');
    expect(r.missing).toContain('PGDATABASE');
    expect(r.missing).toContain('PGUSER');
  });

  it('uses connection string when provided', () => {
    process.env.DATABASE_URL = 'postgres://u:p@h:5432/db';
    const r = resolvePgConfig();
    expect(r.ready).toBe(true);
    expect((r.config as any).connectionString).toBe('postgres://u:p@h:5432/db');
  });

  it('falls back to discrete env vars', () => {
    process.env.PGHOST = '127.0.0.1';
    process.env.PGDATABASE = 'sanctuary_cn';
    process.env.PGUSER = 'postgres';
    process.env.PGPASSWORD = 'postgres';
    const r = resolvePgConfig();
    expect(r.ready).toBe(true);
    expect((r.config as any).host).toBe('127.0.0.1');
    expect((r.config as any).database).toBe('sanctuary_cn');
  });

  it('honors prefix overrides for Supabase', () => {
    process.env.SUPABASE_PGHOST = 'sb-host';
    process.env.SUPABASE_PGDATABASE = 'sb-db';
    process.env.SUPABASE_PGUSER = 'sb-user';
    const r = resolvePgConfig({ prefix: 'SUPABASE_' });
    expect(r.ready).toBe(true);
    expect((r.config as any).host).toBe('sb-host');
  });
});

describe('createRepository', () => {
  it('returns the postgres backend when region=cn', () => {
    const repo = createRepository({ region: 'cn' });
    expect(repo.backend).toBe('postgres');
  });

  it('returns supabase backend by default', () => {
    const repo = createRepository();
    expect(repo.backend).toBe('supabase');
  });

  it('treats unknown region as global', () => {
    const repo = createRepository({ region: 'mars' });
    expect(repo.backend).toBe('supabase');
  });
});
