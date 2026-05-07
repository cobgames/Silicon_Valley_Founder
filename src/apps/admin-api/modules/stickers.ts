// admin-api/modules/stickers.ts — depth: src/apps/admin-api/modules

import express, { type Express, type Request, type Response } from 'express';
import {
  bumpInventoryVersion,
  bumpWalletVersion,
  consumeIdempotency,
  ensureUserRecord,
  makeId,
  now,
  saveIdempotency,
  snapshotWallet,
  type Wallet,
} from './dataStore.js';
import {
  GACHA_PACKS,
  STICKER_MINT_COST,
  STICKERS,
  pickRandomSticker,
  type GachaPack,
  type Sticker,
} from './constants.js';
import {
  idempotencyKey,
  resolveUserId,
  sendBadRequest,
  type AuthedRequest,
  type SanitizeSegment,
} from './routeHelpers.js';
import type { Repository } from './repository/index.js';

interface StickerRouteContext {
  sanitizeSegment: SanitizeSegment;
  repository: Repository;
}

interface DrawInputBody {
  packId?: string;
  count?: number;
}

interface MintBody {
  imageUrl?: string;
  name?: string;
  mintTxnId?: string;
}

interface DrawInput {
  packId: string;
  count: 1 | 10;
}

function todayStart(ts: number = now()): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function normalizeDrawInput(body: DrawInputBody = {}): DrawInput {
  const packId = String(body.packId || 'p_cozy')
    .trim()
    .toLowerCase()
    .replace(/-/g, '_');
  const count = Number(body.count || 1);
  return { packId, count: count === 10 ? 10 : 1 };
}

function calcDrawCost(pack: GachaPack, count: number, wallet: Wallet): number {
  if (pack.dailyFree) {
    const last = Number(wallet.lastDailyGacha || 0);
    if (last >= todayStart()) {
      throw new Error('Daily free draw already used today');
    }
    return 0;
  }
  return count === 10 ? Number(pack.price10 || 0) : Number(pack.price1 || 0);
}

export function registerStickerRoutes(app: Express, ctx: StickerRouteContext): void {
  const router = express.Router();

  router.post('/stickers/gacha/draw', async (req: Request, res: Response) => {
    try {
      const userId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      const input = normalizeDrawInput((req.body || {}) as DrawInputBody);
      const pack = GACHA_PACKS[input.packId];
      if (!pack) throw new Error('pack not found');

      const idemKey = idempotencyKey(req, ctx.sanitizeSegment);

      const payload = await ctx.repository.write((db: any) => {
        if (idemKey) {
          const idemHit = consumeIdempotency(db, 'stickers_gacha_draw', idemKey);
          if (idemHit) return idemHit;
        }

        const user = ensureUserRecord(db, userId);
        const wallet = user.wallet;
        const cost = calcDrawCost(pack, input.count, wallet);

        if (wallet.sparks < cost) {
          throw new Error('Insufficient sparks');
        }

        wallet.sparks = Number(wallet.sparks || 0) - cost;
        wallet.lastDailyGacha = now();

        const results: Sticker[] = [];
        for (let i = 0; i < input.count; i += 1) {
          const sticker = pickRandomSticker(pack.pool);
          if (!sticker) continue;
          wallet.inventory[sticker.id] = Number(wallet.inventory[sticker.id] || 0) + 1;
          results.push(sticker);
        }

        bumpInventoryVersion(wallet);
        bumpWalletVersion(wallet);

        const response = {
          ok: true,
          userId,
          packId: pack.id,
          count: input.count,
          cost,
          results,
          wallet: snapshotWallet(wallet),
        };

        if (idemKey) saveIdempotency(db, 'stickers_gacha_draw', idemKey, response);
        return response;
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/stickers/mint', async (req: Request, res: Response) => {
    try {
      const userId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      const body = (req.body || {}) as MintBody;
      const idemKey =
        idempotencyKey(req, ctx.sanitizeSegment) || ctx.sanitizeSegment(body.mintTxnId);
      const imageUrl = String(body.imageUrl || '').trim();
      const name = String(body.name || 'Minted Sticker').trim();

      const payload = await ctx.repository.write((db: any) => {
        if (idemKey) {
          const idemHit = consumeIdempotency(db, 'stickers_mint', idemKey);
          if (idemHit) return idemHit;
        }

        const user = ensureUserRecord(db, userId);
        const wallet = user.wallet;
        if (wallet.sparks < STICKER_MINT_COST) {
          throw new Error('Insufficient sparks');
        }

        wallet.sparks = Number(wallet.sparks || 0) - STICKER_MINT_COST;
        const mintedId = makeId('minted');
        const mintedSticker = {
          id: mintedId,
          packId: 'minted',
          name: name || 'Minted Sticker',
          emoji: '🖼️',
          rarity: 'SSR' as const,
          imageUrl,
        };
        db.mintedStickers = db.mintedStickers || {};
        db.mintedStickers[mintedId] = {
          ...mintedSticker,
          userId,
          createdAt: now(),
        };

        wallet.inventory[mintedId] = Number(wallet.inventory[mintedId] || 0) + 1;
        bumpInventoryVersion(wallet);
        bumpWalletVersion(wallet);

        const response = {
          ok: true,
          userId,
          cost: STICKER_MINT_COST,
          sticker: mintedSticker,
          wallet: snapshotWallet(wallet),
        };

        if (idemKey) saveIdempotency(db, 'stickers_mint', idemKey, response);
        return response;
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  app.use('/api/mobile', router);
}

export function listKnownStickers(): Sticker[] {
  return Object.values(STICKERS);
}
