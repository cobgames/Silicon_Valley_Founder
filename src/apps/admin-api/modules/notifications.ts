// admin-api/modules/notifications.ts — depth: src/apps/admin-api/modules

import express, { type Express, type Request, type Response } from 'express';
import { ensureUserRecord, now } from './dataStore.js';
import {
  resolveUserId,
  sendBadRequest,
  type AuthedRequest,
  type SanitizeSegment,
} from './routeHelpers.js';
import type { Repository } from './repository/index.js';

interface NotificationRouteContext {
  sanitizeSegment: SanitizeSegment;
  repository: Repository;
}

interface NotificationItem {
  id?: string;
  userId?: string;
  type?: string;
  title?: string;
  body?: string;
  payload?: Record<string, unknown>;
  read?: boolean;
  readAt?: number;
  createdAt?: number;
}

function ensureAuthenticated(userId: string): void {
  if (!userId || userId === 'guest_user') {
    throw new Error('Authentication required');
  }
}

function normalizeLimit(value: unknown, fallback = 20, max = 50): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.min(max, Math.floor(parsed)));
}

function normalizeCursor(value: unknown): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.floor(parsed));
}

function ensureNotificationShape(db: any): void {
  db.notifications = db.notifications || {};
  db.notifications.items = db.notifications.items || {};
  db.notifications.readState = db.notifications.readState || {};
}

function listUserNotifications(db: any, userId: string): NotificationItem[] {
  ensureNotificationShape(db);
  return (Object.values(db.notifications.items) as NotificationItem[])
    .filter((item) => item && item.userId === userId)
    .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
}

function recalcUnread(db: any, userId: string): number {
  const unread = listUserNotifications(db, userId).filter((item) => !item.read).length;
  db.notifications.readState[userId] = unread;
  return unread;
}

export function registerNotificationRoutes(app: Express, ctx: NotificationRouteContext): void {
  const router = express.Router();

  router.get('/notifications', async (req: Request, res: Response) => {
    try {
      const userId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      ensureAuthenticated(userId);
      const query = (req.query || {}) as Record<string, unknown>;
      const limit = normalizeLimit(query.limit, 20, 50);
      const cursor = normalizeCursor(query.cursor);

      const payload = await ctx.repository.write((db: any) => {
        ensureUserRecord(db, userId);
        const list = listUserNotifications(db, userId);
        const sliced = list.slice(cursor, cursor + limit);
        const nextCursor =
          cursor + sliced.length < list.length ? String(cursor + sliced.length) : null;
        const unread = recalcUnread(db, userId);

        return {
          ok: true,
          userId,
          unread,
          items: sliced.map((item) => ({
            id: String(item.id || ''),
            userId,
            type: String(item.type || 'system'),
            title: String(item.title || ''),
            body: String(item.body || ''),
            payload: item.payload && typeof item.payload === 'object' ? item.payload : {},
            read: Boolean(item.read),
            createdAt: Number(item.createdAt || now()),
          })),
          cursor: String(cursor),
          nextCursor,
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/notifications/read', async (req: Request, res: Response) => {
    try {
      const userId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      ensureAuthenticated(userId);
      const body = (req.body || {}) as { notificationId?: string; id?: string };
      const notificationId = ctx.sanitizeSegment(body.notificationId || body.id);
      if (!notificationId) throw new Error('notificationId is required');

      const payload = await ctx.repository.write((db: any) => {
        ensureUserRecord(db, userId);
        ensureNotificationShape(db);
        const item: NotificationItem | undefined = db.notifications.items[notificationId];
        if (!item || item.userId !== userId) {
          throw new Error('notification not found');
        }
        item.read = true;
        item.readAt = now();
        const unread = recalcUnread(db, userId);

        return { ok: true, userId, notificationId, unread };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/notifications/read-all', async (req: Request, res: Response) => {
    try {
      const userId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      ensureAuthenticated(userId);

      const payload = await ctx.repository.write((db: any) => {
        ensureUserRecord(db, userId);
        ensureNotificationShape(db);
        let updated = 0;
        for (const item of Object.values(db.notifications.items) as NotificationItem[]) {
          if (!item || item.userId !== userId || item.read) continue;
          item.read = true;
          item.readAt = now();
          updated += 1;
        }
        const unread = recalcUnread(db, userId);

        return { ok: true, userId, updated, unread };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  app.use('/api/mobile', router);
}
