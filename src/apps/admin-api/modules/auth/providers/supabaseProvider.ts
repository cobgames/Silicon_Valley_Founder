// admin-api/modules/auth/providers/supabaseProvider.ts — depth: src/apps/admin-api/modules/auth/providers

import { makeId, now } from '../../dataStore.js';
import type { Repository } from '../../repository/index.js';
import type { ProviderUser } from './types.js';

interface ExchangeArgs {
  repository: Repository;
  accessToken?: unknown;
}

interface SupabaseJwtPayload {
  sub?: string;
  email?: string;
  [key: string]: unknown;
}

function decodeJwtPayload(token: unknown): SupabaseJwtPayload | null {
  const raw = String(token || '').trim();
  const [, payload] = raw.split('.');
  if (!payload) return null;
  try {
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4;
    const body = pad ? `${normalized}${'='.repeat(4 - pad)}` : normalized;
    return JSON.parse(Buffer.from(body, 'base64').toString('utf8')) as SupabaseJwtPayload;
  } catch {
    return null;
  }
}

function ensureAuthState(db: any): void {
  db.auth = db.auth && typeof db.auth === 'object' ? db.auth : {};
  db.auth.auditLogs =
    db.auth.auditLogs && typeof db.auth.auditLogs === 'object' ? db.auth.auditLogs : {};
}

export async function exchangeSupabaseIdentity({
  repository,
  accessToken,
}: ExchangeArgs): Promise<ProviderUser> {
  const token = String(accessToken || '').trim();
  if (!token) throw new Error('accessToken is required');

  const payload = decodeJwtPayload(token) || {};
  const sub = String(payload.sub || '').trim();
  if (!sub) throw new Error('invalid supabase token');
  const email = payload.email ? String(payload.email) : null;
  const userId = `global_${sub}`;

  const user = await repository.write((db: any) => {
    ensureAuthState(db);
    db.users = db.users && typeof db.users === 'object' ? db.users : {};
    const existing = db.users[userId] || {};
    const profile = {
      ...existing,
      userId,
      displayName:
        existing.displayName || (email ? email.split('@')[0] : `global_${sub.slice(0, 6)}`),
      phone: existing.phone || null,
      email: email || existing.email || null,
      provider: 'supabase',
      region: 'global',
      supabaseSub: sub,
      createdAt: existing.createdAt || now(),
      updatedAt: now(),
    };
    db.users[userId] = profile;

    const auditId = makeId('audit');
    db.auth.auditLogs[auditId] = {
      id: auditId,
      action: 'supabase_exchange',
      userId,
      supabaseSub: sub,
      createdAt: now(),
    };

    return {
      id: userId,
      email: profile.email || null,
      phone: profile.phone || null,
      displayName: profile.displayName,
      provider: 'supabase',
      region: 'global',
      created_at: new Date(profile.createdAt).toISOString(),
      updated_at: new Date(profile.updatedAt).toISOString(),
    };
  });

  return user;
}
