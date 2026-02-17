import fs from 'node:fs/promises';
import path from 'node:path';

const STORE_FILE = path.join('content', 'runtime', 'mobile-launch-db.json');

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function nowTs() {
  return Date.now();
}

function defaultWallet() {
  return {
    sparks: 100,
    membership: 'none',
    membershipExpiresAt: null,
    walletVersion: 1,
    freeQuota: {
      storyPack: 1,
      previewImages: 2,
    },
    inventory: {},
    inventoryVersion: 1,
    lastDailyGacha: 0,
  };
}

function defaultUser(userId) {
  return {
    userId,
    createdAt: nowTs(),
    updatedAt: nowTs(),
    wallet: defaultWallet(),
  };
}

function defaultDb() {
  return {
    schemaVersion: '1.0',
    users: {},
    drafts: {},
    posts: {},
    interactions: {
      echoes: {},
      gifts: {},
    },
    payments: {
      orders: {},
    },
    iap: {
      orders: {},
    },
    idempotency: {},
  };
}

let cache = null;
let cacheFilePath = '';

function getStoreFilePath(repoRoot) {
  return path.join(repoRoot, STORE_FILE);
}

async function ensureLoaded(repoRoot) {
  const filePath = getStoreFilePath(repoRoot);
  if (cache && cacheFilePath === filePath) {
    return;
  }

  cacheFilePath = filePath;
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    cache = {
      ...defaultDb(),
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
    };
  } catch {
    cache = defaultDb();
  }
}

async function persist(repoRoot) {
  if (!cache) return;
  const filePath = getStoreFilePath(repoRoot);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, `${JSON.stringify(cache, null, 2)}\n`, 'utf8');
}

export async function readDb(repoRoot) {
  await ensureLoaded(repoRoot);
  return deepClone(cache);
}

export async function mutateDb(repoRoot, mutator) {
  await ensureLoaded(repoRoot);
  const working = cache;
  const result = await mutator(working);
  await persist(repoRoot);
  return result;
}

export function ensureUserRecord(db, userId) {
  const id = String(userId || 'guest_user').trim() || 'guest_user';
  if (!db.users[id]) {
    db.users[id] = defaultUser(id);
  }
  const user = db.users[id];
  if (!user.wallet || typeof user.wallet !== 'object') {
    user.wallet = defaultWallet();
  }
  user.wallet = {
    ...defaultWallet(),
    ...user.wallet,
    freeQuota: {
      ...defaultWallet().freeQuota,
      ...(user.wallet.freeQuota && typeof user.wallet.freeQuota === 'object' ? user.wallet.freeQuota : {}),
    },
    inventory: {
      ...(user.wallet.inventory && typeof user.wallet.inventory === 'object' ? user.wallet.inventory : {}),
    },
  };
  user.updatedAt = nowTs();
  return user;
}

export function bumpWalletVersion(wallet) {
  wallet.walletVersion = Number(wallet.walletVersion || 0) + 1;
  return wallet.walletVersion;
}

export function bumpInventoryVersion(wallet) {
  wallet.inventoryVersion = Number(wallet.inventoryVersion || 0) + 1;
  return wallet.inventoryVersion;
}

export function snapshotWallet(wallet) {
  return {
    sparks: Number(wallet.sparks || 0),
    membership: wallet.membership || 'none',
    membershipExpiresAt: wallet.membershipExpiresAt || null,
    walletVersion: Number(wallet.walletVersion || 0),
    freeQuota: {
      storyPack: Number(wallet.freeQuota?.storyPack || 0),
      previewImages: Number(wallet.freeQuota?.previewImages || 0),
    },
    inventory: { ...(wallet.inventory || {}) },
    inventoryVersion: Number(wallet.inventoryVersion || 0),
    lastDailyGacha: Number(wallet.lastDailyGacha || 0),
  };
}

export function consumeIdempotency(db, scope, key) {
  const idx = `${scope}:${key}`;
  const hit = db.idempotency[idx];
  return hit ? deepClone(hit.response) : null;
}

export function saveIdempotency(db, scope, key, response) {
  const idx = `${scope}:${key}`;
  db.idempotency[idx] = {
    scope,
    key,
    response: deepClone(response),
    createdAt: nowTs(),
  };
}

export function makeId(prefix = 'id') {
  return `${prefix}_${nowTs()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function now() {
  return nowTs();
}

export function toSortedArray(recordMap, compare) {
  const list = Object.values(recordMap || {});
  if (typeof compare === 'function') list.sort(compare);
  return list;
}
