// admin-api/modules/ai.ts — depth: src/apps/admin-api/modules

import express, { type Express, type Request, type Response } from 'express';
import {
  bumpWalletVersion,
  ensureUserRecord,
  makeId,
  now,
  snapshotWallet,
  type Wallet,
} from './dataStore.js';
import { ASSET_REGENERATE_COST, STORYPACK_COST } from './constants.js';
import {
  resolveLocale,
  resolveUserId,
  sendBadRequest,
  type AuthedRequest,
  type SanitizeSegment,
} from './routeHelpers.js';
import type { Repository } from './repository/index.js';

const PREVIEW_IMAGES = [
  '/Assets/life-theater/life-theater-bg-midlife-placeholder.png',
  '/Assets/life-theater/life-theater-bg-sv-placeholder.png',
];

type Locale = 'en-US' | 'zh-CN' | string;

interface EndingShape {
  id: string;
  title: string;
  type: string;
}

interface LocalizedCopy {
  untitledDream: string;
  defaultIntent: string;
  defaultStyle: string;
  statLabels: { money: string; sanity: string; team: string; hype: string };
  roleName: string;
  roleSummary: (storyTitle: string) => string;
  chapterTitle: (index: number) => string;
  cardText: (storyIntent: string, storyStyle: string) => string;
  leftChoice: string;
  rightChoice: string;
  endings: EndingShape[];
  regenerateTemplate: (assetType: string, draftTitle: string) => string;
}

interface AIRouteContext {
  sanitizeSegment: SanitizeSegment;
  repository: Repository;
}

interface StoryPackBody {
  title?: string;
  intent?: string;
  storyIntent?: string;
  style?: string;
  styleTone?: string;
}

interface AssetRegenerateBody {
  artifactId?: string;
  assetType?: string;
  assetId?: string;
}

function clampText(input: unknown, fallback: string): string {
  const value = String(input || '').trim();
  return value || fallback;
}

function localizedCopy(locale: Locale): LocalizedCopy {
  if (locale === 'en-US') {
    return {
      untitledDream: 'Untitled Dream',
      defaultIntent: 'A bittersweet life story',
      defaultStyle: 'Cinematic Realism',
      statLabels: {
        money: 'Capital',
        sanity: 'Mood',
        team: 'Bond',
        hype: 'Chance',
      },
      roleName: 'Dual Protagonist Chronicle',
      roleSummary: (storyTitle: string) =>
        `Built around "${storyTitle}", focusing on relationship choices and growth tradeoffs.`,
      chapterTitle: (index: number) => `Chapter ${index}`,
      cardText: (storyIntent: string, storyStyle: string) =>
        `A critical branching scene around "${storyIntent}" in ${storyStyle} style.`,
      leftChoice: 'Protect the bond',
      rightChoice: 'Push reality forward',
      endings: [
        { id: 'end_white_hair', title: 'Grow Old Together', type: 'LEGENDARY_END' },
        { id: 'end_plain_happiness', title: 'Plain Happiness', type: 'GOOD_END' },
        { id: 'end_silent_drift', title: 'Silent Drift', type: 'BAD_END' },
        { id: 'end_quiet_years', title: 'Quiet Years', type: 'NORMAL_END' },
      ],
      regenerateTemplate: (assetType: string, draftTitle: string) =>
        `Regenerated ${assetType} for ${draftTitle}`,
    };
  }

  return {
    untitledDream: 'Untitled Dream',
    defaultIntent: '两个人在时代洪流中相遇与重逢',
    defaultStyle: '唯美现实主义',
    statLabels: {
      money: '家底',
      sanity: '心绪',
      team: '羁绊',
      hype: '机缘',
    },
    roleName: '双主角叙事',
    roleSummary: (storyTitle: string) => `围绕"${storyTitle}"展开，强调关系选择与成长抉择。`,
    chapterTitle: (index: number) => `章节 ${index}`,
    cardText: (storyIntent: string, storyStyle: string) =>
      `围绕"${storyIntent}"展开的关键抉择场景，风格为 ${storyStyle}。`,
    leftChoice: '守护关系',
    rightChoice: '推进现实',
    endings: [
      { id: 'end_white_hair', title: '白首相守', type: 'LEGENDARY_END' },
      { id: 'end_plain_happiness', title: '平凡幸福', type: 'GOOD_END' },
      { id: 'end_silent_drift', title: '沉默走散', type: 'BAD_END' },
      { id: 'end_quiet_years', title: '静默岁月', type: 'NORMAL_END' },
    ],
    regenerateTemplate: (assetType: string, draftTitle: string) =>
      `已为《${draftTitle}》精修 ${assetType}`,
  };
}

