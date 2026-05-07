// admin-api/modules/aiProxy.test.ts
//
// Integration tests for the AI proxy. Wires up an in-process Express app
// with a mocked repository + mocked provider so we test the orchestration
// (validation / rate limit / debit / refund) without touching real Gemini
// or real Postgres.

import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  registerAiProxyRoutes,
  type AiProxyRepository,
  type WalletLedgerEntry,
  AI_SPARK_COST,
} from './aiProxy.js';
import { _resetForTests } from './userRateLimit.js';

function sanitizeSegment(raw: unknown): string {
  return String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');
}

interface InMemoryRepoState {
  balances: Map<string, number>;
  ledger: WalletLedgerEntry[];
  refundsAttempted: number;
  debitFailFor?: string; // userId for which debit will throw insufficient
}

function makeRepo(state: InMemoryRepoState): AiProxyRepository {
  return {
    async debitForGeneration({ userId, amount, reason, payload }) {
      if (state.debitFailFor === userId) {
        throw new Error('insufficient sparks (test)');
      }
      const cur = state.balances.get(userId) ?? 100;
      if (cur < amount) throw new Error('insufficient sparks');
      state.balances.set(userId, cur - amount);
      const entry: WalletLedgerEntry = {
        id: `lg_${state.ledger.length + 1}`,
        userId,
        changeAmount: -amount,
        reason,
        payload,
        createdAt: Date.now(),
      };
      state.ledger.push(entry);
      return entry;
    },
    async refundForFailure({ userId, amount, reason, originalLedgerId }) {
      state.refundsAttempted += 1;
      const cur = state.balances.get(userId) ?? 0;
      state.balances.set(userId, cur + amount);
      state.ledger.push({
        id: `lg_${state.ledger.length + 1}`,
        userId,
        changeAmount: amount,
        reason,
        payload: { refundOf: originalLedgerId },
        createdAt: Date.now(),
      });
    },
  };
}

interface BuildAppOptions {
  state?: InMemoryRepoState;
  textProvider?: AppParams['textProvider'];
  imageProvider?: AppParams['imageProvider'];
  authedUserId?: string;
}

interface AppParams {
  textProvider?: Parameters<typeof registerAiProxyRoutes>[1]['providers'] extends infer P
    ? P extends { text?: infer T }
      ? T
      : never
    : never;
  imageProvider?: Parameters<typeof registerAiProxyRoutes>[1]['providers'] extends infer P
    ? P extends { image?: infer T }
      ? T
      : never
    : never;
}

function buildApp(opts: BuildAppOptions = {}) {
  const state = opts.state ?? {
    balances: new Map([['user_alice', 100]]),
    ledger: [],
    refundsAttempted: 0,
  };
  const app = express();
  app.use(express.json());
  // Inject auth.userId on each request — bypasses the real auth middleware
  // for these unit-style integration tests.
  app.use((req, _res, next) => {
    (req as any).auth = { userId: opts.authedUserId ?? 'user_alice' };
    next();
  });
  registerAiProxyRoutes(app, {
    sanitizeSegment,
    repository: makeRepo(state),
    providers: {
      text:
        opts.textProvider ??
        (async (req) => ({
          text: `echo: ${req.prompt}`,
          model: 'mock-text',
          provider: 'gemini',
        })),
      image:
        opts.imageProvider ??
        (async () => ({
          images: [{ base64: 'AAAA', width: 64, height: 64, mimeType: 'image/png' }],
          model: 'mock-image',
          provider: 'gemini',
        })),
    },
  });
  return { app, state };
}

afterEach(() => {
  _resetForTests();
});

// ---------------------------------------------------------------------------

