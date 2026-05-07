// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPgPool, resolvePgConfig } from './pgPool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_MIGRATIONS_DIR = path.resolve(__dirname, '..', '..', 'migrations');

function normalizeSqlFileList(files) {
  return files.filter((name) => name.endsWith('.sql')).sort((a, b) => a.localeCompare(b, 'en'));
}

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      checksum TEXT,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

async function listAppliedVersions(client) {
  const result = await client.query('SELECT version FROM schema_migrations');
  return new Set(result.rows.map((row) => String(row.version)));
}

function calculateChecksum(sql) {
  let hash = 0;
  const input = String(sql || '');
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) - hash + input.charCodeAt(i)) | 0;
  }
  return `ck_${Math.abs(hash)}`;
}

export async function runSqlMigrations({
  migrationsDir = DEFAULT_MIGRATIONS_DIR,
  logger = console,
  pgPrefix = '',
  fallbackPrefix = '',
} = {}) {
  const resolved = resolvePgConfig({ prefix: pgPrefix, fallbackPrefix });
  if (!resolved.ready) {
    throw new Error(`PostgreSQL config missing: ${resolved.missing.join(', ')}`);
  }

  const pool = createPgPool(resolved.config);
  const client = await pool.connect();
  try {
    await ensureMigrationsTable(client);

    const files = normalizeSqlFileList(await fs.readdir(migrationsDir));
    const applied = await listAppliedVersions(client);

    for (const fileName of files) {
      if (applied.has(fileName)) continue;
      const filePath = path.join(migrationsDir, fileName);
      const sql = await fs.readFile(filePath, 'utf8');
      const checksum = calculateChecksum(sql);

      logger.info(`[migrate] applying ${fileName}`);
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query(
          'INSERT INTO schema_migrations(version, checksum, applied_at) VALUES($1, $2, NOW())',
          [fileName, checksum],
        );
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }

    logger.info('[migrate] completed');
    return { ok: true };
  } finally {
    client.release();
    await pool.end();
  }
}

export async function runCnMigrations(options = {}) {
  return runSqlMigrations({ ...options, pgPrefix: '', fallbackPrefix: '' });
}

if (process.argv[1] && process.argv[1].endsWith('sqlMigrator.js')) {
  runCnMigrations()
    .then(() => {
      process.exitCode = 0;
    })
    .catch((error) => {
      console.error('[migrate] failed:', error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    });
}