interface BuildStoryPackArgs {
  artifactId: string;
  title: string;
  intent: string;
  style: string;
  locale: Locale;
}

function buildStoryPack({ artifactId, title, intent, style, locale }: BuildStoryPackArgs) {
  const copy = localizedCopy(locale);
  const baseTags = intent
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4)
    .map((word) => `tag_${word.toLowerCase().replace(/[^a-z0-9_一-龥]/g, '')}`)
    .filter(Boolean);

  return {
    id: artifactId,
    title,
    intent,
    style,
    stats: [
      { key: 'money', icon: '🏠', label: copy.statLabels.money },
      { key: 'sanity', icon: '🌙', label: copy.statLabels.sanity },
      { key: 'team', icon: '🤝', label: copy.statLabels.team },
      { key: 'hype', icon: '✨', label: copy.statLabels.hype },
    ],
    role: {
      id: 'role_story_dual',
      name: copy.roleName,
      summary: copy.roleSummary(title),
      startStats: { money: 50, sanity: 52, team: 55, hype: 30 },
      tags: ['stage_intro', ...baseTags],
    },
    cards: Array.from({ length: 12 }).map((_, idx) => ({
      id: `card_${idx + 1}`,
      title: copy.chapterTitle(idx + 1),
      text: copy.cardText(intent, style),
      left: { text: copy.leftChoice, effects: { team: 6, sanity: 2, money: -2 } },
      right: { text: copy.rightChoice, effects: { money: 6, hype: 3, team: -2 } },
    })),
    endings: copy.endings,
  };
}

function resolveRegenerateCost(assetTypeRaw: string): number {
  const key = String(assetTypeRaw || '')
    .trim()
    .toLowerCase();
  return Number((ASSET_REGENERATE_COST as Record<string, number>)[key] || 3);
}

function decrementFreeQuota(wallet: Wallet, key: keyof Wallet['freeQuota']): boolean {
  const current = Number(wallet.freeQuota?.[key] || 0);
  if (current > 0) {
    wallet.freeQuota[key] = current - 1;
    return true;
  }
  return false;
}

export function registerAIRoutes(app: Express, ctx: AIRouteContext): void {
  const router = express.Router();

  router.post('/ai/storypack/create', async (req: Request, res: Response) => {
    try {
      const locale = resolveLocale(req);
      const copy = localizedCopy(locale);
      const userId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      const body = (req.body || {}) as StoryPackBody;
      const title = clampText(body.title, copy.untitledDream);
      const intent = clampText(body.intent || body.storyIntent, copy.defaultIntent);
      const style = clampText(body.style || body.styleTone, copy.defaultStyle);

      const payload = await ctx.repository.write((db: any) => {
        const user = ensureUserRecord(db, userId);
        const wallet = user.wallet;

        let cost = STORYPACK_COST;
        let usedFreeQuota = false;
        if (decrementFreeQuota(wallet, 'storyPack')) {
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
        const config = buildStoryPack({ artifactId, title, intent, style, locale });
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

  router.post('/ai/asset/regenerate', async (req: Request, res: Response) => {
    try {
      const locale = resolveLocale(req);
      const copy = localizedCopy(locale);
      const userId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      const body = (req.body || {}) as AssetRegenerateBody;
      const artifactId = ctx.sanitizeSegment(body.artifactId);
      const assetType = String(body.assetType || 'card_text')
        .trim()
        .toLowerCase();
      const assetId = String(body.assetId || '').trim() || `asset_${Date.now()}`;
      if (!artifactId) throw new Error('artifactId is required');

      const payload = await ctx.repository.write((db: any) => {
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
          content: copy.regenerateTemplate(assetType, draft.title),
        };

        draft.regeneratedAssets = Array.isArray(draft.regeneratedAssets)
          ? draft.regeneratedAssets
          : [];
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
