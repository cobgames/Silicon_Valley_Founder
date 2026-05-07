// admin-api/modules/auth/providers/appleProvider.ts — depth: src/apps/admin-api/modules/auth/providers

import { makeId, now } from '../../dataStore.js';
import { resolveOrCreateUser } from './identityLinker.js';
import type { Repository } from '../../repository/index.js';
import type { ProviderUser } from './types.js';

interface VerifyArgs {
  repository: Repository;
  identityToken?: unknown;
  authorizationCode?: unknown;
}

interface AppleJwtPayload {
  sub?: string;
  email?: string;
  [key: string]: unknown;
}

function decodeJwtPayload(token: unknown): AppleJwtPayload | null {
  const raw = String(token || '').trim();
  const [, payload] = raw.split('.');
  if (!payload) return null;
  try {
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4;
    const body = pad ? `${normalized}${'='.repeat(4 - pad)}` : normalized;
    return JSON.parse(Buffer.from(body, 'base64').toString('utf8')) as AppleJwtPayload;
  } catch {
    return null;
  }
}

function ensureAuthState(db: any): void {
  db.auth = db.auth && typeof db.auth === 'object' ? db.auth : {};
  db.auth.auditLogs =
    db.auth.auditLogs && typeof db.auth.auditLogs === 'object' ? db.auth.auditLogs : {};
}

export async function verifyAppleIdentity({
  repository,
  identityToken,
  authorizationCode,
}: VerifyArgs): Promise<ProviderUser> {
  const token = String(identityToken || '').trim();
  if (!token) throw new Error('identityToken is required');

  const payload = decodeJwtPayload(token) || {};
  const appleSub = String(payload.sub || authorizationCode || `apple_${Date.now()}`);
  const email = payload.email ? String(payload.email) : null;
  const user = await repository.write((db: any) => {
    ensureAuthState(db);
    const resolved = resolveOrCreateUser(db, {
      provider: 'apple',
      providerUserId: appleSub,
      region: 'cn',
      preferredUserId: `cn_${appleSub}`,
      email: email || undefined,
      displayName: email ? email.split('@')[0] : `Apple用户${appleSub.slice(-4)}`,
      extra: {
        appleSub,
      },
    });

    const auditId = makeId('audit');
    db.auth.auditLogs[auditId] = {
      id: auditId,
      action: 'apple_verify',
      userId: resolved.userId,
      appleSub,
      createdAt: now(),
    };

    return {
      id: resolved.userId,
      email: resolved.profile.email || null,
      phone: resolved.profile.phone || null,
      displayName: resolved.profile.displayName,
      provider: 'apple',
      region: 'cn',
      created_at: new Date(resolved.profile.createdAt || now()).toISOString(),
      updated_at: new Date(resolved.profile.updatedAt || now()).toISOString(),
    };
  });

  return user;
}
