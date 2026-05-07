// admin-api/modules/repository/walletSqlRepo.test.ts
//
// Verifies the SQL transaction sequence for the AI proxy wallet repo
// (ADR-0011 §D2). Uses a fake pg.Pool that records every query and lets
// each test pin down the exact statements + parameters issued.

import { describe, expect, it } from 'vitest';
import { createWalletSqlRepository } from './walletSqlRepo.js';

interface QueryCall {
  text: string;
  params: unknown[];
}

function normalize(sql: string): string {
  return sql.replace(/\s+/g, ' ').trim();
}

interface FakePoolOptions {
  selectAccount?: { sparks: number; wallet_version: number } | null | (() => any);
  failOn?: string; // substring of SQL to throw on
}

function makeFakePool(opts: FakePoolOptions = {}) {
  const calls: QueryCall[] = [];
  let released = 0;
  const client = {
    async query(text: string, params: unknown[] = []) {
      calls.push({ text: normalize(text), params });
      if (opts.failOn && normalize(text).includes(opts.failOn)) {
        throw new Error(`fake pg failure on: ${opts.failOn}`);
      }
      const t = normalize(text);
      if (t.startsWith('SELECT sparks, wallet_version FROM wallet_accounts')) {
        const v =
          typeof opts.selectAccount === 'function' ? opts.selectAccount() : opts.selectAccount;
        if (v == null) return { rowCount: 0, rows: [] };
        return { rowCount: 1, rows: [v] };
      }
      return { rowCount: 0, rows: [] };
    },
    release() {
      released += 1;
    },
  };
  const pool = {
    async connect() {
      return client;
    },
  };
  return {
    pool: pool as any,
    calls,
    get released() {
      return released;
    },
  };
}

