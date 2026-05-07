// admin-api/modules/payment.ts — depth: src/apps/admin-api/modules

import express, { type Express, type Request, type Response } from 'express';
import {
  bumpWalletVersion,
  consumeIdempotency,
  ensureUserRecord,
  makeId,
  now,
  saveIdempotency,
  snapshotWallet,
  type Wallet,
} from './dataStore.js';
import { MEMBERSHIP_MONTHLY_SPARKS, SPARK_PACKS } from './constants.js';

type MembershipTier = keyof typeof MEMBERSHIP_MONTHLY_SPARKS;
import {
  idempotencyKey,
  resolveUserId,
  sendBadRequest,
  type AuthedRequest,
  type SanitizeSegment,
} from './routeHelpers.js';
import type { Repository } from './repository/index.js';

const DAY_MS = 24 * 60 * 60 * 1000;

interface PaymentRouteContext {
  sanitizeSegment: SanitizeSegment;
  repository: Repository;
}

interface OrderRequestBody {
  productType?: string;
  channel?: string;
  tier?: string;
  amountRmb?: number;
  sparks?: number;
  days?: number;
  productId?: string;
}

interface NormalizedOrder {
  productType: 'sparks' | 'membership';
  channel: string;
  tier: MembershipTier | null;
  amountRmb: number;
  sparks: number;
  days: number;
  productId: string;
}

function normalizeMembershipTier(input: unknown): MembershipTier {
  const tierInput = String(input || 'resident')
    .trim()
    .toLowerCase();
  if (tierInput === 'architect') return 'architect';
  if (tierInput === 'wanderer') return 'wanderer';
  return 'resident';
}

function normalizeOrderRequest(body: OrderRequestBody = {}): NormalizedOrder {
  const productType = String(body.productType || 'sparks')
    .trim()
    .toLowerCase();
  const channel = String(body.channel || 'wechat')
    .trim()
    .toLowerCase();

  if (productType === 'membership') {
    const tier = normalizeMembershipTier(body.tier);
    const defaultAmount = tier === 'architect' ? 68 : tier === 'resident' ? 30 : 12;
    const amountRmb = Number(body.amountRmb || defaultAmount);
    return {
      productType: 'membership',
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

function applyMembership(wallet: Wallet, tier: MembershipTier, days: number): void {
  const addMs = Math.max(1, Number(days || 30)) * DAY_MS;
  const baseTs = Number(wallet.membershipExpiresAt || 0);
  const nowTs = now();
  const startAt = baseTs > nowTs ? baseTs : nowTs;
  wallet.membership = tier;
  wallet.membershipExpiresAt = startAt + addMs;
}

export function registerPaymentRoutes(app: Express, ctx: PaymentRouteContext): void {
  const router = express.Router();

  router.post('/wallet/pay/create', async (req: Request, res: Response) => {
    try {
      const userId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      const request = normalizeOrderRequest((req.body || {}) as OrderRequestBody);
      if (request.amountRmb <= 0) throw new Error('amountRmb must be > 0');

      const payload = await ctx.repository.write((db: any) => {
        const user = ensureUserRecord(db, userId);
        db.payments = db.payments || {};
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
          status: 'pending' as const,
          createdAt: now(),
          updatedAt: now(),
          paidAt: null as number | null,
          appliedAt: null as number | null,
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

  router.post('/wallet/pay/notify', async (req: Request, res: Response) => {
    try {
      const requestedUserId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      const body = (req.body || {}) as { orderId?: string; status?: string };
      const orderId = ctx.sanitizeSegment(body.orderId);
      const status = String(body.status || 'paid')
        .trim()
        .toLowerCase();
      if (!orderId) throw new Error('orderId is required');
      const idemKey = idempotencyKey(req, ctx.sanitizeSegment) || `${orderId}_${status}`;

      const payload = await ctx.repository.write((db: any) => {
        const idemHit = consumeIdempotency(db, 'wallet_pay_notify', idemKey);
        if (idemHit) return idemHit;

        db.payments = db.payments || {};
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
          applyMembership(
            user.wallet,
            (order.tier as MembershipTier) || 'resident',
            order.days || 30,
          );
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
