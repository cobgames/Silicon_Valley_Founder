// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
import crypto from 'node:crypto';
import { now } from '../../dataStore.js';

function normalizeRegion(input) {
  const value = String(input || 'cn')
    .trim()
    .toLowerCase();
  return value === 'global' ? 'global' : 'cn';
}

function normalizeProvider(input) {
  const value = String(input || '')
    .trim()
    .toLowerCase();
  if (!value) throw new Error('provider is required');
  return value;
}

function normalizeProviderUserId(input) {
  const value = String(input || '').trim();
  if (!value) throw new Error('providerUserId is required');
  return value;
}

function normalizePhone(input) {
  const value = String(input || '')
    .trim()
    .replace(/\s+/g, '');
  if (!value) return '';
  if (!/^\+?[0-9]{8,18}$/.test(value)) return '';
  return value;
}

function identityKey(provider, providerUserId) {
  return `${normalizeProvider(provider)}:${normalizeProviderUserId(providerUserId)}`;
}

function ensureAuthState(db) {
  db.auth = db.auth && typeof db.auth === 'object' ? db.auth : {};
  db.auth.identities =
    db.auth.identities && typeof db.auth.identities === 'object' ? db.auth.identities : {};
  db.auth.phoneIndex =
    db.auth.phoneIndex && typeof db.auth.phoneIndex === 'object' ? db.auth.phoneIndex : {};
  db.auth.auditLogs =
    db.auth.auditLogs && typeof db.auth.auditLogs === 'object' ? db.auth.auditLogs : {};
  db.users = db.users && typeof db.users === 'object' ? db.users : {};
}

function stableUserId(region, provider, providerUserId, fallback = '') {
  const seed = `${region}:${provider}:${providerUserId || fallback || String(now())}`;
  const suffix = crypto.createHash('sha256').update(seed).digest('hex').slice(0, 16);
  return `${region}_${provider}_${suffix}`;
}

export function resolveUserIdByIdentity(db, provider, providerUserId) {
  ensureAuthState(db);
  const key = identityKey(provider, providerUserId);
  const mapped = db.auth.identities[key];
  return mapped ? String(mapped) : '';
}

export function resolveUserIdByPhone(db, phone) {
  ensureAuthState(db);
  const normalized = normalizePhone(phone);
  if (!normalized) return '';
  const mapped = db.auth.phoneIndex[normalized];
  return mapped ? String(mapped) : '';
}

export function bindIdentity(db, provider, providerUserId, userId) {
  ensureAuthState(db);
  const key = identityKey(provider, providerUserId);
  db.auth.identities[key] = String(userId);
}

export function bindPhone(db, phone, userId) {
  ensureAuthState(db);
  const normalized = normalizePhone(phone);
  if (!normalized) return '';
  db.auth.phoneIndex[normalized] = String(userId);
  return normalized;
}

export function resolveOrCreateUser(db, options = {}) {
  ensureAuthState(db);
  const provider = normalizeProvider(options.provider);
  const region = normalizeRegion(options.region);
  const providerUserId = options.providerUserId
    ? normalizeProviderUserId(options.providerUserId)
    : '';
  const preferredUserId = String(options.preferredUserId || '').trim();
  const phone = normalizePhone(options.phone);
  const email = options.email ? String(options.email).trim().toLowerCase() : '';
  const displayName = String(options.displayName || '').trim();
  const preferPhoneMatch = Boolean(options.preferPhoneMatch);

  let userId = '';
  if (preferPhoneMatch && phone) {
    userId = resolveUserIdByPhone(db, phone);
  }
  if (!userId && providerUserId) {
    userId = resolveUserIdByIdentity(db, provider, providerUserId);
  }
  if (!userId && !preferPhoneMatch && phone) {
    userId = resolveUserIdByPhone(db, phone);
  }
  if (!userId && preferredUserId) {
    userId = preferredUserId;
  }
  if (!userId) {
    userId = stableUserId(region, provider, providerUserId, phone || email);
  }

  const existing = db.users[userId] || {};
  const createdAt = existing.createdAt || now();
  const updatedAt = now();
  const nextProfile = {
    ...existing,
    userId,
    displayName:
      displayName ||
      existing.displayName ||
      (phone ? `用户${phone.slice(-4)}` : `creator_${userId.slice(-6)}`),
    phone: phone || existing.phone || null,
    email: email || existing.email || null,
    provider: String(existing.provider || provider),
    region: String(existing.region || region),
    createdAt,
    updatedAt,
    ...(options.extra && typeof options.extra === 'object' ? options.extra : {}),
  };
  db.users[userId] = nextProfile;

  if (providerUserId) {
    bindIdentity(db, provider, providerUserId, userId);
  }
  if (phone) {
    bindPhone(db, phone, userId);
  }

  return {
    userId,
    profile: nextProfile,
  };
}