describe('createWalletSqlRepository.debitForGeneration', () => {
  it('rejects non-positive amount before opening a transaction', async () => {
    const fake = makeFakePool();
    const repo = createWalletSqlRepository(fake.pool);
    await expect(
      repo.debitForGeneration({ userId: 'u1', amount: 0, reason: 'r', payload: {} }),
    ).rejects.toThrow(/positive/);
    expect(fake.calls.length).toBe(0);
  });

  it('runs BEGIN → INSERT-IF-MISSING → SELECT FOR UPDATE → UPDATE → INSERT ledger → COMMIT', async () => {
    const fake = makeFakePool({ selectAccount: { sparks: 100, wallet_version: 3 } });
    const repo = createWalletSqlRepository(fake.pool);
    const entry = await repo.debitForGeneration({
      userId: 'u_alice',
      amount: 6,
      reason: 'ai.text.generate',
      payload: { provider: 'gemini' },
    });

    expect(entry.userId).toBe('u_alice');
    expect(entry.changeAmount).toBe(-6);
    expect(entry.reason).toBe('ai.text.generate');
    expect(entry.id).toMatch(/^aiprx_/);
    expect(entry.payload).toEqual({ provider: 'gemini' });

    const seq = fake.calls.map((c) => c.text);
    expect(seq[0]).toBe('BEGIN');
    expect(seq[1]).toMatch(/INSERT INTO wallet_accounts.*ON CONFLICT \(user_id\) DO NOTHING/);
    expect(seq[2]).toMatch(/SELECT sparks, wallet_version FROM wallet_accounts.*FOR UPDATE/);
    expect(seq[3]).toMatch(/UPDATE wallet_accounts SET sparks = sparks - \$2/);
    expect(seq[4]).toMatch(/INSERT INTO wallet_ledger/);
    expect(seq[5]).toBe('COMMIT');

    expect(fake.calls[3].params).toEqual(['u_alice', 6]);
    expect(fake.calls[4].params[1]).toBe('u_alice');
    expect(fake.calls[4].params[2]).toBe(-6);
    expect(fake.calls[4].params[3]).toBe('ai.text.generate');
    expect(fake.calls[4].params[4]).toBe(JSON.stringify({ provider: 'gemini' }));
    expect(fake.released).toBe(1);
  });

  it('throws and ROLLBACKs when balance < amount, no UPDATE/INSERT runs', async () => {
    const fake = makeFakePool({ selectAccount: { sparks: 2, wallet_version: 1 } });
    const repo = createWalletSqlRepository(fake.pool);
    await expect(
      repo.debitForGeneration({ userId: 'u1', amount: 6, reason: 'r', payload: {} }),
    ).rejects.toThrow(/insufficient sparks/);

    const seq = fake.calls.map((c) => c.text);
    expect(seq).toContain('BEGIN');
    expect(seq).toContain('ROLLBACK');
    expect(seq.some((t) => t.startsWith('UPDATE wallet_accounts'))).toBe(false);
    expect(seq.some((t) => t.startsWith('INSERT INTO wallet_ledger'))).toBe(false);
    expect(fake.released).toBe(1);
  });

  it('rolls back if the ledger insert fails', async () => {
    const fake = makeFakePool({
      selectAccount: { sparks: 100, wallet_version: 1 },
      failOn: 'INSERT INTO wallet_ledger',
    });
    const repo = createWalletSqlRepository(fake.pool);
    await expect(
      repo.debitForGeneration({ userId: 'u1', amount: 6, reason: 'r', payload: {} }),
    ).rejects.toThrow(/fake pg failure/);
    expect(fake.calls.map((c) => c.text)).toContain('ROLLBACK');
    expect(fake.released).toBe(1);
  });

  it('rejects when wallet_accounts lookup unexpectedly returns 0 rows', async () => {
    // Simulate a race where INSERT-ON-CONFLICT succeeded but SELECT FOR UPDATE
    // somehow finds nothing — defensive branch.
    const fake = makeFakePool({ selectAccount: null });
    const repo = createWalletSqlRepository(fake.pool);
    await expect(
      repo.debitForGeneration({ userId: 'ghost', amount: 1, reason: 'r', payload: {} }),
    ).rejects.toThrow(/wallet account not found/);
    expect(fake.calls.map((c) => c.text)).toContain('ROLLBACK');
    expect(fake.released).toBe(1);
  });
});

describe('createWalletSqlRepository.refundForFailure', () => {
  it('credits sparks and writes a refund ledger entry', async () => {
    const fake = makeFakePool({ selectAccount: { sparks: 0, wallet_version: 5 } });
    const repo = createWalletSqlRepository(fake.pool);
    await repo.refundForFailure({
      userId: 'u_bob',
      amount: 6,
      reason: 'ai.text.refund',
      originalLedgerId: 'aiprx_orig_1',
    });

    const seq = fake.calls.map((c) => c.text);
    expect(seq[0]).toBe('BEGIN');
    expect(seq).toContain('COMMIT');
    expect(seq.some((t) => t.startsWith('UPDATE wallet_accounts SET sparks = sparks + $2'))).toBe(
      true,
    );
    const ledgerInsert = fake.calls.find((c) => c.text.startsWith('INSERT INTO wallet_ledger'));
    expect(ledgerInsert).toBeDefined();
    expect(ledgerInsert!.params[2]).toBe(6);
    expect(ledgerInsert!.params[3]).toBe('ai.text.refund');
    expect(ledgerInsert!.params[4]).toBe(JSON.stringify({ refundOf: 'aiprx_orig_1' }));
    expect(fake.released).toBe(1);
  });

  it('rejects non-positive refund amount', async () => {
    const fake = makeFakePool();
    const repo = createWalletSqlRepository(fake.pool);
    await expect(
      repo.refundForFailure({
        userId: 'u',
        amount: -1,
        reason: 'r',
        originalLedgerId: 'x',
      }),
    ).rejects.toThrow(/positive/);
    expect(fake.calls.length).toBe(0);
  });
});
