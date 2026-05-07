// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
import express from 'express';
import { ensureUserRecord, now } from './dataStore.js';
import { resolveUserId, sendBadRequest } from './routeHelpers.js';

const PERIOD_MS = {
  day: 24 * 3600_000,
  week: 7 * 24 * 3600_000,
};

function normalizeType(value) {
  const raw = String(value || 'works')
    .trim()
    .toLowerCase();
  return raw === 'creators' ? 'creators' : 'works';
}

function normalizePeriod(value) {
  const raw = String(value || 'day')
    .trim()
    .toLowerCase();
  return raw === 'week' ? 'week' : 'day';
}

function normalizeLimit(value, fallback = 20, max = 100) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.min(max, Math.floor(parsed)));
}

function normalizeCursor(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.floor(parsed));
}

function postHotScore(post) {
  return (
    Number(post.echoesCount || 0) * 1.2 +
    Number(post.giftCount || 0) * 2.4 +
    Number(post.likesCount || 0) * 0.8
  );
}

function toWindowPosts(db, period) {
  const windowMs = PERIOD_MS[period] || PERIOD_MS.day;
  const cutoff = now() - windowMs;
  return Object.values(db.posts || {})
    .filter((post) => post && post.visibility === 'public' && post.reviewState !== 'rejected')
    .filter((post) => Number(post.createdAt || 0) >= cutoff);
}

function buildWorksBoard(db, period) {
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

function buildCreatorsBoard(db, period) {
  const posts = toWindowPosts(db, period);
  const stats = {};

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
    .map((entry) => ({
      ...entry,
      score: Number(entry.score.toFixed(3)),
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.posts - a.posts;
    })
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}

export function registerLeaderboardRoutes(app, ctx) {
  const router = express.Router();

  router.get('/leaderboard', async (req, res) => {
    try {
      const viewerId = resolveUserId(req, ctx.sanitizeSegment);
      const type = normalizeType(req.query?.type);
      const period = normalizePeriod(req.query?.period);
      const limit = normalizeLimit(req.query?.limit, 20, 100);
      const cursor = normalizeCursor(req.query?.cursor);

      const payload = await ctx.repository.write((db) => {
        db.leaderboard = db.leaderboard || {};
        db.leaderboard.snapshots = db.leaderboard.snapshots || {};

        const entries =
          type === 'creators' ? buildCreatorsBoard(db, period) : buildWorksBoard(db, period);

        const cacheKey = `${type}:${period}`;
        const generatedAt = now();
        db.leaderboard.snapshots[cacheKey] = {
          type,
          period,
          generatedAt,
          entries,
        };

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
