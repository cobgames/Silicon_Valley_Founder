// admin-api/modules/routeHelpers.ts — depth: src/apps/admin-api/modules

import type { Request, Response } from 'express';

export interface AuthContext {
  userId: string;
  region: string;
  provider: string;
  sessionId: string;
  isGuest: boolean;
}

/**
 * Request augmented with our auth middleware fields.
 * Express's default Request lacks these; this type is the contract.
 */
export interface AuthedRequest extends Request {
  auth?: {
    userId?: string;
    region?: string;
    provider?: string;
    sessionId?: string;
    isGuest?: boolean;
  };
}

export type SanitizeSegment = (raw: unknown) => string;

export function resolveUserId(req: AuthedRequest, sanitizeSegment: SanitizeSegment): string {
  const authUserId = req.auth?.userId;
  if (authUserId) {
    const safeFromAuth = sanitizeSegment(authUserId);
    if (safeFromAuth) return safeFromAuth;
  }

  const allowLegacy = String(process.env.AUTH_ALLOW_X_USER_ID_FALLBACK || '').trim() === 'true';
  if (!allowLegacy) {
    return 'guest_user';
  }

  const headerUserId = req.headers['x-user-id'];
  const queryUserId = (req.query as Record<string, unknown> | undefined)?.userId;
  const bodyUserId = (req.body as Record<string, unknown> | undefined)?.userId;
  const raw = Array.isArray(headerUserId)
    ? headerUserId[0]
    : headerUserId || queryUserId || bodyUserId || 'guest_user';
  const safe = sanitizeSegment(raw);
  return safe || 'guest_user';
}

export function resolveAuthContext(
  req: AuthedRequest,
  sanitizeSegment: SanitizeSegment,
): AuthContext {
  return {
    userId: resolveUserId(req, sanitizeSegment),
    region: String(req.auth?.region || 'global'),
    provider: String(req.auth?.provider || 'guest'),
    sessionId: String(req.auth?.sessionId || ''),
    isGuest: Boolean(req.auth?.isGuest || resolveUserId(req, sanitizeSegment) === 'guest_user'),
  };
}

export function resolveLocale(req: Request): 'en-US' | 'zh-CN' {
  const headerLang = req.headers['x-lang'];
  const queryLang = (req.query as Record<string, unknown> | undefined)?.lang;
  const bodyLang = (req.body as Record<string, unknown> | undefined)?.locale;
  const raw = Array.isArray(headerLang)
    ? headerLang[0]
    : headerLang || queryLang || bodyLang || 'zh-CN';
  const value = String(raw || '')
    .trim()
    .toLowerCase();
  if (value.startsWith('en')) return 'en-US';
  return 'zh-CN';
}

export function idempotencyKey(req: Request, sanitizeSegment: SanitizeSegment): string {
  const headerKey = req.headers['idempotency-key'];
  const bodyKey = (req.body as Record<string, unknown> | undefined)?.idempotencyKey;
  const raw = Array.isArray(headerKey) ? headerKey[0] : headerKey || bodyKey || '';
  return sanitizeSegment(raw);
}

export function sendBadRequest(res: Response, error: unknown): void {
  res.status(400).json({
    ok: false,
    error: error instanceof Error ? error.message : String(error),
  });
}
