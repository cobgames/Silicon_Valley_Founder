// admin-api/modules/auth/tokenService.ts — depth: src/apps/admin-api/modules/auth

import crypto from 'node:crypto';
import { makeId, now } from '../dataStore.js';

const ACCESS_TOKEN_TTL_SEC = Math.max(300, Number(process.env.AUTH_ACCESS_TTL_SEC || 3600));
const REFRESH_TOKEN_TTL_SEC = Math.max(
  3600,
  Number(process.env.AUTH_REFRESH_TTL_SEC || 30 * 24 * 3600),
);
const ACCESS_SECRET = String(process.env.AUTH_ACCESS_SECRET || 'dev_access_secret_change_me');
const REFRESH_SECRET = String(process.env.AUTH_REFRESH_SECRET || 'dev_refresh_secret_change_me');

// ADR-0009 §8: in production, refuse to boot if the JWT secrets are still
// the dev defaults or shorter than 32 chars. Dev (NODE_ENV !== production)
// keeps tolerating the placeholders so first-run onboarding stays smooth.
const MIN_SECRET_LENGTH = 32;
const DEV_SECRET_PLACEHOLDERS = new Set([
  'dev_access_secret_change_me',
  'dev_refresh_secret_change_me',
]);

export function assertProductionSecretsHardened(): void {
  if (String(process.env.NODE_ENV || '').toLowerCase() !== 'production') return;
  const issues: string[] = [];
  if (DEV_SECRET_PLACEHOLDERS.has(ACCESS_SECRET) || ACCESS_SECRET.length < MIN_SECRET_LENGTH) {
    issues.push('AUTH_ACCESS_SECRET');
  }
  if (DEV_SECRET_PLACEHOLDERS.has(REFRESH_SECRET) || REFRESH_SECRET.length < MIN_SECRET_LENGTH) {
    issues.push('AUTH_REFRESH_SECRET');
  }
  if (issues.length > 0) {
    throw new Error(
      `[admin-api] refusing to boot in production with weak/dev secrets: ${issues.join(', ')} ` +
        `must be unique and ≥${MIN_SECRET_LENGTH} characters`,
    );
  }
}

export interface UserProfile {
  id: string;
  email: string | null;
  phone: string | null;
  displayName: string;
  provider: string;
  region: string;
  created_at: string;
  updated_at: string;
}

export interface AccessPayload {
  ver: number;
  kind: 'access';
  sub: string;
  sid: string;
  provider: string;
  region: string;
  displayName: string;
  phone: string | null;
  email: string | null;
  iat: number;
  exp: number;
}

export interface RefreshPayload {
  ver: number;
  kind: 'refresh';
  sub: string;
  sid: string;
  provider: string;
  region: string;
  rjti: string;
  iat: number;
  exp: number;
}

export interface SessionOutput {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  authProvider: string;
  region: string;
  user: UserProfile;
}

interface RepositoryLike {
  write<T>(fn: (db: any) => T | Promise<T>): Promise<T>;
}

interface CacheLike {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown, ttlSeconds?: number): Promise<boolean>;
  del(key: string): Promise<boolean>;
}

