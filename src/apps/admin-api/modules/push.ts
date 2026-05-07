// admin-api/modules/push.ts — depth: src/apps/admin-api/modules

import express, { type Express, type Request, type Response } from 'express';
import { ensureUserRecord, now } from './dataStore.js';
import {
  resolveUserId,
  sendBadRequest,
  type AuthedRequest,
  type SanitizeSegment,
} from './routeHelpers.js';
import type { Repository } from './repository/index.js';

type PushPlatform = 'ios' | 'web';

interface PushRegisterBody {
  token?: string;
  platform?: string;
  deviceId?: string;
  locale?: string;
  appVersion?: string;
}

interface PushUnregisterBody {
  token?: string;
  deviceId?: string;
  platform?: string;
}

interface PushRouteContext {
  sanitizeSegment: SanitizeSegment;
  repository: Repository;
}

function ensureAuthenticated(userId: string): void {
  if (!userId || userId === 'guest_user') {
    throw new Error('Authentication required');
  }
}

function normalizePlatform(value: unknown): PushPlatform {
  const raw = String(value || 'web')
    .trim()
    .toLowerCase();
  if (raw === 'ios') return 'ios';
  return 'web';
}

function ensurePushShape(db: any): void {
  db.push = db.push || {};
  db.push.tokens = db.push.tokens || {};
}

export function registerPushRoutes(app: Express, ctx: PushRouteContext): void {
  const router = express.Router();

  router.post('/push/register', async (req: Request, res: Response) => {
    try {
      const userId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      ensureAuthenticated(userId);
      const body = (req.body || {}) as PushRegisterBody;
      const token = String(body.token || '').trim();
      if (!token) throw new Error('token is required');

      const payload = await ctx.repository.write((db: any) => {
        ensurePushShape(db);
        ensureUserRecord(db, userId);

        const platform = normalizePlatform(body.platform);
        const deviceId = ctx.sanitizeSegment(body.deviceId || 'device_unknown');
        const locale = String(body.locale || 'zh-CN').trim();
        const tokenId = `${userId}:${platform}:${deviceId}`;

        db.push.tokens[tokenId] = {
          id: tokenId,
          userId,
          platform,
          token,
          deviceId,
          locale,
          appVersion: String(body.appVersion || '').trim(),
          updatedAt: now(),
          createdAt: db.push.tokens[tokenId]?.createdAt || now(),
        };

        return {
          ok: true,
          userId,
          tokenId,
          platform,
          quietHours: { start: '22:00', end: '08:00' },
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/push/unregister', async (req: Request, res: Response) => {
    try {
      const userId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      ensureAuthenticated(userId);
      const body = (req.body || {}) as PushUnregisterBody;
      const token = String(body.token || '').trim();
      const deviceId = ctx.sanitizeSegment(body.deviceId || '');
      const platform = normalizePlatform(body.platform);

      const payload = await ctx.repository.write((db: any) => {
        ensurePushShape(db);
        let removed = 0;
        for (const [id, row] of Object.entries(db.push.tokens) as Array<[string, any]>) {
          if (!row || row.userId !== userId) continue;
          if (platform !== normalizePlatform(row.platform)) continue;
          if (deviceId && String(row.deviceId || '') !== deviceId) continue;
          if (token && String(row.token || '') !== token) continue;
          delete db.push.tokens[id];
          removed += 1;
        }

        return { ok: true, userId, removed };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  app.use('/api/mobile', router);
}