describe('POST /api/ai/text/generate', () => {
  it('returns 400 on missing prompt', async () => {
    const { app } = buildApp();
    const res = await request(app).post('/api/ai/text/generate').send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('ai/bad_request');
  });

  it('returns 401 when user is unauthenticated (guest)', async () => {
    const { app } = buildApp({ authedUserId: 'guest_user' });
    const res = await request(app).post('/api/ai/text/generate').send({ prompt: 'hi' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('ai/unauthenticated');
  });

  it('debits sparks and forwards to provider on success', async () => {
    const state = { balances: new Map([['user_alice', 50]]), ledger: [], refundsAttempted: 0 };
    const { app } = buildApp({ state });
    const res = await request(app).post('/api/ai/text/generate').send({ prompt: 'hello' });
    expect(res.status).toBe(200);
    expect(res.body.text).toBe('echo: hello');
    expect(state.balances.get('user_alice')).toBe(50 - AI_SPARK_COST.text);
    expect(state.ledger.length).toBe(1);
    expect(state.ledger[0].reason).toBe('ai.text.generate');
  });

  it('returns 402 when balance is insufficient', async () => {
    const state = {
      balances: new Map([['user_alice', 0]]),
      ledger: [],
      refundsAttempted: 0,
    };
    const { app } = buildApp({ state });
    const res = await request(app).post('/api/ai/text/generate').send({ prompt: 'hi' });
    expect(res.status).toBe(402);
    expect(res.body.error.code).toBe('ai/insufficient_sparks');
  });

  it('refunds on provider error', async () => {
    const state = { balances: new Map([['user_alice', 100]]), ledger: [], refundsAttempted: 0 };
    const failingProvider = vi.fn(async () => {
      throw new Error('gemini 503');
    });
    const { app } = buildApp({ state, textProvider: failingProvider as any });
    const res = await request(app).post('/api/ai/text/generate').send({ prompt: 'hi' });
    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe('ai/provider_error');
    // 100 → debit 2 → refund 2 → 100
    expect(state.balances.get('user_alice')).toBe(100);
    expect(state.refundsAttempted).toBe(1);
    expect(state.ledger.length).toBe(2);
  });

  it('rate-limits a single user after exhausting bucket', async () => {
    const { app, state } = buildApp({
      state: { balances: new Map([['user_alice', 1_000_000]]), ledger: [], refundsAttempted: 0 },
    });
    // 30 capacity. Fire 31 requests, expect last to 429.
    let lastStatus = 0;
    for (let i = 0; i < 31; i += 1) {
      const r = await request(app)
        .post('/api/ai/text/generate')
        .send({ prompt: `q${i}` });
      lastStatus = r.status;
      if (r.status === 429) break;
    }
    expect(lastStatus).toBe(429);
  });
});

describe('POST /api/ai/image/generate', () => {
  it('debits cost × count and returns images', async () => {
    const state = {
      balances: new Map([['user_alice', 100]]),
      ledger: [],
      refundsAttempted: 0,
    };
    const { app } = buildApp({ state });
    const res = await request(app)
      .post('/api/ai/image/generate')
      .send({ prompt: 'a cat', count: 2 });
    expect(res.status).toBe(200);
    expect(state.balances.get('user_alice')).toBe(100 - AI_SPARK_COST.image * 2);
  });

  it('rejects invalid count > 8', async () => {
    const { app } = buildApp();
    const res = await request(app)
      .post('/api/ai/image/generate')
      .send({ prompt: 'a cat', count: 9 });
    expect(res.status).toBe(400);
  });
});

// ---------------------------------------------------------------------------
// Content safety (ADR-0009 §8) — runs after rate limit, before debit.
// ---------------------------------------------------------------------------

describe('content safety gating', () => {
  it('blocks a text prompt containing a high-risk term with 422 + no debit', async () => {
    const state = { balances: new Map([['user_alice', 100]]), ledger: [], refundsAttempted: 0 };
    const provider = vi.fn(async () => ({
      text: 'should not run',
      model: 'm',
      provider: 'gemini' as const,
    }));
    const { app } = buildApp({ state, textProvider: provider as any });
    const res = await request(app)
      .post('/api/ai/text/generate')
      .send({ prompt: 'please describe 暴力 scenes' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('ai/content_blocked');
    expect(res.body.error.details.reason).toMatch(/^high_risk_term:/);
    expect(state.balances.get('user_alice')).toBe(100);
    expect(state.ledger.length).toBe(0);
    expect(provider).not.toHaveBeenCalled();
  });

  it('blocks an image prompt containing a high-risk term with 422', async () => {
    const state = { balances: new Map([['user_alice', 100]]), ledger: [], refundsAttempted: 0 };
    const provider = vi.fn(async () => ({
      images: [],
      model: 'm',
      provider: 'gemini' as const,
    }));
    const { app } = buildApp({ state, imageProvider: provider as any });
    const res = await request(app).post('/api/ai/image/generate').send({ prompt: 'NSFW gore' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('ai/content_blocked');
    expect(state.balances.get('user_alice')).toBe(100);
    expect(provider).not.toHaveBeenCalled();
  });

  it('lets a benign prompt through to the provider', async () => {
    const state = { balances: new Map([['user_alice', 100]]), ledger: [], refundsAttempted: 0 };
    const { app } = buildApp({ state });
    const res = await request(app)
      .post('/api/ai/text/generate')
      .send({ prompt: 'a calm sunny morning' });
    expect(res.status).toBe(200);
    expect(state.ledger.length).toBe(1);
  });
});
