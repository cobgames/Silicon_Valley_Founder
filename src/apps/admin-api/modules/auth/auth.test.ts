// admin-api/modules/auth/auth.test.ts
//
// Integration coverage for the auth router (C2 batch 4 migration). Pins down
// /auth/config region branching, region-gated provider routes, the SMS mock
// happy path, and refresh/logout error cases via supertest + in-memory repo
// + memory cache.

import express from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAuthMiddleware, registerAuthRoutes } from './index.js';
import type { CacheClient } from '../cache/redisClient.js';
import type { Repository } from '../repository/index.js';

function sanitizeSegment(raw: unknown): string {
  return String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');
}

function makeMemoryCache(): CacheClient {
  const store = new Map<string, { value: unknown; expiresAt: number }>();
  return {
    enabled: true,
    mode: 'memory',
    async get(key: string) {
      const hit = store.get(key);
      if (!hit) return null;
      if (hit.expiresAt && hit.expiresAt <= Date.now()) {
        store.delete(key);
        return null;
      }
      return hit.value;
    },
    async set(key: string, value: unknown, ttlSeconds = 0) {
      store.set(key, {
        value,
        expiresAt: ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : 0,
      });
      return true;
    },
    async del(key: string) {
      store.delete(key);
      return true;
    },
    async health() {
      return { ok: true, mode: 'memory' };
    },
    async close() {
      return true;
    },
  };
}

function makeInMemoryRepo(): Repository {
  const db: any = {
    users: {},
    auth: { identities: {}, phoneIndex: {}, auditLogs: {}, wechatStates: {}, emailAccounts: {} },
  };
  return {
    backend: 'supabase',
    ready: true,
    missing: [],
    async init() {},
    async read<T = unknown>(mutator?: any): Promise<T | any> {
      if (typeof mutator === 'function') return mutator(db);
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

function buildApp() {
  const app = express();
  app.use(express.json());
  const repository = makeInMemoryRepo();
  const cache = makeMemoryCache();
  const ctx = { repository, cache, sanitizeSegment };
  app.use('/api/mobile', createAuthMiddleware(ctx));
  app.use('/api/web', createAuthMiddleware(ctx));
  registerAuthRoutes(app, ctx);
  return { app, repository, cache };
}

describe('auth middleware + routes', () => {
  const originalEnv = { ...process.env };
  beforeEach(() => {
    process.env.RELEASE_REGION = 'cn';
  });
  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('returns auth config gated by region', async () => {
    const { app } = buildApp();
    const res = await request(app).get('/api/mobile/auth/config');
    expect(res.status).toBe(200);
    expect(res.body.config.region).toBe('cn');
    expect(res.body.config.methods.sms).toBe(true);
  });

  it('rejects email signin in cn region when email-test login disabled', async () => {
    const { app } = buildApp();
    delete process.env.AUTH_CN_EMAIL_TEST_LOGIN;
    const res = await request(app)
      .post('/api/mobile/auth/email/signin')
      .send({ email: 'a@b.com', password: 'password123' });
    expect(res.status).toBe(400);
  });

  it('rejects supabase exchange in cn region', async () => {
    const { app } = buildApp();
    const res = await request(app)
      .post('/api/mobile/auth/supabase/exchange')
      .send({ accessToken: 'fake.jwt.token' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/global region/);
  });

  it('rejects sms verify with bad code', async () => {
    const { app } = buildApp();
    const res = await request(app)
      .post('/api/mobile/auth/sms/verify')
      .send({ phone: '+8613900000000', code: 'abc' });
    expect(res.status).toBe(400);
  });

  it('completes the sms send → verify happy path', async () => {
    const { app } = buildApp();
    const send = await request(app)
      .post('/api/mobile/auth/sms/send')
      .send({ phone: '+8613900000000' });
    expect(send.status).toBe(200);
    expect(send.body.data.sent).toBe(true);
    expect(typeof send.body.data.devCode).toBe('string');

    const code = send.body.data.devCode;
    const verify = await request(app)
      .post('/api/mobile/auth/sms/verify')
      .send({ phone: '+8613900000000', code });
    expect(verify.status).toBe(200);
    expect(verify.body.session.access_token).toBeTruthy();
    expect(verify.body.session.refresh_token).toBeTruthy();
  });

  it('rejects /auth/refresh without refreshToken', async () => {
    const { app } = buildApp();
    const res = await request(app).post('/api/mobile/auth/refresh').send({});
    expect(res.status).toBe(401);
  });

  it('rejects oneclick when disabled', async () => {
    const { app } = buildApp();
    const res = await request(app)
      .post('/api/mobile/auth/oneclick/preauth')
      .send({ channel: 'h5' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/disabled/);
  });

  it('returns null user from /auth/me when guest', async () => {
    const { app } = buildApp();
    const res = await request(app).get('/api/mobile/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.user).toBeNull();
  });
});
