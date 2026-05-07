// admin-api/modules/dataStore.ts — depth: src/apps/admin-api/modules
//
// Compatibility runtime store. Primary persistence is repository-backed
// (Postgres/Supabase + Redis) in production; this file is a JSON fallback
// used during local dev and as a recovery snapshot.
//
// Type discipline: db payloads are deeply dynamic — we type the public API
// surface but treat the internal `db` object as `any` for now. Future work:
// migrate db sections to strongly-typed repositories (ADR-0007 § "data
// schema strengthening" — todo).

import fs from 'node:fs/promises';
import path from 'node:path';

const STORE_FILE = path.join('content', 'runtime', 'mobile-launch-db.json');

export interface Wallet {
  sparks: number;
  membership: 'none' | 'wanderer' | 'resident' | 'architect' | string;
  membershipExpiresAt: number | null;
  walletVersion: number;
  freeQuota: { storyPack: number; previewImages: number };
  inventory: Record<string, number>;
  inventoryVersion: number;
  lastDailyGacha: number;
}

export interface UserRecord {
  userId: string;
  displayName: string;
  avatar: string;
  hiddenMode: boolean;
  strikes: number;
  createdAt: number;
  updatedAt: number;
  wallet: Wallet;
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

function nowTs(): number {
  return Date.now();
}

function defaultWallet(): Wallet {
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

function defaultUser(userId: string): UserRecord {
  return {
    userId,
    displayName: `creator_${String(userId).slice(0, 6)}`,
    avatar: '',
    hiddenMode: false,
    strikes: 0,
    createdAt: nowTs(),
    updatedAt: nowTs(),
    wallet: defaultWallet(),
  };
}

export function createDefaultDb(): any {
  return {
    schemaVersion: '1.1',
    auth: {
      identities: {},
      phoneIndex: {},
      emailAccounts: {},
      wechatStates: {},
      auditLogs: {},
    },
    users: {},
    drafts: {},
    posts: {},
    interactions: {
      echoes: {},
      gifts: {},
      likes: {},
      counters: {},
      rate: {},
    },
    relations: {
      follows: {},
      blocks: {},
      counters: {},
      followRate: {},
    },
    notifications: {
      items: {},
      readState: {},
    },
    moderation: {
      queue: {},
      actions: {},
      userRisk: {},
      recoConfig: {
        forYouWeights: {
          echo: 0.35,
          gift: 0.25,
          affinity: 0.15,
          freshness: 0.15,
          style: 0.1,
        },
        familiarityRatio: 0.8,
        exploreRatio: 0.2,
        freshnessDecayK: 1.2,
      },
    },
    reports: {
      items: {},
      actions: {},
    },
    push: {
      tokens: {},
    },
    growth: {
      userXp: {},
      badges: {},
      logs: {},
    },
    leaderboard: {
      snapshots: {},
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

let cache: any = null;
let cacheFilePath = '';

function ensureDbShape(db: any): any {
  if (!db || typeof db !== 'object') return createDefaultDb();
  db.schemaVersion = String(db.schemaVersion || '1.1');
  db.auth = db.auth && typeof db.auth === 'object' ? db.auth : {};
  db.auth.identities =
    db.auth.identities && typeof db.auth.identities === 'object' ? db.auth.identities : {};
  db.auth.phoneIndex =
    db.auth.phoneIndex && typeof db.auth.phoneIndex === 'object' ? db.auth.phoneIndex : {};
  db.auth.emailAccounts =
    db.auth.emailAccounts && typeof db.auth.emailAccounts === 'object' ? db.auth.emailAccounts : {};
  db.auth.wechatStates =
    db.auth.wechatStates && typeof db.auth.wechatStates === 'object' ? db.auth.wechatStates : {};
  db.auth.auditLogs =
    db.auth.auditLogs && typeof db.auth.auditLogs === 'object' ? db.auth.auditLogs : {};
  db.users = db.users && typeof db.users === 'object' ? db.users : {};
  db.drafts = db.drafts && typeof db.drafts === 'object' ? db.drafts : {};
  db.posts = db.posts && typeof db.posts === 'object' ? db.posts : {};
  db.idempotency = db.idempotency && typeof db.idempotency === 'object' ? db.idempotency : {};
  db.payments = db.payments && typeof db.payments === 'object' ? db.payments : { orders: {} };
  db.payments.orders =
    db.payments.orders && typeof db.payments.orders === 'object' ? db.payments.orders : {};
  db.iap = db.iap && typeof db.iap === 'object' ? db.iap : { orders: {} };
  db.iap.orders = db.iap.orders && typeof db.iap.orders === 'object' ? db.iap.orders : {};

  db.interactions =
    db.interactions && typeof db.interactions === 'object'
      ? db.interactions
      : { echoes: {}, gifts: {}, likes: {}, counters: {}, rate: {} };
  db.interactions.echoes =
    db.interactions.echoes && typeof db.interactions.echoes === 'object'
      ? db.interactions.echoes
      : {};
  db.interactions.gifts =
    db.interactions.gifts && typeof db.interactions.gifts === 'object' ? db.interactions.gifts : {};
  db.interactions.likes =
    db.interactions.likes && typeof db.interactions.likes === 'object' ? db.interactions.likes : {};
  db.interactions.counters =
    db.interactions.counters && typeof db.interactions.counters === 'object'
      ? db.interactions.counters
      : {};
  db.interactions.rate =
    db.interactions.rate && typeof db.interactions.rate === 'object' ? db.interactions.rate : {};

  db.relations =
    db.relations && typeof db.relations === 'object'
      ? db.relations
      : { follows: {}, blocks: {}, counters: {}, followRate: {} };
  db.relations.follows =
    db.relations.follows && typeof db.relations.follows === 'object' ? db.relations.follows : {};
  db.relations.blocks =
    db.relations.blocks && typeof db.relations.blocks === 'object' ? db.relations.blocks : {};
  db.relations.counters =
    db.relations.counters && typeof db.relations.counters === 'object' ? db.relations.counters : {};
  db.relations.followRate =
    db.relations.followRate && typeof db.relations.followRate === 'object'
      ? db.relations.followRate
      : {};

  db.notifications =
    db.notifications && typeof db.notifications === 'object'
      ? db.notifications
      : { items: {}, readState: {} };
  db.notifications.items =
    db.notifications.items && typeof db.notifications.items === 'object'
      ? db.notifications.items
      : {};
  db.notifications.readState =
    db.notifications.readState && typeof db.notifications.readState === 'object'
      ? db.notifications.readState
      : {};

  db.moderation =
    db.moderation && typeof db.moderation === 'object'
      ? db.moderation
      : { queue: {}, actions: {}, userRisk: {}, recoConfig: {} };
  db.moderation.queue =
    db.moderation.queue && typeof db.moderation.queue === 'object' ? db.moderation.queue : {};
  db.moderation.actions =
    db.moderation.actions && typeof db.moderation.actions === 'object' ? db.moderation.actions : {};
  db.moderation.userRisk =
    db.moderation.userRisk && typeof db.moderation.userRisk === 'object'
      ? db.moderation.userRisk
      : {};
  db.moderation.recoConfig =
    db.moderation.recoConfig && typeof db.moderation.recoConfig === 'object'
      ? db.moderation.recoConfig
      : deepClone(createDefaultDb().moderation.recoConfig);
  db.moderation.recoConfig.forYouWeights =
    db.moderation.recoConfig.forYouWeights &&
    typeof db.moderation.recoConfig.forYouWeights === 'object'
      ? db.moderation.recoConfig.forYouWeights
      : deepClone(createDefaultDb().moderation.recoConfig.forYouWeights);

  db.reports =
    db.reports && typeof db.reports === 'object' ? db.reports : { items: {}, actions: {} };
  db.reports.items =
    db.reports.items && typeof db.reports.items === 'object' ? db.reports.items : {};
  db.reports.actions =
    db.reports.actions && typeof db.reports.actions === 'object' ? db.reports.actions : {};

  db.push = db.push && typeof db.push === 'object' ? db.push : { tokens: {} };
  db.push.tokens = db.push.tokens && typeof db.push.tokens === 'object' ? db.push.tokens : {};

  db.growth =
    db.growth && typeof db.growth === 'object' ? db.growth : { userXp: {}, badges: {}, logs: {} };
  db.growth.userXp =
    db.growth.userXp && typeof db.growth.userXp === 'object' ? db.growth.userXp : {};
  db.growth.badges =
    db.growth.badges && typeof db.growth.badges === 'object' ? db.growth.badges : {};
  db.growth.logs = db.growth.logs && typeof db.growth.logs === 'object' ? db.growth.logs : {};

  db.leaderboard =
    db.leaderboard && typeof db.leaderboard === 'object' ? db.leaderboard : { snapshots: {} };
  db.leaderboard.snapshots =
    db.leaderboard.snapshots && typeof db.leaderboard.snapshots === 'object'
      ? db.leaderboard.snapshots
      : {};

  return db;
}

function getStoreFilePath(repoRoot: string): string {
  return path.join(repoRoot, STORE_FILE);
}

async function ensureLoaded(repoRoot: string): Promise<void> {
  const filePath = getStoreFilePath(repoRoot);
  if (cache && cacheFilePath === filePath) {
    return;
  }

  cacheFilePath = filePath;
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    cache = ensureDbShape({
      ...createDefaultDb(),
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
    });
  } catch {
    cache = ensureDbShape(createDefaultDb());
  }
}

async function persist(repoRoot: string): Promise<void> {
  if (!cache) return;
  const filePath = getStoreFilePath(repoRoot);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, `${JSON.stringify(cache, null, 2)}\n`, 'utf8');
}

export async function readDb(repoRoot: string): Promise<any> {
  await ensureLoaded(repoRoot);
  return deepClone(cache);
}

export async function mutateDb<T>(
  repoRoot: string,
  mutator: (db: any) => T | Promise<T>,
): Promise<T> {
  await ensureLoaded(repoRoot);
  const working = cache;
  const result = await mutator(working);
  await persist(repoRoot);
  return result;
}

export function ensureUserRecord(db: any, userId: string): UserRecord {
  const id = String(userId || 'guest_user').trim() || 'guest_user';
  if (!db.users[id]) {
    db.users[id] = defaultUser(id);
  }
  const user: UserRecord = db.users[id];
  if (!user.displayName) user.displayName = `creator_${id.slice(0, 6)}`;
  if (typeof user.avatar !== 'string') user.avatar = '';
  if (typeof user.hiddenMode !== 'boolean') user.hiddenMode = false;
  if (!Number.isFinite(Number(user.strikes))) user.strikes = 0;
  if (!user.wallet || typeof user.wallet !== 'object') {
    user.wallet = defaultWallet();
  }
  user.wallet = {
    ...defaultWallet(),
    ...user.wallet,
    freeQuota: {
      ...defaultWallet().freeQuota,
      ...(user.wallet.freeQuota && typeof user.wallet.freeQuota === 'object'
        ? user.wallet.freeQuota
        : {}),
    },
    inventory: {
      ...(user.wallet.inventory && typeof user.wallet.inventory === 'object'
        ? user.wallet.inventory
        : {}),
    },
  };
  user.updatedAt = nowTs();
  return user;
}

export function bumpWalletVersion(wallet: Wallet): number {
  wallet.walletVersion = Number(wallet.walletVersion || 0) + 1;
  return wallet.walletVersion;
}

export function bumpInventoryVersion(wallet: Wallet): number {
  wallet.inventoryVersion = Number(wallet.inventoryVersion || 0) + 1;
  return wallet.inventoryVersion;
}

export function snapshotWallet(wallet: Wallet): Wallet {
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

export function consumeIdempotency(db: any, scope: string, key: string): any {
  const idx = `${scope}:${key}`;
  const hit = db.idempotency[idx];
  return hit ? deepClone(hit.response) : null;
}

export function saveIdempotency(db: any, scope: string, key: string, response: any): void {
  const idx = `${scope}:${key}`;
  db.idempotency[idx] = {
    scope,
    key,
    response: deepClone(response),
    createdAt: nowTs(),
  };
}

export function makeId(prefix = 'id'): string {
  return `${prefix}_${nowTs()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function now(): number {
  return nowTs();
}

export function toSortedArray<T>(
  recordMap: Record<string, T> | undefined | null,
  compare?: (a: T, b: T) => number,
): T[] {
  const list = Object.values(recordMap || {}) as T[];
  if (typeof compare === 'function') list.sort(compare);
  return list;
}

export function ensureRuntimeDbShape(db: any): any {
  return ensureDbShape(db);
}
