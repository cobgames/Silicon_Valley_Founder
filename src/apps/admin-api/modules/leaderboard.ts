// admin-api/modules/leaderboard.ts — depth: src/apps/admin-api/modules

import express, { type Express, type Request, type Response } from 'express';
import { ensureUserRecord, now } from './dataStore.js';
import {
  resolveUserId,
  sendBadRequest,
  type AuthedRequest,
  type SanitizeSegment,
} from './routeHelpers.js';
import type { Repository } from './repository/index.js';

type LeaderboardType = 'works' | 'creators';
type LeaderboardPeriod = 'day' | 'week';

const PERIOD_MS: Record<LeaderboardPeriod, number> = {
  day: 24 * 3600_000,
  week: 7 * 24 * 3600_000,
};

interface PostLike {
  id?: string;
  userId?: string;
  userName?: string;
  userAvatar?: string;
  title?: string;
  imageUrl?: string;
  echoesCount?: number;
  giftCount?: number;
  likesCount?: number;
  createdAt?: number;
  visibility?: string;
  reviewState?: string;
}

interface CreatorStat {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  score: number;
  posts: number;
  echoes: number;
  gifts: number;
  likes: number;
}

interface LeaderboardRouteContext {
  sanitizeSegment: SanitizeSegment;
  repository: Repository;
}

function normalizeType(value: unknown): LeaderboardType {
  const raw = String(value || 'works')
    .trim()
    .toLowerCase();
  return raw === 'creators' ? 'creators' : 'works';
}

function normalizePeriod(value: unknown): LeaderboardPeriod {
  const raw = String(value || 'day')
    .trim()
    .toLowerCase();
  return raw === 'week' ? 'week' : 'day';
}

function normalizeLimit(value: unknown, fallback = 20, max = 100): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.min(max, Math.floor(parsed)));
}

function normalizeCursor(value: unknown): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.floor(parsed));
}

function postHotScore(post: PostLike): number {
  return (
    Number(post.echoesCount || 0) * 1.2 +
    Number(post.giftCount || 0) * 2.4 +
    Number(post.likesCount || 0) * 0.8
  );
}

function toWindowPosts(db: any, period: LeaderboardPeriod): PostLike[] {
  const windowMs = PERIOD_MS[period] || PERIOD_MS.day;
  const cutoff = now() - windowMs;
  return (Object.values(db.posts || {}) as PostLike[])
    .filter((post) => post && post.visibility === 'public' && post.reviewState !== 'rejected')
    .filter((post) => Number(post.createdAt || 0) >= cutoff);
}

function buildWorksBoard(db: any, period: LeaderboardPeriod) {
  const posts = toWindowPosts(db, period)
    .map((post) => ({
      id: post.id,
      postId: post.id,
      userId: post.userId,
      userName: post.userName,
      userAvatar: post.userAvatar,
      title: post.title,
      imageUrl: post.imageUrl,
      score: Number(postHotScore(post).toFixed(3)),
      echoesCount: Number(post.echoesCount || 0),
      giftCount: Number(post.giftCount || 0),
      likesCount: Number(post.likesCount || 0),
      createdAt: Number(post.createdAt || 0),
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return Number(b.createdAt || 0) - Number(a.createdAt || 0);
    });

  return posts.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}

function buildCreatorsBoard(db: any, period: LeaderboardPeriod) {
  const posts = toWindowPosts(db, period);
  const stats: Record<string, CreatorStat> = {};

  for (const post of posts) {
    const userId = String(post.userId || '').trim();
    if (!userId) continue;
    if (!stats[userId]) {
      const user = ensureUserRecord(db, userId);
      stats[userId] = {
        id: `creator_${userId}`,
        userId,
        userName: user.displayName || post.userName || `creator_${userId.slice(0, 6)}`,
        userAvatar: user.avatar || post.userAvatar || '',
        score: 0,
        posts: 0,
        echoes: 0,
        gifts: 0,
        likes: 0,
      };
    }

    stats[userId].posts += 1;
    stats[userId].echoes += Number(post.echoesCount || 0);
    stats[userId].gifts += Number(post.giftCount || 0);
    stats[userId].likes += Number(post.likesCount || 0);
    stats[userId].score += postHotScore(post);
  }

  return Object.values(stats)
    .map((entry) => ({ ...entry, score: Number(entry.score.toFixed(3)) }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.posts - a.posts;
    })
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}

export function registerLeaderboardRoutes(app: Express, ctx: LeaderboardRouteContext): void {
  const router = express.Router();

  router.get('/leaderboard', async (req: Request, res: Response) => {
    try {
      const viewerId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      const query = (req.query || {}) as Record<string, unknown>;
      const type = normalizeType(query.type);
      const period = normalizePeriod(query.period);
      const limit = normalizeLimit(query.limit, 20, 100);
      const cursor = normalizeCursor(query.cursor);

      const payload = await ctx.repository.write((db: any) => {
        db.leaderboard = db.leaderboard || {};
        db.leaderboard.snapshots = db.leaderboard.snapshots || {};

        const entries =
          type === 'creators' ? buildCreatorsBoard(db, period) : buildWorksBoard(db, period);

        const cacheKey = `${type}:${period}`;
        const generatedAt = now();
        db.leaderboard.snapshots[cacheKey] = { type, period, generatedAt, entries };

        const sliced = entries.slice(cursor, cursor + limit);
        const nextCursor =
          cursor + sliced.length < entries.length ? String(cursor + sliced.length) : null;

        return {
          ok: true,
          type,
          period,
          viewerId,
          cursor: String(cursor),
          nextCursor,
          generatedAt,
          entries: sliced,
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  app.use('/api/mobile', router);
}
