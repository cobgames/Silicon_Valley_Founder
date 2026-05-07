// admin-api/modules/repository/runtimeStateRepo.ts — depth: src/apps/admin-api/modules/repository

import type { Pool, PoolClient } from 'pg';
import { createDefaultDb, ensureRuntimeDbShape } from '../dataStore.js';
import type {
  Repository,
  RepositoryBackend,
  RepositoryHealth,
  RepositoryMutator,
} from './types.js';

const RUNTIME_STATE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS runtime_state (
  state_key TEXT PRIMARY KEY,
  state_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

function toJson(value: unknown): string {
  return JSON.stringify(value);
}

function normalizeState(raw: unknown): any {
  if (!raw || typeof raw !== 'object') return ensureRuntimeDbShape(createDefaultDb());
  return ensureRuntimeDbShape({
    ...createDefaultDb(),
    ...(raw as Record<string, unknown>),
  });
}

async function ensureRuntimeStateTable(pool: Pool): Promise<void> {
  await pool.query(RUNTIME_STATE_TABLE_SQL);
}

async function loadStateForUpdate(client: PoolClient, stateKey: string): Promise<any> {
  const selected = await client.query(
    'SELECT state_json FROM runtime_state WHERE state_key = $1 FOR UPDATE',
    [stateKey],
  );
  if ((selected.rowCount ?? 0) > 0) {
    return normalizeState(selected.rows[0].state_json);
  }

  const base = normalizeState(createDefaultDb());
  await client.query(
    'INSERT INTO runtime_state(state_key, state_json, updated_at) VALUES($1, $2::jsonb, NOW()) ON CONFLICT (state_key) DO NOTHING',
    [stateKey, toJson(base)],
  );

  const reloaded = await client.query(
    'SELECT state_json FROM runtime_state WHERE state_key = $1 FOR UPDATE',
    [stateKey],
  );
  if ((reloaded.rowCount ?? 0) > 0) {
    return normalizeState(reloaded.rows[0].state_json);
  }
  return normalizeState(base);
}

async function loadState(pool: Pool, stateKey: string): Promise<any> {
  const selected = await pool.query('SELECT state_json FROM runtime_state WHERE state_key = $1', [
    stateKey,
  ]);
  if ((selected.rowCount ?? 0) === 0) {
    const base = normalizeState(createDefaultDb());
    await pool.query(
      'INSERT INTO runtime_state(state_key, state_json, updated_at) VALUES($1, $2::jsonb, NOW()) ON CONFLICT (state_key) DO NOTHING',
      [stateKey, toJson(base)],
    );
    return normalizeState(base);
  }
  return normalizeState(selected.rows[0].state_json);
}

async function storeState(client: PoolClient, stateKey: string, state: unknown): Promise<void> {
  await client.query(
    `
      INSERT INTO runtime_state(state_key, state_json, updated_at)
      VALUES($1, $2::jsonb, NOW())
      ON CONFLICT (state_key)
      DO UPDATE SET state_json = EXCLUDED.state_json, updated_at = NOW()
    `,
    [stateKey, toJson(state)],
  );
}

interface CreateRuntimeStateRepositoryArgs {
  backend: RepositoryBackend;
  pool: Pool | null;
  ready: boolean;
  missing: string[];
  stateKey?: string;
}

export function createRuntimeStateRepository(args: CreateRuntimeStateRepositoryArgs): Repository {
  const { backend, pool, ready, missing } = args;
  const stateKey = args.stateKey ?? 'default';

  return {
    backend,
    ready,
    missing,
    async init() {
      if (!ready || !pool) return;
      await ensureRuntimeStateTable(pool);
    },
    async read<T = unknown>(mutator?: RepositoryMutator<T>): Promise<T | any> {
      if (!ready || !pool) {
        throw new Error(`${backend} repository is not ready: missing ${missing.join(', ')}`);
      }
      await ensureRuntimeStateTable(pool);
      if (typeof mutator === 'function') {
        return this.write(mutator);
      }
      const state = await loadState(pool, stateKey);
      return deepClone(state);
    },
    async write<T>(mutator: RepositoryMutator<T>): Promise<T> {
      if (!ready || !pool) {
        throw new Error(`${backend} repository is not ready: missing ${missing.join(', ')}`);
      }
      if (typeof mutator !== 'function') {
        throw new Error('write mutator is required');
      }

      await ensureRuntimeStateTable(pool);
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const state = await loadStateForUpdate(client, stateKey);
        const result = await mutator(state);
        await storeState(client, stateKey, state);
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },
    async health(): Promise<RepositoryHealth> {
      if (!ready || !pool) {
        return {
          ok: false,
          backend,
          missing,
          detail: 'repository_not_ready',
        };
      }
      try {
        await pool.query('SELECT 1');
        return { ok: true, backend };
      } catch (error) {
        return {
          ok: false,
          backend,
          detail: error instanceof Error ? error.message : String(error),
        };
      }
    },
    async close() {
      if (pool && typeof pool.end === 'function') {
        await pool.end();
      }
    },
  };
}
