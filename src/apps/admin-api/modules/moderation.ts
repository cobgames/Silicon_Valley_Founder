// admin-api/modules/moderation.ts — depth: src/apps/admin-api/modules

import express, { type Express, type Request, type Response } from 'express';
import { ensureUserRecord, makeId, now } from './dataStore.js';
import { sendBadRequest, type SanitizeSegment } from './routeHelpers.js';
import type { Repository } from './repository/index.js';

const DEFAULT_RECO_CONFIG = {
  forYouWeights: {
    echo: 0.35,
    gift: 0.25,
    affinity: 0.15,
    freshness: 0.15,
    style: 0.1,
  },
  familiarityRatio: 0.8,
  exploreRatio: 0.2,
  freshnessDecayK: 1.2,
};

type ReviewAction = 'approve' | 'reject' | 'penalize';
type ReportStatus = 'valid' | 'invalid';
type RiskAction = 'limit_interaction' | 'ban_temp' | 'clear';

interface ModerationRouteContext {
  sanitizeSegment: SanitizeSegment;
  repository: Repository;
}

function ensureModerationShape(db: any): void {
  db.posts = db.posts || {};
  db.moderation = db.moderation || {};
  db.moderation.queue = db.moderation.queue || {};
  db.moderation.actions = db.moderation.actions || {};
  db.moderation.userRisk = db.moderation.userRisk || {};
  db.moderation.recoConfig =
    db.moderation.recoConfig || JSON.parse(JSON.stringify(DEFAULT_RECO_CONFIG));
  db.moderation.recoConfig.forYouWeights = {
    ...DEFAULT_RECO_CONFIG.forYouWeights,
    ...(db.moderation.recoConfig.forYouWeights || {}),
  };

  db.reports = db.reports || {};
  db.reports.items = db.reports.items || {};
  db.reports.actions = db.reports.actions || {};

  db.notifications = db.notifications || {};
  db.notifications.items = db.notifications.items || {};
  db.notifications.readState = db.notifications.readState || {};
}

