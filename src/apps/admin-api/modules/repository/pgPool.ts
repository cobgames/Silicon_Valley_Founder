// admin-api/modules/repository/pgPool.ts — depth: src/apps/admin-api/modules/repository

import { Pool, type PoolConfig } from 'pg';

export interface ResolvedPgConfig {
  ready: boolean;
  missing: string[];
  config: PoolConfig;
}

interface ResolveOptions {
  prefix?: string;
  fallbackPrefix?: string;
}

function toBool(value: unknown): boolean {
  const raw = String(value || '')
    .trim()
    .toLowerCase();
  return raw === '1' || raw === 'true' || raw === 'yes' || raw === 'on' || raw === 'require';
}

function resolveSslConfig(prefix = ''): PoolConfig['ssl'] {
  const sslValue =
    process.env[`${prefix}PGSSL`] || process.env[`${prefix}PG_SSL`] || process.env.PGSSL;
  if (!toBool(sslValue)) return undefined;
  const rejectUnauthorized = !toBool(
    process.env[`${prefix}PGSSL_NO_VERIFY`] || process.env.PGSSL_NO_VERIFY,
  );
  return { rejectUnauthorized };
}

function sanitizePort(value: unknown): number {
  const parsed = Number(value || 5432);
  return Number.isFinite(parsed) ? Math.max(1, Math.floor(parsed)) : 5432;
}

export function resolvePgConfig({
  prefix = '',
  fallbackPrefix = '',
}: ResolveOptions = {}): ResolvedPgConfig {
  const connectionString = String(
    process.env[`${prefix}PG_CONNECTION_STRING`] ||
      process.env[`${prefix}DATABASE_URL`] ||
      (fallbackPrefix
        ? process.env[`${fallbackPrefix}PG_CONNECTION_STRING`] ||
          process.env[`${fallbackPrefix}DATABASE_URL`]
        : '') ||
      process.env.PG_CONNECTION_STRING ||
      process.env.DATABASE_URL ||
      '',
  ).trim();

  if (connectionString) {
    return {
      ready: true,
      missing: [],
      config: {
        connectionString,
        max: Number(process.env.PG_POOL_MAX || 12),
        idleTimeoutMillis: Number(process.env.PG_IDLE_TIMEOUT_MS || 10_000),
        connectionTimeoutMillis: Number(process.env.PG_CONN_TIMEOUT_MS || 5_000),
        ssl: resolveSslConfig(prefix),
      },
    };
  }

  const host = String(
    process.env[`${prefix}PGHOST`] ||
      process.env[`${fallbackPrefix}PGHOST`] ||
      process.env.PGHOST ||
      '',
  ).trim();
  const port = sanitizePort(
    process.env[`${prefix}PGPORT`] ||
      process.env[`${fallbackPrefix}PGPORT`] ||
      process.env.PGPORT ||
      5432,
  );
  const database = String(
    process.env[`${prefix}PGDATABASE`] ||
      process.env[`${fallbackPrefix}PGDATABASE`] ||
      process.env.PGDATABASE ||
      '',
  ).trim();
  const user = String(
    process.env[`${prefix}PGUSER`] ||
      process.env[`${fallbackPrefix}PGUSER`] ||
      process.env.PGUSER ||
      '',
  ).trim();
  const password = String(
    process.env[`${prefix}PGPASSWORD`] ||
      process.env[`${fallbackPrefix}PGPASSWORD`] ||
      process.env.PGPASSWORD ||
      '',
  ).trim();

  const missing: string[] = [];
  if (!host) missing.push(`${prefix || ''}PGHOST`);
  if (!database) missing.push(`${prefix || ''}PGDATABASE`);
  if (!user) missing.push(`${prefix || ''}PGUSER`);

  return {
    ready: missing.length === 0,
    missing,
    config: {
      host,
      port,
      database,
      user,
      password,
      max: Number(process.env.PG_POOL_MAX || 12),
      idleTimeoutMillis: Number(process.env.PG_IDLE_TIMEOUT_MS || 10_000),
      connectionTimeoutMillis: Number(process.env.PG_CONN_TIMEOUT_MS || 5_000),
      ssl: resolveSslConfig(prefix),
    },
  };
}

export function createPgPool(config: PoolConfig): Pool {
  return new Pool(config);
}

export async function checkPgHealth(pool: Pool): Promise<{ ok: boolean }> {
  const client = await pool.connect();
  try {
    await client.query('SELECT 1');
    return { ok: true };
  } finally {
    client.release();
  }
}
