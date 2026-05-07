// admin-api/modules/auth/providers/emailPasswordProvider.ts — depth: src/apps/admin-api/modules/auth/providers

import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { makeId, now } from '../../dataStore.js';
import { resolveOrCreateUser } from './identityLinker.js';
import type { CacheClient } from '../../cache/redisClient.js';
import type { Repository } from '../../repository/index.js';
import type { IdentityProfile, ProviderUser } from './types.js';

const scryptAsync = promisify(crypto.scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;

const EMAIL_SIGNIN_LIMIT_SEC = Math.max(5, Number(process.env.AUTH_EMAIL_SIGNIN_INTERVAL_SEC || 5));
const EMAIL_SIGNUP_LIMIT_SEC = Math.max(
  10,
  Number(process.env.AUTH_EMAIL_SIGNUP_INTERVAL_SEC || 30),
);
const PASSWORD_MIN_LENGTH = Math.max(8, Number(process.env.AUTH_EMAIL_PASSWORD_MIN_LENGTH || 8));

interface SignupArgs {
  repository: Repository;
  cache: CacheClient;
  email?: unknown;
  password?: unknown;
  clientIp?: unknown;
}

interface SigninArgs {
  repository: Repository;
  cache: CacheClient;
  email?: unknown;
  password?: unknown;
}

function normalizeEmail(input: unknown): string {
  const email = String(input || '')
    .trim()
    .toLowerCase();
  if (!email) throw new Error('email is required');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('invalid email format');
  }
  return email;
}

function normalizePassword(input: unknown): string {
  const password = String(input || '');
  if (password.length < PASSWORD_MIN_LENGTH) {
    throw new Error(`password must be at least ${PASSWORD_MIN_LENGTH} characters`);
  }
  return password;
}

function hashEmailForId(email: string): string {
  return crypto.createHash('sha256').update(email).digest('hex').slice(0, 24);
}

function cacheSafeEmail(email: string): string {
  return Buffer.from(String(email || '')).toString('base64url');
}

function ensureAuthState(db: any): void {
  db.auth = db.auth && typeof db.auth === 'object' ? db.auth : {};
  db.auth.auditLogs =
    db.auth.auditLogs && typeof db.auth.auditLogs === 'object' ? db.auth.auditLogs : {};
  db.auth.emailAccounts =
    db.auth.emailAccounts && typeof db.auth.emailAccounts === 'object' ? db.auth.emailAccounts : {};
  db.users = db.users && typeof db.users === 'object' ? db.users : {};
}

async function hashPassword(password: string, saltHex: string): Promise<string> {
  const salt = Buffer.from(saltHex, 'hex');
  const derived = await scryptAsync(password, salt, 64);
  return Buffer.from(derived).toString('hex');
}

async function assertSignupRate(cache: CacheClient, clientIp: unknown): Promise<void> {
  const ip =
    String(clientIp || 'unknown')
      .trim()
      .toLowerCase() || 'unknown';
  const key = `auth:email:signup:${ip}`;
  const existed = await cache.get(key);
  if (existed) {
    throw new Error('email signup too frequent, try again later');
  }
  await cache.set(key, String(now()), EMAIL_SIGNUP_LIMIT_SEC);
}

async function assertSigninRate(cache: CacheClient, email: string): Promise<void> {
  const key = `auth:email:signin:${cacheSafeEmail(email)}`;
  const existed = await cache.get(key);
  if (existed) {
    throw new Error('email signin too frequent, try again later');
  }
  await cache.set(key, String(now()), EMAIL_SIGNIN_LIMIT_SEC);
}

function toUserShape(profile: IdentityProfile): ProviderUser {
  return {
    id: profile.userId,
    email: profile.email || null,
    phone: profile.phone || null,
    displayName: profile.displayName,
    provider: profile.provider || 'email_test',
    region: profile.region || 'cn',
    created_at: new Date(profile.createdAt || now()).toISOString(),
    updated_at: new Date(profile.updatedAt || now()).toISOString(),
  };
}

export async function signupWithEmailPassword({
  repository,
  cache,
  email,
  password,
  clientIp,
}: SignupArgs): Promise<ProviderUser> {
  const normalizedEmail = normalizeEmail(email);
  const normalizedPassword = normalizePassword(password);

  await assertSignupRate(cache, clientIp);

  const user = await repository.write(async (db: any) => {
    ensureAuthState(db);
    if (db.auth.emailAccounts[normalizedEmail]) {
      throw new Error('email already exists');
    }

    const userId = `cn_email_${hashEmailForId(normalizedEmail)}`;
    const saltHex = crypto.randomBytes(16).toString('hex');
    const passwordHash = await hashPassword(normalizedPassword, saltHex);

    const createdAt = now();
    db.auth.emailAccounts[normalizedEmail] = {
      email: normalizedEmail,
      userId,
      salt: saltHex,
      passwordHash,
      createdAt,
      updatedAt: createdAt,
    };

    const resolved = resolveOrCreateUser(db, {
      provider: 'email_test',
      providerUserId: normalizedEmail,
      region: 'cn',
      preferredUserId: userId,
      email: normalizedEmail,
      displayName: normalizedEmail.split('@')[0],
    });

    const auditId = makeId('audit');
    db.auth.auditLogs[auditId] = {
      id: auditId,
      action: 'email_test_signup',
      userId: resolved.userId,
      provider: 'email_test',
      region: 'cn',
      payload: { email: normalizedEmail },
      createdAt,
    };

    return toUserShape(resolved.profile);
  });

  return user;
}

export async function signinWithEmailPassword({
  repository,
  cache,
  email,
  password,
}: SigninArgs): Promise<ProviderUser> {
  const normalizedEmail = normalizeEmail(email);
  const normalizedPassword = normalizePassword(password);

  await assertSigninRate(cache, normalizedEmail);

  const user = await repository.write(async (db: any) => {
    ensureAuthState(db);

    const account = db.auth.emailAccounts[normalizedEmail];
    if (!account) {
      throw new Error('invalid email or password');
    }

    const expectedHash = await hashPassword(normalizedPassword, String(account.salt || ''));
    const expectedBuffer = Buffer.from(String(account.passwordHash || ''), 'hex');
    const actualBuffer = Buffer.from(expectedHash, 'hex');
    if (
      expectedBuffer.length !== actualBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, actualBuffer)
    ) {
      throw new Error('invalid email or password');
    }

    const userId = String(account.userId || '').trim();
    if (!userId) {
      throw new Error('account data corrupted');
    }

    const resolved = resolveOrCreateUser(db, {
      provider: 'email_test',
      providerUserId: normalizedEmail,
      region: 'cn',
      preferredUserId: userId,
      email: normalizedEmail,
      displayName: normalizedEmail.split('@')[0],
    });

    account.updatedAt = now();

    const auditId = makeId('audit');
    db.auth.auditLogs[auditId] = {
      id: auditId,
      action: 'email_test_signin',
      userId: resolved.userId,
      provider: 'email_test',
      region: 'cn',
      payload: { email: normalizedEmail },
      createdAt: now(),
    };

    return toUserShape(resolved.profile);
  });

  return user;
}
