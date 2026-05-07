// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
import express from 'express';
import { ensureUserRecord, now } from './dataStore.js';
import { resolveUserId, sendBadRequest } from './routeHelpers.js';

function ensureAuthenticated(userId) {
  if (!userId || userId === 'guest_user') {
    throw new Error('Authentication required');
  }
}

function normalizeLimit(value, fallback = 20, max = 50) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.min(max, Math.floor(parsed)));
}

function normalizeCursor(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.floor(parsed));
}

function ensureNotificationShape(db) {
  db.notifications = db.notifications || {};
  db.notifications.items = db.notifications.items || {};
  db.notifications.readState = db.notifications.readState || {};
}

function listUserNotifications(db, userId) {
  ensureNotificationShape(db);
  return Object.values(db.notifications.items)
    .filter((item) => item && item.userId === userId)
    .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
}

function recalcUnread(db, userId) {
  const unread = listUserNotifications(db, userId).filter((item) => !item.read).length;
  db.notifications.readState[userId] = unread;
  return unread;
}

export function registerNotificationRoutes(app, ctx) {
  const router = express.Router();

  router.get('/notifications', async (req, res) => {
    try {
      const userId = resolveUserId(req, ctx.sanitizeSegment);
      ensureAuthenticated(userId);
      const limit = normalizeLimit(req.query?.limit, 20, 50);
      const cursor = normalizeCursor(req.query?.cursor);

      const payload = await ctx.repository.write((db) => {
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

  router.post('/notifications/read', async (req, res) => {
    try {
      const userId = resolveUserId(req, ctx.sanitizeSegment);
      ensureAuthenticated(userId);
      const notificationId = ctx.sanitizeSegment(req.body?.notificationId || req.body?.id);
      if (!notificationId) throw new Error('notificationId is required');

      const payload = await ctx.repository.write((db) => {
        ensureUserRecord(db, userId);
        ensureNotificationShape(db);
        const item = db.notifications.items[notificationId];
        if (!item || item.userId !== userId) {
          throw new Error('notification not found');
        }
        item.read = true;
        item.readAt = now();
        const unread = recalcUnread(db, userId);

        return {
          ok: true,
          userId,
          notificationId,
          unread,
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/notifications/read-all', async (req, res) => {
    try {
      const userId = resolveUserId(req, ctx.sanitizeSegment);
      ensureAuthenticated(userId);

      const payload = await ctx.repository.write((db) => {
        ensureUserRecord(db, userId);
        ensureNotificationShape(db);
        let updated = 0;
        for (const item of Object.values(db.notifications.items)) {
          if (!item || item.userId !== userId || item.read) continue;
          item.read = true;
          item.readAt = now();
          updated += 1;
        }
        const unread = recalcUnread(db, userId);

        return {
          ok: true,
          userId,
          updated,
          unread,
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  app.use('/api/mobile', router);
}
