import express from 'express';
import { ensureUserRecord, mutateDb, snapshotWallet } from './dataStore.js';
import { resolveUserId, sendBadRequest } from './routeHelpers.js';

export function registerAuthRoutes(app, ctx) {
  const router = express.Router();

  router.get('/auth/me', async (req, res) => {
    try {
      const userId = resolveUserId(req, ctx.sanitizeSegment);
      const profile = await mutateDb(ctx.repoRoot, (db) => {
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