function createNotification(
  db: any,
  userId: string,
  type: string,
  title: string,
  body: string,
  payload: Record<string, unknown> = {},
): void {
  const target = String(userId || '').trim();
  if (!target) return;
  ensureModerationShape(db);
  const noticeId = makeId('notice');
  db.notifications.items[noticeId] = {
    id: noticeId,
    userId: target,
    type,
    title,
    body,
    payload,
    read: false,
    createdAt: now(),
  };
  db.notifications.readState[target] = Number(db.notifications.readState[target] || 0) + 1;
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

function normalizeReviewAction(action: unknown): ReviewAction {
  const value = String(action || '')
    .trim()
    .toLowerCase();
  if (value === 'approve' || value === 'reject' || value === 'penalize') return value;
  throw new Error('action must be approve|reject|penalize');
}

function normalizeReportStatus(status: unknown): ReportStatus {
  const value = String(status || '')
    .trim()
    .toLowerCase();
  if (value === 'valid' || value === 'invalid') return value;
  throw new Error('status must be valid|invalid');
}

function normalizeRiskAction(action: unknown): RiskAction {
  const value = String(action || '')
    .trim()
    .toLowerCase();
  if (value === 'limit_interaction' || value === 'ban_temp' || value === 'clear') return value;
  throw new Error('action must be limit_interaction|ban_temp|clear');
}

export function registerModerationRoutes(app: Express, ctx: ModerationRouteContext): void {
  const router = express.Router();

  router.get('/lounge/review-queue', async (req: Request, res: Response) => {
    try {
      const query = (req.query || {}) as Record<string, unknown>;
      const limit = normalizeLimit(query.limit, 40, 200);
      const cursor = normalizeCursor(query.cursor);

      const payload = await ctx.repository.write((db: any) => {
        ensureModerationShape(db);
        const rows = (Object.values(db.moderation.queue) as any[])
          .filter((item) => item && item.status === 'pending')
          .sort((a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0));
        const sliced = rows.slice(cursor, cursor + limit);
        const nextCursor =
          cursor + sliced.length < rows.length ? String(cursor + sliced.length) : null;
        const queue = sliced.map((entry) => {
          const post = entry.postId ? db.posts[entry.postId] : null;
          return {
            id: entry.id,
            source: entry.source || 'publish',
            status: entry.status || 'pending',
            reportId: entry.reportId || null,
            postId: entry.postId || null,
            createdAt: Number(entry.createdAt || 0),
            post: post
              ? {
                  id: post.id,
                  userId: post.userId,
                  title: post.title,
                  imageUrl: post.imageUrl,
                  reviewState: post.reviewState || 'pending',
                  visibility: post.visibility || 'public',
                }
              : null,
          };
        });

        return {
          ok: true,
          queue,
          cursor: String(cursor),
          nextCursor,
          total: rows.length,
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/lounge/review/:postId', async (req: Request, res: Response) => {
    try {
      const postId = ctx.sanitizeSegment((req.params || {}).postId);
      const body = (req.body || {}) as { action?: string; reason?: string };
      const action = normalizeReviewAction(body.action);
      const reason = String(body.reason || '').trim() || 'manual_review';
      if (!postId) throw new Error('postId is required');

      const payload = await ctx.repository.write((db: any) => {
        ensureModerationShape(db);
        const post = db.posts[postId];
        if (!post) throw new Error('post not found');

        const author = ensureUserRecord(db, post.userId);
        if (action === 'approve') {
          post.reviewState = 'approved';
        } else {
          post.reviewState = 'rejected';
          post.visibility = 'private';
          author.strikes = Number(author.strikes || 0) + 1;
          if (action === 'penalize') {
            db.moderation.userRisk[author.userId] = {
              userId: author.userId,
              level: 'high',
              status: 'limited',
              reason,
              updatedAt: now(),
            };
          }
        }
        post.updatedAt = now();

        for (const queueItem of Object.values(db.moderation.queue) as any[]) {
          if (!queueItem || queueItem.postId !== postId || queueItem.status !== 'pending') continue;
          queueItem.status = 'resolved';
          queueItem.resolvedAt = now();
          queueItem.resolution = action;
        }

        const actionId = makeId('review_action');
        db.moderation.actions[actionId] = {
          id: actionId,
          postId,
          action,
          reason,
          createdAt: now(),
        };

        createNotification(
          db,
          author.userId,
          'review_result',
          action === 'approve' ? '审核通过' : '审核处理',
          action === 'approve'
            ? '你的作品已通过审核。'
            : `你的作品因 ${reason} 被下架，请修改后重发。`,
          { postId, action },
        );

        return {
          ok: true,
          postId,
          action,
          reason,
          post: {
            id: post.id,
            reviewState: post.reviewState,
            visibility: post.visibility,
            updatedAt: post.updatedAt,
          },
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.get('/lounge/reports', async (req: Request, res: Response) => {
    try {
      const query = (req.query || {}) as Record<string, unknown>;
      const limit = normalizeLimit(query.limit, 40, 200);
      const cursor = normalizeCursor(query.cursor);
      const statusFilter = String(query.status || '')
        .trim()
        .toLowerCase();

      const payload = await ctx.repository.write((db: any) => {
        ensureModerationShape(db);
        let list = (Object.values(db.reports.items) as any[])
          .filter((row) => Boolean(row))
          .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));

        if (statusFilter) {
          list = list.filter((row) => String(row.status || '').toLowerCase() === statusFilter);
        }

        const sliced = list.slice(cursor, cursor + limit);
        const nextCursor =
          cursor + sliced.length < list.length ? String(cursor + sliced.length) : null;

        return {
          ok: true,
          reports: sliced,
          cursor: String(cursor),
          nextCursor,
          total: list.length,
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/lounge/reports/:reportId/resolve', async (req: Request, res: Response) => {
    try {
      const reportId = ctx.sanitizeSegment((req.params || {}).reportId);
      const body = (req.body || {}) as { status?: string; reason?: string };
      const status = normalizeReportStatus(body.status);
      const reason = String(body.reason || '').trim() || 'resolved_by_admin';
      if (!reportId) throw new Error('reportId is required');

      const payload = await ctx.repository.write((db: any) => {
        ensureModerationShape(db);
        const report = db.reports.items[reportId];
        if (!report) throw new Error('report not found');

        report.status = status;
        report.resolutionReason = reason;
        report.resolvedAt = now();
        report.updatedAt = now();

        const actionId = makeId('report_action');
        db.reports.actions[actionId] = {
          id: actionId,
          reportId,
          status,
          reason,
          createdAt: now(),
        };

        if (status === 'valid' && report.postId && db.posts[report.postId]) {
          db.posts[report.postId].reviewState = 'rejected';
          db.posts[report.postId].visibility = 'private';
          db.posts[report.postId].updatedAt = now();
        }

        createNotification(
          db,
          report.reporterId,
          'report_result',
          '举报处理结果',
          status === 'valid' ? '你提交的举报已判定有效。' : '你提交的举报经核验未发现违规。',
          { reportId, status },
        );

        if (report.targetUserId && status === 'valid') {
          const user = ensureUserRecord(db, report.targetUserId);
          user.strikes = Number(user.strikes || 0) + 1;
        }

        return {
          ok: true,
          report,
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.get('/lounge/risk-users', async (_req: Request, res: Response) => {
    try {
      const payload = await ctx.repository.write((db: any) => {
        ensureModerationShape(db);
        const users = (Object.values(db.users || {}) as any[])
          .filter(
            (user) =>
              user && (Number(user.strikes || 0) > 0 || db.moderation.userRisk[user.userId]),
          )
          .map((user) => ({
            userId: user.userId,
            displayName: user.displayName || `creator_${String(user.userId || '').slice(0, 6)}`,
            strikes: Number(user.strikes || 0),
            risk: db.moderation.userRisk[user.userId] || null,
          }))
          .sort((a, b) => Number(b.strikes || 0) - Number(a.strikes || 0));

        return {
          ok: true,
          users,
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/lounge/risk-users/:userId/action', async (req: Request, res: Response) => {
    try {
      const userId = ctx.sanitizeSegment((req.params || {}).userId);
      const body = (req.body || {}) as { action?: string; reason?: string };
      const action = normalizeRiskAction(body.action);
      const reason = String(body.reason || '').trim() || 'admin_action';
      if (!userId) throw new Error('userId is required');

      const payload = await ctx.repository.write((db: any) => {
        ensureModerationShape(db);
        ensureUserRecord(db, userId);

        if (action === 'clear') {
          delete db.moderation.userRisk[userId];
        } else {
          db.moderation.userRisk[userId] = {
            userId,
            level: action === 'ban_temp' ? 'critical' : 'high',
            status: action === 'ban_temp' ? 'banned_temp' : 'limited',
            reason,
            updatedAt: now(),
          };
        }

        createNotification(
          db,
          userId,
          'review_result',
          '社区风控通知',
          action === 'clear' ? '你的社区限制已解除。' : `你的账号因社区风险被执行 ${action}。`,
          { action, reason },
        );

        return {
          ok: true,
          userId,
          risk: db.moderation.userRisk[userId] || null,
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.get('/lounge/reco-config', async (_req: Request, res: Response) => {
    try {
      const payload = await ctx.repository.write((db: any) => {
        ensureModerationShape(db);
        return {
          ok: true,
          config: db.moderation.recoConfig,
        };
      });
      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/lounge/reco-config', async (req: Request, res: Response) => {
    try {
      const input =
        req.body && typeof req.body === 'object' ? (req.body as Record<string, any>) : {};
      const payload = await ctx.repository.write((db: any) => {
        ensureModerationShape(db);
        db.moderation.recoConfig = {
          ...db.moderation.recoConfig,
          ...input,
          forYouWeights: {
            ...db.moderation.recoConfig.forYouWeights,
            ...(input.forYouWeights && typeof input.forYouWeights === 'object'
              ? input.forYouWeights
              : {}),
          },
          updatedAt: now(),
        };

        return {
          ok: true,
          config: db.moderation.recoConfig,
        };
      });
      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  app.use('/api/admin', router);
}
