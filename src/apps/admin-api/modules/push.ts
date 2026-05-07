// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
import express from 'express';
import { ensureUserRecord, makeId, now } from './dataStore.js';
import { resolveUserId, sendBadRequest } from './routeHelpers.js';

function ensureAuthenticated(userId) {
  if (!userId || userId === 'guest_user') {
    throw new Error('Authentication required');
  }
}

function normalizePlatform(value) {
  const raw = String(value || 'web')
    .trim()
    .toLowerCase();
  if (raw === 'ios') return 'ios';
  return 'web';
}

function ensurePushShape(db) {
  db.push = db.push || {};
  db.push.tokens = db.push.tokens || {};
}

export function registerPushRoutes(app, ctx) {
  const router = express.Router();

  router.post('/push/register', async (req, res) => {
    try {
      const userId = resolveUserId(req, ctx.sanitizeSegment);
      ensureAuthenticated(userId);
      const token = String(req.body?.token || '').trim();
      if (!token) throw new Error('token is required');

      const payload = await ctx.repository.write((db) => {
        ensurePushShape(db);
        ensureUserRecord(db, userId);

        const platform = normalizePlatform(req.body?.platform);
        const deviceId = ctx.sanitizeSegment(req.body?.deviceId || 'device_unknown');
        const locale = String(req.body?.locale || 'zh-CN').trim();
        const tokenId = `${userId}:${platform}:${deviceId}`;

        db.push.tokens[tokenId] = {
          id: tokenId,
          userId,
          platform,
          token,
          deviceId,
          locale,
          appVersion: String(req.body?.appVersion || '').trim(),
          updatedAt: now(),
          createdAt: db.push.tokens[tokenId]?.createdAt || now(),
        };

        return {
          ok: true,
          userId,
          tokenId,
          platform,
          quietHours: {
            start: '22:00',
            end: '08:00',
          },
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/push/unregister', async (req, res) => {
    try {
      const userId = resolveUserId(req, ctx.sanitizeSegment);
      ensureAuthenticated(userId);
      const token = String(req.body?.token || '').trim();
      const deviceId = ctx.sanitizeSegment(req.body?.deviceId || '');
      const platform = normalizePlatform(req.body?.platform);

      const payload = await ctx.repository.write((db) => {
        ensurePushShape(db);
        let removed = 0;
        for (const [id, row] of Object.entries(db.push.tokens)) {
          if (!row || row.userId !== userId) continue;
          if (platform !== normalizePlatform(row.platform)) continue;
          if (deviceId && String(row.deviceId || '') !== deviceId) continue;
          if (token && String(row.token || '') !== token) continue;
          delete db.push.tokens[id];
          removed += 1;
        }

        return {
          ok: true,
          userId,
          removed,
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  app.use('/api/mobile', router);
}
