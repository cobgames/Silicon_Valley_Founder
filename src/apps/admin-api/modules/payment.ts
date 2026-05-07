// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
import express from 'express';
import {
  bumpWalletVersion,
  consumeIdempotency,
  ensureUserRecord,
  makeId,
  now,
  saveIdempotency,
  snapshotWallet,
} from './dataStore.js';
import { MEMBERSHIP_MONTHLY_SPARKS, SPARK_PACKS } from './constants.js';
import { idempotencyKey, resolveUserId, sendBadRequest } from './routeHelpers.js';

const DAY_MS = 24 * 60 * 60 * 1000;

function normalizeOrderRequest(body = {}) {
  const productType = String(body.productType || 'sparks')
    .trim()
    .toLowerCase();
  const channel = String(body.channel || 'wechat')
    .trim()
    .toLowerCase();

  if (productType === 'membership') {
    const tierInput = String(body.tier || 'resident')
      .trim()
      .toLowerCase();
    const tier =
      tierInput === 'architect' ? 'architect' : tierInput === 'wanderer' ? 'wanderer' : 'resident';
    const defaultAmount = tier === 'architect' ? 68 : tier === 'resident' ? 30 : 12;
    const amountRmb = Number(body.amountRmb || defaultAmount);
    return {
      productType,
      channel,
      tier,
      amountRmb,
      sparks: Number(MEMBERSHIP_MONTHLY_SPARKS[tier] || 0),
      days: Number(body.days || 30),
      productId: String(body.productId || `membership_${tier}_monthly`),
    };
  }

  const productId = String(body.productId || '').trim();
  const known = productId && SPARK_PACKS[productId] ? SPARK_PACKS[productId] : null;
  const sparks = known ? known.sparks : Number(body.sparks || 0);
  const amountRmb = known ? known.amountRmb : Number(body.amountRmb || 0);
  return {
    productType: 'sparks',
    channel,
    tier: null,
    amountRmb: Number.isFinite(amountRmb) ? amountRmb : 0,
    sparks: Number.isFinite(sparks) ? Math.max(0, Math.floor(sparks)) : 0,
    days: 0,
    productId: productId || `sparks_custom_${Math.max(0, Math.floor(sparks))}`,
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

export function registerPaymentRoutes(app, ctx) {
  const router = express.Router();

  router.post('/wallet/pay/create', async (req, res) => {
    try {
      const userId = resolveUserId(req, ctx.sanitizeSegment);
      const request = normalizeOrderRequest(req.body || {});
      if (request.amountRmb <= 0) throw new Error('amountRmb must be > 0');

      const payload = await ctx.repository.write((db) => {
        const user = ensureUserRecord(db, userId);
        db.payments.orders = db.payments.orders || {};

        const orderId = makeId('pay');
        const order = {
          id: orderId,
          userId,
          productId: request.productId,
          productType: request.productType,
          tier: request.tier,
          sparks: request.sparks,
          days: request.days,
          amountRmb: request.amountRmb,
          channel: request.channel,
          status: 'pending',
          createdAt: now(),
          updatedAt: now(),
          paidAt: null,
          appliedAt: null,
        };
        db.payments.orders[orderId] = order;

        return {
          ok: true,
          userId,
          order,
          wallet: snapshotWallet(user.wallet),
          payment: {
            payUrl: `https://pay.local/${request.channel}/${orderId}`,
            qrCode: `PAY_${request.channel.toUpperCase()}_${orderId}`,
          },
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/wallet/pay/notify', async (req, res) => {
    try {
      const requestedUserId = resolveUserId(req, ctx.sanitizeSegment);
      const orderId = ctx.sanitizeSegment(req.body?.orderId);
      const status = String(req.body?.status || 'paid')
        .trim()
        .toLowerCase();
      if (!orderId) throw new Error('orderId is required');
      const idemKey = idempotencyKey(req, ctx.sanitizeSegment) || `${orderId}_${status}`;

      const payload = await ctx.repository.write((db) => {
        const idemHit = consumeIdempotency(db, 'wallet_pay_notify', idemKey);
        if (idemHit) return idemHit;

        db.payments.orders = db.payments.orders || {};
        const order = db.payments.orders[orderId];
        if (!order) throw new Error('order not found');
        const userId = requestedUserId === 'guest_user' ? order.userId : requestedUserId;
        if (order.userId !== userId) throw new Error('order user mismatch');

        const user = ensureUserRecord(db, userId);

        if (status !== 'paid') {
          order.status = status;
          order.updatedAt = now();
          const failedResponse = {
            ok: true,
            userId,
            order,
            wallet: snapshotWallet(user.wallet),
          };
          saveIdempotency(db, 'wallet_pay_notify', idemKey, failedResponse);
          return failedResponse;
        }

        if (order.appliedAt) {
          const replay = {
            ok: true,
            userId,
            order,
            wallet: snapshotWallet(user.wallet),
            idempotent: true,
          };
          saveIdempotency(db, 'wallet_pay_notify', idemKey, replay);
          return replay;
        }

        order.status = 'paid';
        order.paidAt = now();

        if (order.productType === 'membership') {
          applyMembership(user.wallet, order.tier || 'resident', order.days || 30);
        }
        user.wallet.sparks = Number(user.wallet.sparks || 0) + Number(order.sparks || 0);
        bumpWalletVersion(user.wallet);

        order.appliedAt = now();
        order.updatedAt = now();

        const response = {
          ok: true,
          userId,
          order,
          wallet: snapshotWallet(user.wallet),
          idempotent: false,
        };
        saveIdempotency(db, 'wallet_pay_notify', idemKey, response);
        return response;
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  app.use('/api/web', router);
}
