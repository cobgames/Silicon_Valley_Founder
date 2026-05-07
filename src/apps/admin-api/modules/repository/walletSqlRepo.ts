// admin-api/modules/repository/walletSqlRepo.ts — depth: src/apps/admin-api/modules/repository
//
// SQL-backed implementation of `AiProxyRepository` (ADR-0011 §D2).
//
// Replaces the dataStore JSONB bridge in server.ts with a direct, atomic
// transaction against the canonical `wallet_accounts` + `wallet_ledger`
// tables (migration 0001_init_auth_and_wallet.sql). Each call runs:
//
//   BEGIN;
//   SELECT sparks, wallet_version FROM wallet_accounts WHERE user_id = $1 FOR UPDATE;
//   -- check balance
//   UPDATE wallet_accounts SET sparks = sparks - $amount, wallet_version = wallet_version + 1, updated_at = NOW() ...;
//   INSERT INTO wallet_ledger(id, user_id, change_amount, reason, payload, created_at) VALUES (...);
//   COMMIT;
//
// `SELECT FOR UPDATE` blocks concurrent writers on the same row, so two
// admin-api processes (or two requests from the same user) cannot race past
// the balance check. The companion `refundForFailure` runs the inverse
// transaction with a positive change_amount; both rows in the ledger keep a
// permanent audit trail.

import type { Pool, PoolClient } from 'pg';
import type { AiProxyRepository, WalletLedgerEntry } from '../aiProxy.js';

interface AccountRow {
  sparks: string | number;
  wallet_version: string | number;
}

function makeLedgerId(prefix: 'aiprx' | 'aiprxr'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

async function ensureWalletAccount(client: PoolClient, userId: string): Promise<AccountRow> {
  const insert = await client.query(
    `INSERT INTO wallet_accounts(user_id, sparks, membership)
     VALUES ($1, 0, 'none')
     ON CONFLICT (user_id) DO NOTHING`,
    [userId],
  );
  // Whether or not we inserted, lock the row for the rest of the transaction.
  void insert;
  const sel = await client.query<AccountRow>(
    'SELECT sparks, wallet_version FROM wallet_accounts WHERE user_id = $1 FOR UPDATE',
    [userId],
  );
  if ((sel.rowCount ?? 0) === 0) {
    throw new Error(`wallet account not found for user ${userId}`);
  }
  return sel.rows[0];
}

export function createWalletSqlRepository(pool: Pool): AiProxyRepository {
  return {
    async debitForGeneration({ userId, amount, reason, payload }): Promise<WalletLedgerEntry> {
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('debit amount must be a positive number');
      }
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const account = await ensureWalletAccount(client, userId);
        const balance = Number(account.sparks);
        if (!Number.isFinite(balance)) {
          throw new Error('wallet balance is not a finite number');
        }
        if (balance < amount) {
          throw new Error(`insufficient sparks (have ${balance}, need ${amount})`);
        }
        await client.query(
          `UPDATE wallet_accounts
              SET sparks = sparks - $2,
                  wallet_version = wallet_version + 1,
                  updated_at = NOW()
            WHERE user_id = $1`,
          [userId, amount],
        );
        const id = makeLedgerId('aiprx');
        await client.query(
          `INSERT INTO wallet_ledger(id, user_id, change_amount, reason, payload, created_at)
           VALUES ($1, $2, $3, $4, $5::jsonb, NOW())`,
          [id, userId, -amount, reason, JSON.stringify(payload || {})],
        );
        await client.query('COMMIT');
        return {
          id,
          userId,
          changeAmount: -amount,
          reason,
          payload: { ...(payload || {}) },
          createdAt: Date.now(),
        };
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {
          /* nothing else we can do */
        });
        throw error;
      } finally {
        client.release();
      }
    },

    async refundForFailure({ userId, amount, reason, originalLedgerId }): Promise<void> {
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('refund amount must be a positive number');
      }
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await ensureWalletAccount(client, userId);
        await client.query(
          `UPDATE wallet_accounts
              SET sparks = sparks + $2,
                  wallet_version = wallet_version + 1,
                  updated_at = NOW()
            WHERE user_id = $1`,
          [userId, amount],
        );
        const id = makeLedgerId('aiprxr');
        await client.query(
          `INSERT INTO wallet_ledger(id, user_id, change_amount, reason, payload, created_at)
           VALUES ($1, $2, $3, $4, $5::jsonb, NOW())`,
          [id, userId, amount, reason, JSON.stringify({ refundOf: originalLedgerId })],
        );
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {
          /* nothing else we can do */
        });
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
