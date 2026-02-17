import express from 'express';
import {
  bumpWalletVersion,
  ensureUserRecord,
  makeId,
  mutateDb,
  now,
  snapshotWallet,
} from './dataStore.js';
import { ASSET_REGENERATE_COST, STORYPACK_COST } from './constants.js';
import { resolveUserId, sendBadRequest } from './routeHelpers.js';

const PREVIEW_IMAGES = [
  '/Assets/life-theater/life-theater-bg-midlife-placeholder.png',
  '/Assets/life-theater/life-theater-bg-sv-placeholder.png',
];

function clampText(input, fallback) {
  const value = String(input || '').trim();
  return value || fallback;
}

function buildStoryPack({ artifactId, title, intent, style }) {
  const baseTags = intent
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4)
    .map((word) => `tag_${word.toLowerCase().replace(/[^a-z0-9_\u4e00-\u9fa5]/g, '')}`)
    .filter(Boolean);

  return {
    id: artifactId,
    title,
    intent,
    style,
    stats: [
      { key: 'money', icon: '🏠', label: '家底' },
      { key: 'sanity', icon: '🌙', label: '心绪' },
      { key: 'team', icon: '🤝', label: '羁绊' },
      { key: 'hype', icon: '✨', label: '机缘' },
    ],
    role: {
      id: 'role_story_dual',
      name: '双主角叙事',
      summary: `围绕“${title}”展开，强调关系选择与成长抉择。`,
      startStats: { money: 50, sanity: 52, team: 55, hype: 30 },
      tags: ['stage_intro', ...baseTags],
    },
    cards: Array.from({ length: 12 }).map((_, idx) => ({
      id: `card_${idx + 1}`,
      title: `章节 ${idx + 1}`,
      text: `围绕“${intent}”展开的关键抉择场景，风格为 ${style}。`,
      left: { text: '守护关系', effects: { team: 6, sanity: 2, money: -2 } },
      right: { text: '推进现实', effects: { money: 6, hype: 3, team: -2 } },
    })),
    endings: [
      { id: 'end_white_hair', title: '白首相守', type: 'LEGENDARY_END' },
      { id: 'end_plain_happiness', title: '平凡幸福', type: 'GOOD_END' },
      { id: 'end_silent_drift', title: '沉默走散', type: 'BAD_END' },
      { id: 'end_quiet_years', title: '静默岁月', type: 'NORMAL_END' },
    ],
  };
}

function resolveRegenerateCost(assetTypeRaw) {
  const key = String(assetTypeRaw || '').trim().toLowerCase();
  return Number(ASSET_REGENERATE_COST[key] || 3);
}

export function registerAIRoutes(app, ctx) {
  const router = express.Router();

  router.post('/ai/storypack/create', async (req, res) => {
    try {
      const userId = resolveUserId(req, ctx.sanitizeSegment);
      const title = clampText(req.body?.title, 'Untitled Dream');
      const intent = clampText(req.body?.intent || req.body?.storyIntent, 'A bittersweet life story');
      const style = clampText(req.body?.style || req.body?.styleTone, 'Cinematic Realism');

      const payload = await mutateDb(ctx.repoRoot, (db) => {
        const user = ensureUserRecord(db, userId);
        const wallet = user.wallet;

        let cost = STORYPACK_COST;
        let usedFreeQuota = false;
        if (Number(wallet.freeQuota?.storyPack || 0) > 0) {
          wallet.freeQuota.storyPack = Number(wallet.freeQuota.storyPack || 0) - 1;
          cost = 0;
          usedFreeQuota = true;
        }

        if (wallet.sparks < cost) {
          throw new Error('Insufficient sparks');
        }

        wallet.sparks = Number(wallet.sparks || 0) - cost;
        bumpWalletVersion(wallet);

        db.drafts = db.drafts || {};
        const artifactId = makeId('artifact');
        const seed = Math.floor(Math.random() * 1_000_000);
        const config = buildStoryPack({ artifactId, title, intent, style });
        const draft = {
          id: artifactId,
          userId,
          title,
          intent,
          style,
          seed,
          previewImages: PREVIEW_IMAGES,
          config,
          visibility: 'private',
          createdAt: now(),
          updatedAt: now(),
        };
        db.drafts[artifactId] = draft;

        return {
          ok: true,
          userId,
          artifactId,
          cost,
          usedFreeQuota,
          previewImages: PREVIEW_IMAGES,
          draft,
          wallet: snapshotWallet(wallet),
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/ai/asset/regenerate', async (req, res) => {
    try {
      const userId = resolveUserId(req, ctx.sanitizeSegment);
      const artifactId = ctx.sanitizeSegment(req.body?.artifactId);
      const assetType = String(req.body?.assetType || 'card_text').trim().toLowerCase();
      const assetId = String(req.body?.assetId || '').trim() || `asset_${Date.now()}`;
      if (!artifactId) throw new Error('artifactId is required');

      const payload = await mutateDb(ctx.repoRoot, (db) => {
        const user = ensureUserRecord(db, userId);
        const wallet = user.wallet;
        db.drafts = db.drafts || {};
        const draft = db.drafts[artifactId];
        if (!draft || draft.userId !== userId) {
          throw new Error('draft not found');
        }

        const cost = resolveRegenerateCost(assetType);
        if (wallet.sparks < cost) {
          throw new Error('Insufficient sparks');
        }

        wallet.sparks = Number(wallet.sparks || 0) - cost;
        bumpWalletVersion(wallet);

        const updatedAsset = {
          assetType,
          assetId,
          regeneratedAt: now(),
          content: `Regenerated ${assetType} for ${draft.title}`,
        };

        draft.regeneratedAssets = Array.isArray(draft.regeneratedAssets) ? draft.regeneratedAssets : [];
        draft.regeneratedAssets.push(updatedAsset);
        draft.updatedAt = now();

        return {
          ok: true,
          userId,
          artifactId,
          cost,
          updatedAsset,
          wallet: snapshotWallet(wallet),
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  app.use('/api/mobile', router);
}
