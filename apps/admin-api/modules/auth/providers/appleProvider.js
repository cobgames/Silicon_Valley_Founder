import { makeId, now } from '../../dataStore.js';

function decodeJwtPayload(token) {
  const raw = String(token || '').trim();
  const [, payload] = raw.split('.');
  if (!payload) return null;
  try {
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4;
    const body = pad ? `${normalized}${'='.repeat(4 - pad)}` : normalized;
    return JSON.parse(Buffer.from(body, 'base64').toString('utf8'));
  } catch {
    return null;
  }
}

function ensureAuthState(db) {
  db.auth = db.auth && typeof db.auth === 'object' ? db.auth : {};
  db.auth.auditLogs = db.auth.auditLogs && typeof db.auth.auditLogs === 'object' ? db.auth.auditLogs : {};
}

export async function verifyAppleIdentity({ repository, identityToken, authorizationCode }) {
  const token = String(identityToken || '').trim();
  if (!token) throw new Error('identityToken is required');

  const payload = decodeJwtPayload(token) || {};
  const appleSub = String(payload.sub || authorizationCode || `apple_${Date.now()}`);
  const email = payload.email ? String(payload.email) : null;
  const userId = `cn_${appleSub}`;

  const user = await repository.write((db) => {
    ensureAuthState(db);
    db.users = db.users && typeof db.users === 'object' ? db.users : {};
    const existing = db.users[userId] || {};
    const profile = {
      ...existing,
      userId,
      displayName: existing.displayName || (email ? email.split('@')[0] : `Apple用户${appleSub.slice(-4)}`),
      phone: existing.phone || null,
      email: email || existing.email || null,
      provider: 'apple',
      region: 'cn',
      appleSub,
      createdAt: existing.createdAt || now(),
      updatedAt: now(),
    };
    db.users[userId] = profile;

    const auditId = makeId('audit');
    db.auth.auditLogs[auditId] = {
      id: auditId,
      action: 'apple_verify',
      userId,
      appleSub,
      createdAt: now(),
    };

    return {
      id: userId,
      email: profile.email || undefined,
      displayName: profile.displayName,
      provider: 'apple',
      region: 'cn',
      created_at: new Date(profile.createdAt).toISOString(),
      updated_at: new Date(profile.updatedAt).toISOString(),
    };
  });

  return user;
}
