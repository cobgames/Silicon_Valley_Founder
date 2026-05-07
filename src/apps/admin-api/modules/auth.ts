// admin-api/modules/auth.ts — depth: src/apps/admin-api/modules

import express, { type Express, type Request, type Response } from 'express';
import { ensureUserRecord, snapshotWallet } from './dataStore.js';
import {
  resolveUserId,
  sendBadRequest,
  type AuthedRequest,
  type SanitizeSegment,
} from './routeHelpers.js';

export interface AuthRouteContext {
  sanitizeSegment: SanitizeSegment;
  repository: {
    write<T>(fn: (db: any) => T): Promise<T>;
  };
}

export function registerAuthRoutes(app: Express, ctx: AuthRouteContext): void {
  const router = express.Router();

  router.get('/auth/me', async (req: Request, res: Response) => {
    try {
      const userId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      const profile = await ctx.repository.write((db: any) => {
        const user = ensureUserRecord(db, userId);
        return {
          id: userId,
          displayName: `creator_${userId.slice(0, 6)}`,
          createdAt: user.createdAt,
          wallet: snapshotWallet(user.wallet),
        };
      });
      res.json({ ok: true, user: profile });
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  app.use('/api/mobile', router);
}
