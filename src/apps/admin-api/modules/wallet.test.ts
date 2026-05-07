// admin-api/modules/wallet.test.ts
//
// Integration coverage for the /api/mobile/wallet/* routes via supertest +
// in-memory repository. Pins down GET /wallet, IAP verification (idempotent
// + spark crediting + membership extension), and the inventory grant.

import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { registerWalletRoutes } from './wallet.js';
import type { Repository } from './repository/index.js';

function sanitizeSegment(raw: unknown): string {
  return String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');
}

function makeInMemoryRepo(): Repository {
  const db: any = {
    users: {},
    iap: { orders: {} },
    idempotency: {},
  };
  return {
    backend: 'supabase',
    ready: true,
    missing: [],
    async init() {},
    async read<T = unknown>(mutator?: any): Promise<T | any> {
      if (typeof mutator === 'function') {
        return mutator(db);
      }
      return db;
    },
    async write<T>(mutator: (db: any) => T | Promise<T>): Promise<T> {
      return mutator(db);
    },
    async health() {
      return { ok: true, backend: 'supabase' };
    },
    async close() {},
  };
}

function buildApp(repo: Repository, userId = 'user_alice') {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    (req as any).auth = { userId };
    next();
  });
  registerWalletRoutes(app, { sanitizeSegment, repository: repo });
  return app;
}

describe('GET /api/mobile/wallet', () => {
  it('returns initialized wallet for new user', async () => {
    const app = buildApp(makeInMemoryRepo());
    const res = await request(app).get('/api/mobile/wallet');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.userId).toBe('user_alice');
    expect(typeof res.body.wallet.sparks).toBe('number');
  });
});

describe('POST /api/mobile/wallet/iap/verify', () => {
  it('rejects request without transactionId', async () => {
    const app = buildApp(makeInMemoryRepo());
    const res = await request(app).post('/api/mobile/wallet/iap/verify').send({});
    expect(res.status).toBe(400);
  });

  it('credits sparks for a known pack', async () => {
    const repo = makeInMemoryRepo();
    const app = buildApp(repo);
    const before = await request(app).get('/api/mobile/wallet');
    const res = await request(app)
      .post('/api/mobile/wallet/iap/verify')
      .send({ transactionId: 'tx-1', productId: 'pack_30_330', productType: 'sparks' });
    expect(res.status).toBe(200);
    expect(res.body.order.creditedSparks).toBe(330);
    expect(res.body.wallet.sparks).toBe(before.body.wallet.sparks + 330);
  });

  it('is idempotent on retry — same transactionId does not double-credit', async () => {
    const repo = makeInMemoryRepo();
    const app = buildApp(repo);
    const first = await request(app)
      .post('/api/mobile/wallet/iap/verify')
      .send({ transactionId: 'tx-2', productId: 'pack_30_330', productType: 'sparks' });
    const second = await request(app)
      .post('/api/mobile/wallet/iap/verify')
      .send({ transactionId: 'tx-2', productId: 'pack_30_330', productType: 'sparks' });
    // The defining idempotency property: replay must not double-credit.
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(first.body.wallet.sparks).toBe(second.body.wallet.sparks);
    expect(second.body.order.id).toBe('tx-2');
  });

  it('marks idempotent=true when retried with a different idempotencyKey', async () => {
    // First call uses default idemKey (= transactionId). Second call passes a
    // different key, so the request is "new" but the order has been verified —
    // hits the secondary idempotency branch.
    const repo = makeInMemoryRepo();
    const app = buildApp(repo);
    await request(app)
      .post('/api/mobile/wallet/iap/verify')
      .send({ transactionId: 'tx-3', productId: 'pack_30_330', productType: 'sparks' });
    const second = await request(app)
      .post('/api/mobile/wallet/iap/verify')
      .set('idempotency-key', 'fresh-key')
      .send({ transactionId: 'tx-3', productId: 'pack_30_330', productType: 'sparks' });
    expect(second.body.idempotent).toBe(true);
  });

  it('extends membership for membership product', async () => {
    const repo = makeInMemoryRepo();
    const app = buildApp(repo);
    const res = await request(app).post('/api/mobile/wallet/iap/verify').send({
      transactionId: 'mem-1',
      productId: 'membership_resident_monthly',
      productType: 'membership',
      days: 30,
    });
    expect(res.status).toBe(200);
    expect(res.body.order.membershipTier).toBe('resident');
    expect(res.body.wallet.membership).toBe('resident');
    expect(res.body.wallet.membershipExpiresAt).toBeGreaterThan(Date.now());
  });
});

describe('POST /api/mobile/wallet/inventory/grant', () => {
  it('rejects missing stickerId', async () => {
    const app = buildApp(makeInMemoryRepo());
    const res = await request(app).post('/api/mobile/wallet/inventory/grant').send({ amount: 1 });
    expect(res.status).toBe(400);
  });

  it('grants stickers and bumps inventory version', async () => {
    const repo = makeInMemoryRepo();
    const app = buildApp(repo);
    const before = await request(app).get('/api/mobile/wallet');
    const res = await request(app)
      .post('/api/mobile/wallet/inventory/grant')
      .send({ stickerId: 's-tea', amount: 3 });
    expect(res.status).toBe(200);
    expect(res.body.wallet.inventory['s-tea']).toBe(3);
    expect(res.body.wallet.inventoryVersion).toBeGreaterThan(before.body.wallet.inventoryVersion);
  });
});
