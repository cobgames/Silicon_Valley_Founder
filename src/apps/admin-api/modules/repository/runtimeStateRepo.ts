// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
import { createDefaultDb, ensureRuntimeDbShape } from '../dataStore.js';

const RUNTIME_STATE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS runtime_state (
  state_key TEXT PRIMARY KEY,
  state_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function toJson(value) {
  return JSON.stringify(value);
}

function normalizeState(raw) {
  if (!raw || typeof raw !== 'object') return ensureRuntimeDbShape(createDefaultDb());
  return ensureRuntimeDbShape({
    ...createDefaultDb(),
    ...raw,
  });
}

async function ensureRuntimeStateTable(pool) {
  await pool.query(RUNTIME_STATE_TABLE_SQL);
}

async function loadStateForUpdate(client, stateKey) {
  const selected = await client.query(
    'SELECT state_json FROM runtime_state WHERE state_key = $1 FOR UPDATE',
    [stateKey],
  );
  if (selected.rowCount > 0) {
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
  if (reloaded.rowCount > 0) {
    return normalizeState(reloaded.rows[0].state_json);
  }
  return normalizeState(base);
}

async function loadState(pool, stateKey) {
  const selected = await pool.query('SELECT state_json FROM runtime_state WHERE state_key = $1', [
    stateKey,
  ]);
  if (selected.rowCount === 0) {
    const base = normalizeState(createDefaultDb());
    await pool.query(
      'INSERT INTO runtime_state(state_key, state_json, updated_at) VALUES($1, $2::jsonb, NOW()) ON CONFLICT (state_key) DO NOTHING',
      [stateKey, toJson(base)],
    );
    return normalizeState(base);
  }
  return normalizeState(selected.rows[0].state_json);
}

async function storeState(client, stateKey, state) {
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

export function createRuntimeStateRepository({
  backend,
  pool,
  ready,
  missing,
  stateKey = 'default',
}) {
  return {
    backend,
    ready,
    missing,
    async init() {
      if (!ready) return;
      await ensureRuntimeStateTable(pool);
    },
    async read(mutator) {
      if (!ready) {
        throw new Error(`${backend} repository is not ready: missing ${missing.join(', ')}`);
      }
      await ensureRuntimeStateTable(pool);
      if (typeof mutator === 'function') {
        return this.write(mutator);
      }
      const state = await loadState(pool, stateKey);
      return deepClone(state);
    },
    async write(mutator) {
      if (!ready) {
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
    async health() {
      if (!ready) {
        return {
          ok: false,
          backend,
          missing,
          detail: 'repository_not_ready',
        };
      }
      try {
        await pool.query('SELECT 1');
        return {
          ok: true,
          backend,
        };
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