function toBase64Url(value: string | Buffer): string {
  return Buffer.from(value)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function fromBase64Url(value: string): string {
  const normalized = String(value || '')
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const pad = normalized.length % 4;
  const payload = pad ? normalized + '='.repeat(4 - pad) : normalized;
  return Buffer.from(payload, 'base64').toString('utf8');
}

function signPayload(payload: object, secret: string): string {
  const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = toBase64Url(JSON.stringify(payload));
  const data = `${header}.${body}`;
  const signature = crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${data}.${signature}`;
}

function verifySignedToken(token: string, secret: string): any {
  const raw = String(token || '').trim();
  if (!raw) throw new Error('missing token');
  const [header, body, signature] = raw.split('.');
  if (!header || !body || !signature) throw new Error('invalid token format');
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const signatureBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expected);
  if (
    signatureBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(signatureBuf, expectedBuf)
  ) {
    throw new Error('invalid token signature');
  }

  const payload = JSON.parse(fromBase64Url(body));
  const nowSec = Math.floor(now() / 1000);
  if (Number(payload.exp || 0) <= nowSec) {
    throw new Error('token expired');
  }
  return payload;
}

function normalizeUserProfile(profile: any = {}): UserProfile {
  const id = String(profile.id || profile.userId || '').trim();
  if (!id) throw new Error('userId is required');
  const timestamp = new Date().toISOString();
  return {
    id,
    email: profile.email ? String(profile.email) : null,
    phone: profile.phone ? String(profile.phone) : null,
    displayName: String(
      profile.displayName ||
        profile.username ||
        profile.phone ||
        profile.email ||
        `creator_${id.slice(0, 6)}`,
    ),
    provider: String(profile.provider || 'sms'),
    region: String(profile.region || 'cn'),
    created_at: String(profile.created_at || timestamp),
    updated_at: String(profile.updated_at || timestamp),
  };
}

function ensureAuthState(db: any): void {
  db.auth = db.auth && typeof db.auth === 'object' ? db.auth : {};
  db.auth.sessions =
    db.auth.sessions && typeof db.auth.sessions === 'object' ? db.auth.sessions : {};
  db.auth.auditLogs =
    db.auth.auditLogs && typeof db.auth.auditLogs === 'object' ? db.auth.auditLogs : {};
}

function createAccessPayload(args: {
  user: UserProfile;
  sessionId: string;
  region: string;
  provider: string;
}): AccessPayload {
  const { user, sessionId, region, provider } = args;
  const nowSec = Math.floor(now() / 1000);
  return {
    ver: 1,
    kind: 'access',
    sub: user.id,
    sid: sessionId,
    provider,
    region,
    displayName: user.displayName,
    phone: user.phone,
    email: user.email,
    iat: nowSec,
    exp: nowSec + ACCESS_TOKEN_TTL_SEC,
  };
}

function createRefreshPayload(args: {
  user: UserProfile;
  sessionId: string;
  region: string;
  provider: string;
  refreshJti: string;
}): RefreshPayload {
  const { user, sessionId, region, provider, refreshJti } = args;
  const nowSec = Math.floor(now() / 1000);
  return {
    ver: 1,
    kind: 'refresh',
    sub: user.id,
    sid: sessionId,
    provider,
    region,
    rjti: refreshJti,
    iat: nowSec,
    exp: nowSec + REFRESH_TOKEN_TTL_SEC,
  };
}

function toSessionOutput(args: {
  accessToken: string;
  refreshToken: string;
  accessPayload: AccessPayload;
  user: UserProfile;
  provider: string;
  region: string;
}): SessionOutput {
  const { accessToken, refreshToken, accessPayload, user, provider, region } = args;
  return {
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_at: Number(accessPayload.exp || 0),
    authProvider: provider,
    region,
    user,
  };
}

function blacklistKey(sessionId: string): string {
  return `session:blacklist:${sessionId}`;
}

export async function issueSessionTokens(args: {
  repository: RepositoryLike;
  cache: CacheLike;
  userProfile: any;
  provider?: string;
  region?: string;
  auditAction?: string;
}): Promise<{ session: SessionOutput }> {
  const { repository, cache, userProfile } = args;
  const provider = args.provider || 'sms';
  const region = args.region || 'cn';
  const auditAction = args.auditAction || 'login';
  const user = normalizeUserProfile({ ...userProfile, provider, region });
  const sessionId = makeId('sess');
  const refreshJti = makeId('rjti');
  const accessPayload = createAccessPayload({ user, sessionId, provider, region });
  const refreshPayload = createRefreshPayload({ user, sessionId, provider, region, refreshJti });
  const accessToken = signPayload(accessPayload, ACCESS_SECRET);
  const refreshToken = signPayload(refreshPayload, REFRESH_SECRET);

  await repository.write((db: any) => {
    ensureAuthState(db);
    db.auth.sessions[sessionId] = {
      id: sessionId,
      userId: user.id,
      provider,
      region,
      refreshJti,
      revoked: false,
      createdAt: now(),
      updatedAt: now(),
      expiresAt: Number(refreshPayload.exp) * 1000,
      user,
    };
    const auditId = makeId('audit');
    db.auth.auditLogs[auditId] = {
      id: auditId,
      action: auditAction,
      userId: user.id,
      provider,
      region,
      sessionId,
      createdAt: now(),
    };
  });

  await cache.del(blacklistKey(sessionId));

  return {
    session: toSessionOutput({ accessToken, refreshToken, accessPayload, user, provider, region }),
  };
}

export function verifyAccessToken(token: string): AccessPayload {
  const payload = verifySignedToken(token, ACCESS_SECRET);
  if (payload.kind !== 'access') {
    throw new Error('invalid access token kind');
  }
  return payload as AccessPayload;
}

export async function rotateSessionWithRefreshToken(args: {
  repository: RepositoryLike;
  refreshToken: string;
}): Promise<{ session: SessionOutput }> {
  const { repository, refreshToken } = args;
  const refreshPayload = verifySignedToken(refreshToken, REFRESH_SECRET);
  if (refreshPayload.kind !== 'refresh') {
    throw new Error('invalid refresh token kind');
  }

  const result = await repository.write((db: any) => {
    ensureAuthState(db);
    const session = db.auth.sessions[refreshPayload.sid];
    if (!session) throw new Error('session not found');
    if (session.revoked) throw new Error('session revoked');
    if (String(session.refreshJti) !== String(refreshPayload.rjti)) {
      throw new Error('refresh token rotated');
    }
    if (Number(session.expiresAt || 0) <= now()) {
      throw new Error('session expired');
    }

    const nextRefreshJti = makeId('rjti');
    const user = normalizeUserProfile(
      session.user || { id: session.userId, provider: session.provider, region: session.region },
    );
    const provider = String(session.provider || 'sms');
    const region = String(session.region || 'cn');
    const accessPayload = createAccessPayload({ user, sessionId: session.id, provider, region });
    const nextRefreshPayload = createRefreshPayload({
      user,
      sessionId: session.id,
      provider,
      region,
      refreshJti: nextRefreshJti,
    });

    session.refreshJti = nextRefreshJti;
    session.updatedAt = now();
    session.expiresAt = Number(nextRefreshPayload.exp) * 1000;
    session.user = user;

    const accessToken = signPayload(accessPayload, ACCESS_SECRET);
    const nextRefreshToken = signPayload(nextRefreshPayload, REFRESH_SECRET);

    return {
      session: toSessionOutput({
        accessToken,
        refreshToken: nextRefreshToken,
        accessPayload,
        user,
        provider,
        region,
      }),
    };
  });

  return result;
}

export async function revokeSession(args: {
  repository: RepositoryLike;
  cache: CacheLike;
  sessionId?: string;
  refreshToken?: string;
}): Promise<void> {
  const { repository, cache, refreshToken } = args;
  let targetSessionId = String(args.sessionId || '').trim();
  if (!targetSessionId && refreshToken) {
    const refreshPayload = verifySignedToken(refreshToken, REFRESH_SECRET);
    targetSessionId = String(refreshPayload.sid || '').trim();
  }
  if (!targetSessionId) return;

  await repository.write((db: any) => {
    ensureAuthState(db);
    const session = db.auth.sessions[targetSessionId];
    if (!session) return;
    session.revoked = true;
    session.updatedAt = now();

    const auditId = makeId('audit');
    db.auth.auditLogs[auditId] = {
      id: auditId,
      action: 'logout',
      userId: session.userId,
      provider: session.provider,
      region: session.region,
      sessionId: targetSessionId,
      createdAt: now(),
    };
  });

  await cache.set(blacklistKey(targetSessionId), '1', ACCESS_TOKEN_TTL_SEC);
}

export async function isSessionRevoked(cache: CacheLike, sessionId: string): Promise<boolean> {
  if (!sessionId) return false;
  const flag = await cache.get(blacklistKey(sessionId));
  return Boolean(flag);
}
