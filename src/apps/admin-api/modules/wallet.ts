// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
import express from 'express';
import {
  bumpInventoryVersion,
  bumpWalletVersion,
  consumeIdempotency,
  ensureUserRecord,
  now,
  saveIdempotency,
  snapshotWallet,
} from './dataStore.js';
import { MEMBERSHIP_MONTHLY_SPARKS, SPARK_PACKS } from './constants.js';
import { idempotencyKey, resolveUserId, sendBadRequest } from './routeHelpers.js';

const DAY_MS = 24 * 60 * 60 * 1000;

function resolveIapCredit(body = {}) {
  const productType = String(body.productType || '')
    .trim()
    .toLowerCase();
  const productId = String(body.productId || '')
    .trim()
    .toLowerCase();

  if (
    productType === 'membership' ||
    productId.includes('wanderer') ||
    productId.includes('resident') ||
    productId.includes('architect')
  ) {
    const tierInput = String(body.tier || '').toLowerCase();
    const tier =
      productId.includes('architect') || tierInput === 'architect'
        ? 'architect'
        : productId.includes('wanderer') || tierInput === 'wanderer'
          ? 'wanderer'
          : 'resident';
    return {
      kind: 'membership',
      tier,
      sparks: MEMBERSHIP_MONTHLY_SPARKS[tier] || 0,
      days: Number(body.days || 30),
    };
  }

  const knownPack = SPARK_PACKS[productId];
  if (knownPack) {
    return {
      kind: 'sparks',
      sparks: Number(knownPack.sparks || 0),
      days: 0,
      tier: null,
    };
  }

  const sparks = Number(body.sparks || 0);
  return {
    kind: 'sparks',
    sparks: Number.isFinite(sparks) ? Math.max(0, Math.floor(sparks)) : 0,
    days: 0,
    tier: null,
  };
}

function applyMembership(wallet, tier, days) {
  const addMs = Math.max(1, Number(days || 30)) * DAY_MS;
  const baseTs = Number(wallet.membershipExpiresAt || 0);
  const nowTs = now();
  const startAt = baseTs > nowTs ? baseTs : nowTs;
  wallet.membership = tier;
  wallet.membershipExpiresAt = startAt + addMs;
}

export function registerWalletRoutes(app, ctx) {
  const router = express.Router();

  router.get('/wallet', async (req, res) => {
    try {
      const userId = resolveUserId(req, ctx.sanitizeSegment);
      const wallet = await ctx.repository.write((db) => {
        const user = ensureUserRecord(db, userId);
        return snapshotWallet(user.wallet);
      });
      res.json({ ok: true, userId, wallet });
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/wallet/iap/verify', async (req, res) => {
    try {
      const userId = resolveUserId(req, ctx.sanitizeSegment);
      const transactionId = ctx.sanitizeSegment(
        req.body?.originalTransactionId || req.body?.transactionId || req.body?.orderId,
      );
      if (!transactionId) throw new Error('transactionId is required');

      const idemKey = idempotencyKey(req, ctx.sanitizeSegment) || transactionId;

      const payload = await ctx.repository.write((db) => {
        const idemHit = consumeIdempotency(db, 'wallet_iap_verify', idemKey);
        if (idemHit) return idemHit;

        const user = ensureUserRecord(db, userId);
        const iapOrders = db.iap.orders || {};
        db.iap.orders = iapOrders;

        if (iapOrders[transactionId]?.status === 'verified') {
          const replay = {
            ok: true,
            userId,
            wallet: snapshotWallet(user.wallet),
            order: iapOrders[transactionId],
            idempotent: true,
          };
          saveIdempotency(db, 'wallet_iap_verify', idemKey, replay);
          return replay;
        }

        const credit = resolveIapCredit(req.body || {});
        if (credit.kind === 'membership') {
          applyMembership(user.wallet, credit.tier, credit.days);
        }
        user.wallet.sparks = Number(user.wallet.sparks || 0) + Number(credit.sparks || 0);
        bumpWalletVersion(user.wallet);

        const order = {
          id: transactionId,
          status: 'verified',
          productId: String(req.body?.productId || ''),
          productType: String(req.body?.productType || ''),
          creditedSparks: Number(credit.sparks || 0),
          membershipTier: credit.kind === 'membership' ? credit.tier : null,
          verifiedAt: now(),
          source: 'ios_iap',
        };
        iapOrders[transactionId] = order;

        const response = {
          ok: true,
          userId,
          wallet: snapshotWallet(user.wallet),
          order,
          idempotent: false,
        };
        saveIdempotency(db, 'wallet_iap_verify', idemKey, response);
        return response;
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  // 支持服务端测试/运营修正库存，不对外展示。
  router.post('/wallet/inventory/grant', async (req, res) => {
    try {
      const userId = resolveUserId(req, ctx.sanitizeSegment);
      const stickerId = ctx.sanitizeSegment(req.body?.stickerId);
      const amount = Number(req.body?.amount || 1);
      if (!stickerId) throw new Error('stickerId is required');
      if (!Number.isFinite(amount) || amount <= 0) throw new Error('amount must be > 0');

      const wallet = await ctx.repository.write((db) => {
        const user = ensureUserRecord(db, userId);
        user.wallet.inventory[stickerId] =
          Number(user.wallet.inventory[stickerId] || 0) + Math.floor(amount);
        bumpInventoryVersion(user.wallet);
        bumpWalletVersion(user.wallet);
        return snapshotWallet(user.wallet);
      });

      res.json({ ok: true, userId, wallet });
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  app.use('/api/mobile', router);
}
