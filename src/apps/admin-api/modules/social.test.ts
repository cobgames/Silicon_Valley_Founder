// admin-api/modules/social.test.ts
//
// Coverage for the social router migrated in C2 batch 5:
// /feed, /stories, follow/unfollow, block/unblock, /social/echo, /social/report,
// /lounge/profile/:userId. Uses supertest + an in-memory repository.

import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { registerSocialRoutes } from './social.js';
import type { Repository } from './repository/index.js';

function sanitizeSegment(raw: unknown): string {
  return String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');
}

function makeInMemoryRepo(): { repo: Repository; db: any } {
  const db: any = {
    users: {},
    posts: {},
    drafts: {},
    moderation: { queue: {}, recoConfig: {} },
    relations: { follows: {}, blocks: {}, counters: {}, followRate: {} },
    interactions: { rate: {}, echoes: {}, gifts: {} },
    notifications: { items: {}, readState: {} },
    reports: { items: {} },
    growth: { userXp: {}, badges: {}, logs: {} },
  };
  const repo: Repository = {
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
  return { repo, db };
}

function buildApp(userId = 'user_alice') {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    (req as any).auth = { userId };
    next();
  });
  const { repo, db } = makeInMemoryRepo();
  registerSocialRoutes(app, { sanitizeSegment, repository: repo });
  return { app, db };
}

describe('social: /feed and /stories', () => {
  it('returns the official PGC stories list', async () => {
    const { app } = buildApp();
    const res = await request(app).get('/api/mobile/stories');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.stories)).toBe(true);
    expect(res.body.stories.length).toBeGreaterThan(0);
  });

  it('seeds official posts on first /feed call', async () => {
    const { app, db } = buildApp();
    const res = await request(app).get('/api/mobile/feed?tab=latest&limit=20');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(Array.isArray(res.body.posts)).toBe(true);
    expect(Object.keys(db.posts).length).toBeGreaterThan(0);
  });
});

describe('social: artifact publish', () => {
  it('rejects publish when artifactId missing', async () => {
    const { app } = buildApp();
    const res = await request(app).post('/api/mobile/artifact/publish').send({});
    expect(res.status).toBe(400);
  });

  it('rejects guest publish', async () => {
    const { app } = buildApp('guest_user');
    const res = await request(app).post('/api/mobile/artifact/publish').send({ artifactId: 'a_1' });
    expect(res.status).toBe(400);
  });
});

describe('social: follow / unfollow / block', () => {
  it('cannot follow yourself', async () => {
    const { app } = buildApp('user_alice');
    const res = await request(app)
      .post('/api/mobile/social/follow')
      .send({ targetUserId: 'user_alice' });
    expect(res.status).toBe(400);
  });

  it('follows then unfollows another user', async () => {
    const { app } = buildApp('user_alice');
    const f = await request(app)
      .post('/api/mobile/social/follow')
      .send({ targetUserId: 'user_bob' });
    expect(f.status).toBe(200);
    expect(f.body.isFollowing).toBe(true);
    expect(f.body.counters.target.followers).toBe(1);

    const u = await request(app)
      .post('/api/mobile/social/unfollow')
      .send({ targetUserId: 'user_bob' });
    expect(u.status).toBe(200);
    expect(u.body.isFollowing).toBe(false);
    expect(u.body.counters.target.followers).toBe(0);
  });

  it('block removes follow relation in both directions', async () => {
    const { app, db } = buildApp('user_alice');
    db.relations.follows['user_alice:user_bob'] = {
      followerId: 'user_alice',
      targetUserId: 'user_bob',
    };
    db.relations.follows['user_bob:user_alice'] = {
      followerId: 'user_bob',
      targetUserId: 'user_alice',
    };

    const res = await request(app)
      .post('/api/mobile/social/block')
      .send({ targetUserId: 'user_bob' });
    expect(res.status).toBe(200);
    expect(res.body.isBlocked).toBe(true);
    expect(db.relations.follows['user_alice:user_bob']).toBeUndefined();
    expect(db.relations.follows['user_bob:user_alice']).toBeUndefined();
  });
});

describe('social: echo + report', () => {
  it('rejects echo without postId', async () => {
    const { app } = buildApp();
    const res = await request(app).post('/api/mobile/social/echo').send({ echoType: 'peaceful' });
    expect(res.status).toBe(400);
  });

  it('rejects report without reason', async () => {
    const { app } = buildApp();
    const res = await request(app).post('/api/mobile/social/report').send({ postId: 'post_1' });
    expect(res.status).toBe(400);
  });

  it('files a report and returns reportId', async () => {
    const { app, db } = buildApp();
    const res = await request(app)
      .post('/api/mobile/social/report')
      .send({ postId: 'post_1', reason: 'spam' });
    expect(res.status).toBe(200);
    expect(res.body.report.reason).toBe('spam');
    expect(Object.keys(db.reports.items).length).toBe(1);
  });
});

describe('social: profile', () => {
  it('returns a default profile shape for any userId', async () => {
    const { app } = buildApp();
    const res = await request(app).get('/api/mobile/lounge/profile/user_bob');
    expect(res.status).toBe(200);
    expect(res.body.profile.userId).toBe('user_bob');
    expect(res.body.profile.followers).toBe(0);
    expect(res.body.profile.totalPosts).toBe(0);
  });

  it('returns posts list for a user', async () => {
    const { app, db } = buildApp();
    db.posts['p_test'] = {
      id: 'p_test',
      userId: 'user_bob',
      visibility: 'public',
      reviewState: 'approved',
      tags: [],
      placedStickers: [],
      echoesCount: 0,
      echoBreakdown: {},
      giftCount: 0,
      likesCount: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const res = await request(app).get('/api/mobile/lounge/profile/user_bob/posts');
    expect(res.status).toBe(200);
    expect(res.body.posts.length).toBeGreaterThanOrEqual(1);
  });
});
