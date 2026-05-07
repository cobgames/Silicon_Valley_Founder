// admin-api/modules/social.ts — depth: src/apps/admin-api/modules

import express, { type Express, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bumpInventoryVersion,
  bumpWalletVersion,
  ensureUserRecord,
  makeId,
  now,
  snapshotWallet,
  toSortedArray,
} from './dataStore.js';
import { STICKERS } from './constants.js';
import {
  resolveLocale,
  resolveUserId,
  sendBadRequest,
  type AuthedRequest,
  type SanitizeSegment,
} from './routeHelpers.js';
import type { Repository } from './repository/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// social.ts is at src/apps/admin-api/modules/social.ts → 4 levels up to repo root.
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const LOUNGE_MANIFEST_PATH = path.join(
  REPO_ROOT,
  'src',
  'content',
  'platform-assets',
  'lounge',
  'v1',
  'manifest.json',
);

const DEFAULT_AVATARS: string[] = [
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Aria',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Sion',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Lilly',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Momo',
];

interface SocialRouteContext {
  sanitizeSegment: SanitizeSegment;
  repository: Repository;
}

interface OfficialStory {
  id: string;
  title: Record<string, string>;
  coverImage: string;
  author: { name: string; avatar: string };
  stats: { heat: number; likes: number };
  tags: string[];
}

type EchoBreakdown = Record<string, number>;

let officialCoverCache: { loadedAt: number; map: Record<string, string> } = {
  loadedAt: 0,
  map: {},
};

function loadOfficialCoverMap(): Record<string, string> {
  const nowTs = Date.now();
  if (nowTs - officialCoverCache.loadedAt < 5_000) {
    return officialCoverCache.map;
  }

  try {
    const raw = fs.readFileSync(LOUNGE_MANIFEST_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const resources = Array.isArray(parsed?.resources) ? parsed.resources : [];
    const map: Record<string, string> = {};
    resources.forEach((resource: any) => {
      const resourceId = String(resource?.resourceId || '');
      if (!resourceId.startsWith('official_cover_')) return;
      const storyId = resourceId.replace('official_cover_', '');
      const pathValue = String(
        resource?.currentAssetPath || resource?.fallbackAssetPath || '',
      ).trim();
      if (!storyId || !pathValue) return;
      map[storyId] = pathValue;
    });
    officialCoverCache = { loadedAt: nowTs, map };
    return map;
  } catch {
    officialCoverCache = { loadedAt: nowTs, map: {} };
    return officialCoverCache.map;
  }
}

function resolveOfficialCoverPath(storyId: string, fallback?: string): string {
  const coverMap = loadOfficialCoverMap();
  const fromManifest = String(coverMap?.[storyId] || '').trim();
  if (fromManifest) return fromManifest;
  return fallback || '/Assets/life-theater/life-theater-bg-midlife-placeholder.png';
}

const OFFICIAL_STORIES: OfficialStory[] = [
  {
    id: 'renjian-shuangcheng',
    title: { 'zh-CN': '人间双程', 'en-US': 'When We Grow Old' },
    coverImage: '/Assets/platform/lounge/official/renjian-shuangcheng.png',
    author: { name: 'Official Studio', avatar: DEFAULT_AVATARS[0] },
    stats: { heat: 68000, likes: 3200 },
    tags: ['PGC', 'Romance', 'Era'],
  },
  {
    id: 'midlife-reboot',
    title: { 'zh-CN': '中年再启', 'en-US': 'Midlife Reboot' },
    coverImage: '/Assets/platform/lounge/official/midlife-reboot.png',
    author: { name: 'Official Studio', avatar: DEFAULT_AVATARS[1] },
    stats: { heat: 42000, likes: 1200 },
    tags: ['PGC', 'Growth'],
  },
  {
    id: 'sv-founder',
    title: { 'zh-CN': '硅谷创业者', 'en-US': 'Silicon Valley Founder' },
    coverImage: '/Assets/platform/lounge/official/sv-founder.png',
    author: { name: 'Official Studio', avatar: DEFAULT_AVATARS[2] },
    stats: { heat: 27000, likes: 980 },
    tags: ['PGC', 'Startup'],
  },
  {
    id: 'warring-realms',
    title: { 'zh-CN': '诸国权谋', 'en-US': 'Warring Realms' },
    coverImage: '/Assets/platform/lounge/official/warring-realms.png',
    author: { name: 'Official Studio', avatar: DEFAULT_AVATARS[3] },
    stats: { heat: 25000, likes: 1800 },
    tags: ['PGC', 'Strategy'],
  },
];
const OFFICIAL_STUDIO_USER_ID = 'official_studio';

const ECHO_TYPES: Record<string, string> = {
  peaceful: '🕊️',
  dreamy: '✨',
  warm: '☕',
  blue: '🌧️',
  healing: '🌿',
  awe: '🌌',
};

const ECHO_KEYS = Object.keys(ECHO_TYPES);
const ECHO_SIGNAL_WEIGHTS: Record<string, number> = {
  peaceful: 0.85,
  dreamy: 0.92,
  warm: 0.95,
  blue: 0.72,
  healing: 1.0,
  awe: 0.8,
};
const HIGH_RISK_TERMS = [
  'violence',
  'terror',
  'extremism',
  'porn',
  'nsfw',
  '暴力',
  '恐怖',
  '涉黄',
  '极端',
];
const XP_EVENT = {
  publish: 80,
  gotEcho: 2,
  gotGift: 4,
  sentGift: 3,
  newFollower: 12,
  listed: 50,
  penalty: -100,
};
const LEVELS = [
  { id: 'Seedling', minXp: 0 },
  { id: 'Builder', minXp: 300 },
  { id: 'Curator', minXp: 900 },
  { id: 'Beacon', minXp: 2200 },
  { id: 'Sanctuary', minXp: 4500 },
];
const DEFAULT_RECO_CONFIG = {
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
};

function mapOfficialStoriesForLocale(locale: string) {
  return OFFICIAL_STORIES.map((story) => {
    const localizedTitle = story.title?.[locale] || story.title?.['zh-CN'] || story.id;
    return {
      ...story,
      title: localizedTitle,
      coverImage: resolveOfficialCoverPath(story.id, story.coverImage),
    };
  });
}

function getOfficialStoryById(storyId: string): OfficialStory | null {
  const story = OFFICIAL_STORIES.find((item) => item.id === storyId);
  if (!story) return null;
  return {
    ...story,
    coverImage: resolveOfficialCoverPath(story.id, story.coverImage),
  };
}

function officialPostId(storyId: string): string {
  return `official_post_${storyId}`;
}

function ensureAuthenticated(userId: string): void {
  if (!userId || userId === 'guest_user') {
    throw new Error('Authentication required');
  }
}

function normalizeLimit(value: unknown, fallback = 20, max = 50): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.min(max, Math.floor(parsed)));
}

function normalizeCursor(value: unknown): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.floor(parsed));
}

function normalizeTab(value: unknown): 'for_you' | 'following' | 'latest' {
  const raw = String(value || 'for_you')
    .trim()
    .toLowerCase();
  if (raw === 'following') return 'following';
  if (raw === 'latest') return 'latest';
  return 'for_you';
}

function normalizeSort(value: unknown): 'hot' | 'latest' | '' {
  const raw = String(value || '')
    .trim()
    .toLowerCase();
  if (raw === 'hot' || raw === 'latest') return raw;
  return '';
}

function normalizeEchoType(value: unknown): string {
  const raw = String(value || '')
    .trim()
    .toLowerCase();
  if (ECHO_KEYS.includes(raw)) return raw;
  throw new Error(`Unsupported echoType: ${raw || '<empty>'}`);
}

function emptyEchoBreakdown(): EchoBreakdown {
  return {
    peaceful: 0,
    dreamy: 0,
    warm: 0,
    blue: 0,
    healing: 0,
    awe: 0,
  };
}

function normalizeEchoBreakdown(input: unknown): EchoBreakdown {
  return {
    ...emptyEchoBreakdown(),
    ...(input && typeof input === 'object' ? (input as EchoBreakdown) : {}),
  };
}

function weightedEchoScore(echoBreakdown: unknown): number {
  const breakdown = normalizeEchoBreakdown(echoBreakdown);
  let weightedCount = 0;
  for (const key of ECHO_KEYS) {
    weightedCount += Number(breakdown[key] || 0) * Number(ECHO_SIGNAL_WEIGHTS[key] || 1);
  }
  return Math.min(1, weightedCount / 24);
}

function buildMoodTop(echoBreakdown: unknown) {
  const breakdown = normalizeEchoBreakdown(echoBreakdown);
  const total = ECHO_KEYS.reduce((sum, key) => sum + Number(breakdown[key] || 0), 0);
  if (total <= 0) return [];
  return ECHO_KEYS.map((key) => ({
    type: key,
    count: Number(breakdown[key] || 0),
    ratio: Number((Number(breakdown[key] || 0) / total).toFixed(4)),
  }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
}

function buildGiftPreview(placedStickers: unknown) {
  const list = Array.isArray(placedStickers) ? placedStickers : [];
  if (list.length === 0) {
    return { items: [], overflow: 0, total: 0 };
  }

  const recencyMap = new Map<string, any>();
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const item = list[i];
    const key = `${String(item.id || '')}:${String(item.emoji || '')}`;
    if (!recencyMap.has(key)) {
      recencyMap.set(key, {
        id: String(item.id || key),
        emoji: String(item.emoji || '🎁'),
        count: 0,
        size: Number(item.size || 44),
        rotation: Number(item.rotation || 0),
        zIndex: Number(item.zIndex || 1),
      });
    }
    const row = recencyMap.get(key);
    row.count += 1;
  }
  const items = Array.from(recencyMap.values())
    .slice(0, 3)
    .map((item, idx) => ({
      ...item,
      rotation: Number.isFinite(item.rotation) ? item.rotation : idx === 0 ? -8 : idx === 1 ? 6 : 0,
      zIndex: Number.isFinite(item.zIndex) ? item.zIndex : 10 + idx,
      size: Number.isFinite(item.size) ? item.size : 44,
    }));
  return {
    items,
    overflow: Math.max(0, list.length - items.length),
    total: list.length,
  };
}

function ensureRecoConfig(db: any) {
  db.moderation = db.moderation || {};
  db.moderation.recoConfig = db.moderation.recoConfig || { ...DEFAULT_RECO_CONFIG };
  db.moderation.recoConfig.forYouWeights = {
    ...DEFAULT_RECO_CONFIG.forYouWeights,
    ...(db.moderation.recoConfig.forYouWeights || {}),
  };
  if (!Number.isFinite(Number(db.moderation.recoConfig.familiarityRatio))) {
    db.moderation.recoConfig.familiarityRatio = DEFAULT_RECO_CONFIG.familiarityRatio;
  }
  if (!Number.isFinite(Number(db.moderation.recoConfig.exploreRatio))) {
    db.moderation.recoConfig.exploreRatio = DEFAULT_RECO_CONFIG.exploreRatio;
  }
  if (!Number.isFinite(Number(db.moderation.recoConfig.freshnessDecayK))) {
    db.moderation.recoConfig.freshnessDecayK = DEFAULT_RECO_CONFIG.freshnessDecayK;
  }
  return db.moderation.recoConfig;
}

function getUserDisplay(userId: string, body: any = {}) {
  const provided = String(body.userName || '').trim();
  const short = userId.slice(0, 6);
  return {
    userName: provided || `creator_${short}`,
    userAvatar: String(body.userAvatar || DEFAULT_AVATARS[userId.length % DEFAULT_AVATARS.length]),
  };
}

function dayBucket(ts: number = now()): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function hourBucket(ts: number = now()): number {
  const d = new Date(ts);
  d.setMinutes(0, 0, 0);
  return d.getTime();
}

function ensureCounterStore(db: any): void {
  db.interactions = db.interactions || {};
  db.interactions.rate = db.interactions.rate || {};
  db.relations = db.relations || {};
  db.relations.followRate = db.relations.followRate || {};
}

function getRateRecord(map: any, key: string, windowStart: number, windowMs: number) {
  const current = map[key];
  if (!current || Number(current.windowStart || 0) !== windowStart) {
    map[key] = {
      windowStart,
      windowEnd: windowStart + windowMs,
      count: 0,
    };
  }
  return map[key];
}

function bumpRate(
  map: any,
  key: string,
  limit: number,
  windowStart: number,
  windowMs: number,
): { remaining: number; resetAt: number } {
  const record = getRateRecord(map, key, windowStart, windowMs);
  if (Number(record.count || 0) >= limit) {
    throw new Error('Rate limit exceeded');
  }
  record.count = Number(record.count || 0) + 1;
  return {
    remaining: Math.max(0, limit - record.count),
    resetAt: record.windowEnd,
  };
}

function getLevelFromXp(xpValue: unknown) {
  const xp = Number(xpValue || 0);
  let resolved = LEVELS[0];
  for (const tier of LEVELS) {
    if (xp >= tier.minXp) resolved = tier;
  }
  return resolved;
}

function ensureGrowth(db: any): void {
  db.growth = db.growth || {};
  db.growth.userXp = db.growth.userXp || {};
  db.growth.badges = db.growth.badges || {};
  db.growth.logs = db.growth.logs || {};
}

function addXp(
  db: any,
  userId: string,
  amount: number,
  reason: string,
  meta: Record<string, unknown> = {},
): void {
  ensureGrowth(db);
  const uid = String(userId || '').trim();
  if (!uid) return;
  const current = Number(db.growth.userXp[uid] || 0);
  const next = Math.max(0, current + Number(amount || 0));
  db.growth.userXp[uid] = next;
  const logId = makeId('xp');
  db.growth.logs[logId] = {
    id: logId,
    userId: uid,
    amount: Number(amount || 0),
    reason,
    meta,
    createdAt: now(),
  };
}

function getUserXp(db: any, userId: string): number {
  ensureGrowth(db);
  return Number(db.growth.userXp[userId] || 0);
}

function getUserBadges(db: any, userId: string): string[] {
  ensureGrowth(db);
  const raw = db.growth.badges[userId];
  return Array.isArray(raw) ? raw : [];
}

function setUserBadges(db: any, userId: string, badges: string[]): void {
  ensureGrowth(db);
  db.growth.badges[userId] = badges;
}

function syncBadgesForUser(db: any, userId: string): void {
  const badges = new Set(getUserBadges(db, userId));
  const posts = (Object.values(db.posts || {}) as any[]).filter((post) => post.userId === userId);
  const totalEchoes = posts.reduce((sum, post) => sum + Number(post.echoesCount || 0), 0);
  const totalGifts = posts.reduce((sum, post) => sum + Number(post.giftCount || 0), 0);
  const followers = countFollowers(db, userId);

  if (posts.length >= 1) badges.add('first_publish');
  if (totalEchoes >= 50) badges.add('echo_50');
  if (totalGifts >= 20) badges.add('gift_20');
  if (followers >= 50) badges.add('followers_50');
  if (Number((db.users?.[userId] || {}).strikes || 0) === 0 && posts.length >= 3) {
    badges.add('steady_creator');
  }

  setUserBadges(db, userId, Array.from(badges));
}

function ensureNotifications(db: any): void {
  db.notifications = db.notifications || {};
  db.notifications.items = db.notifications.items || {};
  db.notifications.readState = db.notifications.readState || {};
}

function createNotification(
  db: any,
  userId: string,
  type: string,
  title: string,
  body: string,
  payload: Record<string, unknown> = {},
) {
  const target = String(userId || '').trim();
  if (!target) return null;
  ensureNotifications(db);
  const id = makeId('notice');
  db.notifications.items[id] = {
    id,
    userId: target,
    type,
    title,
    body,
    payload,
    read: false,
    createdAt: now(),
  };
  db.notifications.readState[target] = Number(db.notifications.readState[target] || 0) + 1;
  return db.notifications.items[id];
}

function ensureRelations(db: any): void {
  db.relations = db.relations || {};
  db.relations.follows = db.relations.follows || {};
  db.relations.blocks = db.relations.blocks || {};
  db.relations.counters = db.relations.counters || {};
}

function followKey(followerId: string, targetId: string): string {
  return `${followerId}:${targetId}`;
}

function blockKey(blockerId: string, targetId: string): string {
  return `${blockerId}:${targetId}`;
}

function isFollowing(db: any, followerId: string, targetId: string): boolean {
  ensureRelations(db);
  return Boolean(db.relations.follows[followKey(followerId, targetId)]);
}

function isBlockedBy(db: any, blockerId: string, targetId: string): boolean {
  ensureRelations(db);
  return Boolean(db.relations.blocks[blockKey(blockerId, targetId)]);
}

function isBlockedEither(db: any, a: string, b: string): boolean {
  return isBlockedBy(db, a, b) || isBlockedBy(db, b, a);
}

function countFollowers(db: any, userId: string): number {
  ensureRelations(db);
  let count = 0;
  for (const key of Object.keys(db.relations.follows)) {
    const [, target] = key.split(':');
    if (target === userId) count += 1;
  }
  return count;
}

function countFollowing(db: any, userId: string): number {
  ensureRelations(db);
  let count = 0;
  for (const key of Object.keys(db.relations.follows)) {
    const [follower] = key.split(':');
    if (follower === userId) count += 1;
  }
  return count;
}

function updateRelationCounters(db: any, userId: string) {
  ensureRelations(db);
  db.relations.counters[userId] = {
    followers: countFollowers(db, userId),
    following: countFollowing(db, userId),
    updatedAt: now(),
  };
  return db.relations.counters[userId];
}

function getRelationCounters(db: any, userId: string) {
  ensureRelations(db);
  return db.relations.counters[userId] || updateRelationCounters(db, userId);
}

function ensureOfficialShowcasePosts(db: any): void {
  db.posts = db.posts || {};
  const legacySeedIds = ['l-1', 'l-2'];
  for (const legacyId of legacySeedIds) {
    const legacyPost = db.posts[legacyId];
    if (!legacyPost) continue;
    const releaseId = String(legacyPost.releaseId || '');
    if (releaseId.startsWith('seed_release_')) {
      delete db.posts[legacyId];
    }
  }

  const officialUser = ensureUserRecord(db, OFFICIAL_STUDIO_USER_ID) as any;
  officialUser.displayName = 'Official Studio';
  officialUser.avatar = DEFAULT_AVATARS[0];

  for (let index = 0; index < OFFICIAL_STORIES.length; index += 1) {
    const seedStory = OFFICIAL_STORIES[index];
    const story = getOfficialStoryById(seedStory.id) || seedStory;
    const postId = officialPostId(story.id);
    const existing =
      db.posts[postId] && typeof db.posts[postId] === 'object' ? db.posts[postId] : null;
    const seededEchoes = Math.max(
      6,
      Math.min(30, Math.round(Number(story.stats?.heat || 0) / 3000)),
    );
    const seededGifts = Math.max(
      1,
      Math.min(12, Math.round(Number(story.stats?.heat || 0) / 20000)),
    );
    const seededLikes = Math.max(
      4,
      Math.min(40, Math.round(Number(story.stats?.likes || 0) / 180)),
    );
    const createdAt = Number(existing?.createdAt || now() - (index + 1) * 7_200_000);
    const updatedAt = Number(existing?.updatedAt || createdAt);

    db.posts[postId] = {
      ...(existing || {}),
      id: postId,
      userId: OFFICIAL_STUDIO_USER_ID,
      userName: story.author?.name || 'Official Studio',
      userAvatar: story.author?.avatar || DEFAULT_AVATARS[index % DEFAULT_AVATARS.length],
      imageUrl: story.coverImage || '/Assets/life-theater/life-theater-bg-midlife-placeholder.png',
      title: story.title?.['zh-CN'] || story.id,
      titleMap: story.title || {},
      generationData: {
        prompt: `Official PGC series: ${story.id}`,
        seed: String(story.id),
        style: 'Official PGC',
      },
      tags: Array.from(
        new Set([...(Array.isArray(story.tags) ? story.tags : []), 'Official', 'PGC']),
      ),
      placedStickers: Array.isArray(existing?.placedStickers) ? existing.placedStickers : [],
      echoesCount: Number(existing?.echoesCount ?? seededEchoes),
      echoBreakdown: {
        ...emptyEchoBreakdown(),
        ...(existing?.echoBreakdown || {}),
      },
      giftCount: Number(existing?.giftCount ?? seededGifts),
      likesCount: Number(existing?.likesCount ?? seededLikes),
      reviewState: 'approved',
      rankScore: Number(existing?.rankScore || 0),
      createdAt,
      updatedAt,
      visibility: 'public',
      releaseId: existing?.releaseId || `official_release_${story.id}`,
      artifactId: existing?.artifactId || null,
      seriesId: story.id,
      sourceType: 'official_pgc',
    };
  }

  for (const post of Object.values(db.posts) as any[]) {
    if (!post || post.sourceType !== 'official_pgc') continue;
    if (!post.seriesId) continue;
    if (getOfficialStoryById(post.seriesId)) continue;
    delete db.posts[post.id];
  }
}

function lightweightModerationCheck(post: any): { pass: boolean; reason: string } {
  const textBlob = `${post.title || ''} ${post.generationData?.prompt || ''}`.toLowerCase();
  for (const term of HIGH_RISK_TERMS) {
    if (textBlob.includes(term)) {
      return {
        pass: false,
        reason: `contains_high_risk_term:${term}`,
      };
    }
  }
  return { pass: true, reason: '' };
}

function queueModerationReview(db: any, postId: string, source = 'publish') {
  db.moderation = db.moderation || {};
  db.moderation.queue = db.moderation.queue || {};
  const qId = makeId('review');
  db.moderation.queue[qId] = {
    id: qId,
    postId,
    source,
    status: 'pending',
    createdAt: now(),
  };
  return db.moderation.queue[qId];
}

function getViewerStyleTags(db: any, viewerId: string): Set<string> {
  const tags = new Set<string>();
  const echoes = Object.values((db.interactions || {}).echoes || {}) as any[];
  const gifts = Object.values((db.interactions || {}).gifts || {}) as any[];

  for (const row of echoes) {
    if (row.userId !== viewerId) continue;
    const post = db.posts?.[row.postId];
    for (const tag of post?.tags || []) tags.add(String(tag).toLowerCase());
  }
  for (const row of gifts) {
    if (row.senderId !== viewerId) continue;
    const post = db.posts?.[row.postId];
    for (const tag of post?.tags || []) tags.add(String(tag).toLowerCase());
  }
  return tags;
}

function calcStyleMatch(post: any, viewerStyleTags: Set<string>): number {
  const postTags = Array.isArray(post.tags)
    ? post.tags.map((t: unknown) => String(t).toLowerCase())
    : [];
  if (postTags.length === 0 || viewerStyleTags.size === 0) return 0;
  let hits = 0;
  for (const tag of postTags) {
    if (viewerStyleTags.has(tag)) hits += 1;
  }
  return hits / postTags.length;
}

function calcAffinity(db: any, viewerId: string, authorId: string, postId: string): number {
  if (!viewerId || viewerId === 'guest_user') return 0;
  let score = 0;
  if (isFollowing(db, viewerId, authorId)) score += 0.6;
  for (const type of ECHO_KEYS) {
    if ((db.interactions?.echoes || {})[`${viewerId}:${postId}:${type}`]) {
      score += 0.05;
    }
  }
  if (db.interactions?.gifts || {}) {
    for (const row of Object.values(db.interactions.gifts) as any[]) {
      if (row.senderId === viewerId && row.postId === postId) {
        score += 0.25;
        break;
      }
    }
  }
  return Math.min(1, score);
}

function freshnessScore(createdAt: number, k = 1.2): number {
  const hours = Math.max(0, (now() - Number(createdAt || 0)) / 3_600_000);
  return 1 / Math.pow(hours + 1, Number(k || 1.2));
}

function calcForYouScore(
  db: any,
  post: any,
  viewerId: string,
  viewerStyleTags: Set<string>,
  recoConfig: any,
) {
  const weights = recoConfig.forYouWeights || DEFAULT_RECO_CONFIG.forYouWeights;
  const moodScore = weightedEchoScore(post.echoBreakdown);
  const giftScore = Math.min(1, Number(post.giftCount || 0) / 12);
  const affinity = calcAffinity(db, viewerId, post.userId, post.id);
  const fresh = freshnessScore(post.createdAt, recoConfig.freshnessDecayK);
  const style = calcStyleMatch(post, viewerStyleTags);
  const score =
    Number(weights.echo || 0.35) * moodScore +
    Number(weights.gift || 0.25) * giftScore +
    Number(weights.affinity || 0.15) * affinity +
    Number(weights.freshness || 0.15) * fresh +
    Number(weights.style || 0.1) * style;
  return {
    score,
    affinity,
    style,
    moodScore,
  };
}

function sortByLatest(a: any, b: any): number {
  return Number(b.createdAt || 0) - Number(a.createdAt || 0);
}

function sortByHot(a: any, b: any): number {
  const aHot =
    Number(a.echoesCount || 0) + Number(a.giftCount || 0) * 1.5 + Number(a.likesCount || 0) * 0.8;
  const bHot =
    Number(b.echoesCount || 0) + Number(b.giftCount || 0) * 1.5 + Number(b.likesCount || 0) * 0.8;
  if (bHot !== aHot) return bHot - aHot;
  return sortByLatest(a, b);
}

function applyMixedForYou(posts: any[], limit: number, ratio: number): any[] {
  const familiarCount = Math.floor(limit * Math.max(0, Math.min(1, Number(ratio || 0.8))));
  const exploreCount = Math.max(0, limit - familiarCount);
  const familiar = posts.filter((post) => post._bucket === 'familiar');
  const explore = posts.filter((post) => post._bucket === 'explore');
  const selected = [...familiar.slice(0, familiarCount), ...explore.slice(0, exploreCount)];
  if (selected.length < limit) {
    const seen = new Set(selected.map((post) => post.id));
    for (const post of posts) {
      if (seen.has(post.id)) continue;
      selected.push(post);
      if (selected.length >= limit) break;
    }
  }
  return selected;
}

function resolvePostTitle(post: any, locale: string): string {
  const targetLocale = locale === 'en-US' ? 'en-US' : 'zh-CN';
  if (post?.titleMap && typeof post.titleMap === 'object') {
    return post.titleMap[targetLocale] || post.titleMap['zh-CN'] || post.title || post.id;
  }
  if (post?.sourceType === 'official_pgc' && post?.seriesId) {
    const officialStory = getOfficialStoryById(post.seriesId);
    if (officialStory) {
      return (
        officialStory.title?.[targetLocale] ||
        officialStory.title?.['zh-CN'] ||
        post.title ||
        post.id
      );
    }
  }
  return post?.title || '';
}

interface MapPostCtx {
  viewerId?: string;
  db?: any;
  locale?: string;
}

function mapPostForClient(post: any, ctx: MapPostCtx = {}) {
  const viewerId = String(ctx.viewerId || '').trim();
  const db = ctx.db || null;
  const locale = ctx.locale === 'en-US' ? 'en-US' : 'zh-CN';
  const followed =
    db && viewerId && viewerId !== 'guest_user' ? isFollowing(db, viewerId, post.userId) : false;
  const blocked =
    db && viewerId && viewerId !== 'guest_user'
      ? isBlockedEither(db, viewerId, post.userId)
      : false;

  const echoBreakdown = normalizeEchoBreakdown(post.echoBreakdown);
  const placedStickers = Array.isArray(post.placedStickers) ? post.placedStickers : [];
  return {
    id: post.id,
    userId: post.userId,
    userName: post.userName,
    userAvatar: post.userAvatar,
    imageUrl: post.imageUrl,
    title: resolvePostTitle(post, locale),
    generationData: post.generationData || {},
    tags: Array.isArray(post.tags) ? post.tags : [],
    placedStickers,
    echoesCount: Number(post.echoesCount || 0),
    echoBreakdown,
    moodTop: buildMoodTop(echoBreakdown),
    giftCount: Number(post.giftCount || 0),
    giftPreview: buildGiftPreview(placedStickers),
    likesCount: Number(post.likesCount || 0),
    createdAt: Number(post.createdAt || 0),
    updatedAt: Number(post.updatedAt || 0),
    visibility: post.visibility || 'public',
    reviewState: post.reviewState || 'approved',
    rankScore: Number(post.rankScore || 0),
    isFollowedAuthor: Boolean(followed),
    isBlockedAuthor: Boolean(blocked),
    releaseId: post.releaseId || null,
    artifactId: post.artifactId || null,
  };
}

function buildMoodPortraitFromPosts(posts: any[]) {
  const nowTs = now();
  const last7Cutoff = nowTs - 7 * 24 * 3600_000;
  const last30Cutoff = nowTs - 30 * 24 * 3600_000;
  const total7 = emptyEchoBreakdown();
  const total30 = emptyEchoBreakdown();

  for (const post of posts) {
    const breakdown = normalizeEchoBreakdown(post?.echoBreakdown);
    const createdAt = Number(post?.createdAt || 0);
    for (const key of ECHO_KEYS) {
      if (createdAt >= last30Cutoff) {
        total30[key] += Number(breakdown[key] || 0);
      }
      if (createdAt >= last7Cutoff) {
        total7[key] += Number(breakdown[key] || 0);
      }
    }
  }

  const top = (input: EchoBreakdown) => buildMoodTop(input).slice(0, 3);
  return {
    last7: total7,
    last30: total30,
    top7: top(total7),
    top30: top(total30),
  };
}

function parseViewerContext(input: unknown): Record<string, unknown> {
  if (!input) return {};
  if (typeof input === 'object') return input as Record<string, unknown>;
  try {
    return JSON.parse(String(input));
  } catch {
    return {};
  }
}

function enforceVisibilityForViewer(db: any, post: any, viewerId: string): boolean {
  if (!post || typeof post !== 'object') return false;
  if (post.visibility === 'private') {
    return Boolean(viewerId && viewerId === post.userId);
  }
  if (post.reviewState === 'rejected') return false;
  if (!viewerId || viewerId === 'guest_user') return post.visibility === 'public';
  if (isBlockedEither(db, viewerId, post.userId)) return false;
  return true;
}

export function registerSocialRoutes(app: Express, ctx: SocialRouteContext): void {
  const router = express.Router();

  router.get('/feed', async (req: Request, res: Response) => {
    try {
      const viewerId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      const locale = resolveLocale(req);
      const query = (req.query || {}) as Record<string, unknown>;
      const tab = normalizeTab(query.tab);
      const sort = normalizeSort(query.sort);
      const limit = normalizeLimit(query.limit, 20, 40);
      const cursor = normalizeCursor(query.cursor);
      const viewerContext = parseViewerContext(query.viewerContext);

      const payload = await ctx.repository.write((db: any) => {
        ensureOfficialShowcasePosts(db);
        const recoConfig = ensureRecoConfig(db);
        const viewerStyleTags = getViewerStyleTags(db, viewerId);

        let list = (toSortedArray(db.posts, sortByLatest) as any[])
          .filter((post) => enforceVisibilityForViewer(db, post, viewerId))
          .filter((post) => {
            const author = ensureUserRecord(db, post.userId) as any;
            if (author.hiddenMode && viewerId !== post.userId) return false;
            return true;
          });

        if (tab === 'following') {
          list = list.filter((post) => isFollowing(db, viewerId, post.userId));
          list.sort(sort === 'hot' ? sortByHot : sortByLatest);
          list = list.map((post) => ({ ...post, rankScore: Number(post.rankScore || 0) }));
        } else if (tab === 'latest') {
          list.sort(sort === 'hot' ? sortByHot : sortByLatest);
          list = list.map((post) => ({ ...post, rankScore: Number(post.rankScore || 0) }));
        } else {
          const scored = list
            .map((post) => {
              const scoreMeta = calcForYouScore(db, post, viewerId, viewerStyleTags, recoConfig);
              const familiar = scoreMeta.affinity > 0 || scoreMeta.style > 0;
              return {
                ...post,
                rankScore: Number(scoreMeta.score.toFixed(6)),
                _bucket: familiar ? 'familiar' : 'explore',
              };
            })
            .sort((a, b) => {
              if (sort === 'latest') return sortByLatest(a, b);
              if (sort === 'hot') return sortByHot(a, b);
              if (Number(b.rankScore || 0) !== Number(a.rankScore || 0)) {
                return Number(b.rankScore || 0) - Number(a.rankScore || 0);
              }
              return sortByLatest(a, b);
            });
          list = applyMixedForYou(scored, scored.length, recoConfig.familiarityRatio || 0.8);
        }

        const sliced = list.slice(cursor, cursor + limit);
        const nextCursor =
          cursor + sliced.length < list.length ? String(cursor + sliced.length) : null;

        const posts = sliced.map((post) => mapPostForClient(post, { viewerId, db, locale }));
        return {
          ok: true,
          posts,
          tab,
          sort: sort || (tab === 'latest' ? 'latest' : 'for_you'),
          cursor: String(cursor),
          nextCursor,
          viewerContext,
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.get('/stories', async (req: Request, res: Response) => {
    const locale = resolveLocale(req);
    res.json({ ok: true, stories: mapOfficialStoriesForLocale(locale) });
  });

  router.post('/artifact/publish', async (req: Request, res: Response) => {
    try {
      const userId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      ensureAuthenticated(userId);
      const body = (req.body || {}) as any;
      const artifactId = ctx.sanitizeSegment(body.artifactId);
      if (!artifactId) throw new Error('artifactId is required');

      const payload = await ctx.repository.write((db: any) => {
        const user = ensureUserRecord(db, userId);
        db.drafts = db.drafts || {};
        db.posts = db.posts || {};

        const draft = db.drafts[artifactId];
        if (!draft || draft.userId !== userId) {
          throw new Error('draft not found');
        }

        const releaseId = makeId('release');
        const postId = makeId('post');
        const display = getUserDisplay(userId, body);
        const tags = Array.isArray(draft?.config?.role?.tags)
          ? draft.config.role.tags.slice(0, 8)
          : ['ugc'];

        const post = {
          id: postId,
          userId,
          userName: display.userName,
          userAvatar: display.userAvatar,
          imageUrl: String(
            body.imageUrl ||
              draft.previewImages?.[0] ||
              '/Assets/life-theater/life-theater-bg-midlife-placeholder.png',
          ),
          title: String(body.title || draft.title || 'Untitled Story').trim(),
          generationData: {
            prompt: draft.intent || '',
            seed: String(draft.seed || ''),
            style: draft.style || '',
          },
          tags,
          placedStickers: [],
          echoesCount: 0,
          echoBreakdown: emptyEchoBreakdown(),
          giftCount: 0,
          likesCount: 0,
          reviewState: 'pending',
          rankScore: 0,
          createdAt: now(),
          updatedAt: now(),
          visibility: 'public',
          releaseId,
          artifactId,
        };

        const lightReview = lightweightModerationCheck(post);
        if (!lightReview.pass) {
          throw new Error(`Publish blocked: ${lightReview.reason}`);
        }

        db.posts[postId] = post;
        draft.lastReleaseId = releaseId;
        draft.publishedPostId = postId;
        draft.visibility = 'public';
        user.updatedAt = now();

        queueModerationReview(db, postId, 'publish');
        addXp(db, userId, XP_EVENT.publish, 'publish_post', { postId });
        syncBadgesForUser(db, userId);

        return {
          ok: true,
          userId,
          post: mapPostForClient(post, { viewerId: userId, db }),
          wallet: snapshotWallet(user.wallet),
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/lounge/publish-ending', async (req: Request, res: Response) => {
    try {
      const userId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      const locale = resolveLocale(req);
      ensureAuthenticated(userId);
      const body = (req.body || {}) as any;

      const projectId = ctx.sanitizeSegment(body.projectId || body.seriesId);
      const endingId = ctx.sanitizeSegment(body.endingId);
      const endingType = String(body.endingType || 'NORMAL_END')
        .trim()
        .replace(/[^A-Za-z0-9_]/g, '_')
        .toUpperCase();
      const endingTitle = String(body.endingTitle || '')
        .trim()
        .slice(0, 96);
      const endingText = String(body.endingText || '')
        .trim()
        .slice(0, 260);
      const seriesTitle = String(body.seriesTitle || projectId || 'Life Theater')
        .trim()
        .slice(0, 80);
      const fallbackOfficialCover = getOfficialStoryById(projectId)?.coverImage || '';
      const coverImageUrl = String(
        body.coverImageUrl ||
          fallbackOfficialCover ||
          '/Assets/life-theater/life-theater-bg-midlife-placeholder.png',
      ).trim();

      if (!endingId) throw new Error('endingId is required');
      if (!endingTitle) throw new Error('endingTitle is required');

      const payload = await ctx.repository.write((db: any) => {
        db.posts = db.posts || {};
        const user = ensureUserRecord(db, userId) as any;
        const displayName = user.displayName || `creator_${userId.slice(0, 6)}`;
        const avatar = user.avatar || DEFAULT_AVATARS[userId.length % DEFAULT_AVATARS.length];

        const existed = (Object.values(db.posts) as any[]).find(
          (post) =>
            post &&
            post.userId === userId &&
            post.sourceType === 'ending_share' &&
            post.endingId === endingId &&
            String(post.seriesId || '') === String(projectId || ''),
        );
        if (existed) {
          return {
            ok: true,
            userId,
            idempotent: true,
            post: mapPostForClient(existed, { viewerId: userId, db, locale }),
          };
        }

        const postId = makeId('post');
        const title = `${seriesTitle} · ${endingTitle}`.slice(0, 128);
        const post = {
          id: postId,
          userId,
          userName: displayName,
          userAvatar: avatar,
          imageUrl: coverImageUrl,
          title,
          generationData: {
            prompt: endingText || endingTitle,
            seed: endingId,
            style: endingType,
          },
          tags: Array.from(
            new Set([
              'ending_share',
              'ugc',
              'ending',
              String(projectId || '').toLowerCase(),
              String(endingType || '').toLowerCase(),
            ]),
          )
            .filter(Boolean)
            .slice(0, 8),
          placedStickers: [],
          echoesCount: 0,
          echoBreakdown: emptyEchoBreakdown(),
          giftCount: 0,
          likesCount: 0,
          reviewState: 'pending',
          rankScore: 0,
          createdAt: now(),
          updatedAt: now(),
          visibility: 'public',
          releaseId: makeId('ending_release'),
          artifactId: null,
          seriesId: projectId || null,
          sourceType: 'ending_share',
          endingId,
          endingType,
          endingTitle,
          endingText,
        };

        const lightReview = lightweightModerationCheck(post);
        if (!lightReview.pass) {
          throw new Error(`Publish blocked: ${lightReview.reason}`);
        }

        db.posts[postId] = post;
        queueModerationReview(db, postId, 'ending_publish');
        addXp(db, userId, XP_EVENT.publish, 'publish_ending_share', {
          postId,
          endingId,
          projectId,
        });
        syncBadgesForUser(db, userId);

        return {
          ok: true,
          userId,
          idempotent: false,
          post: mapPostForClient(post, { viewerId: userId, db, locale }),
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  const handleMoodInteraction = async (req: Request, res: Response) => {
    try {
      const userId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      const locale = resolveLocale(req);
      ensureAuthenticated(userId);
      const body = (req.body || {}) as any;
      const postId = ctx.sanitizeSegment(body.postId);
      const echoType = normalizeEchoType(body.echoType || body.moodType);
      if (!postId) throw new Error('postId is required');

      const payload = await ctx.repository.write((db: any) => {
        ensureCounterStore(db);
        db.posts = db.posts || {};
        db.interactions.echoes = db.interactions.echoes || {};

        const post = db.posts[postId];
        if (!post) throw new Error('post not found');
        if (isBlockedEither(db, userId, post.userId)) throw new Error('Interaction blocked');

        const hour = hourBucket();
        const day = dayBucket();
        const perPostHour = bumpRate(
          db.interactions.rate,
          `echo:post:${userId}:${postId}`,
          6,
          hour,
          3600_000,
        );
        const perDay = bumpRate(
          db.interactions.rate,
          `echo:day:${userId}`,
          200,
          day,
          24 * 3600_000,
        );

        const interactionKey = `${userId}:${postId}:${echoType}`;
        const existing = db.interactions.echoes[interactionKey];

        post.echoBreakdown = {
          ...emptyEchoBreakdown(),
          ...(post.echoBreakdown || {}),
        };

        if (!existing) {
          db.interactions.echoes[interactionKey] = {
            id: makeId('echo'),
            userId,
            postId,
            echoType,
            createdAt: now(),
          };
          post.echoBreakdown[echoType] = Number(post.echoBreakdown[echoType] || 0) + 1;
          post.echoesCount = Number(post.echoesCount || 0) + 1;
          post.updatedAt = now();

          addXp(db, post.userId, XP_EVENT.gotEcho, 'receive_echo', { postId, echoType });
          syncBadgesForUser(db, post.userId);

          if (post.userId !== userId) {
            const fromUser = ensureUserRecord(db, userId) as any;
            createNotification(
              db,
              post.userId,
              'echo',
              '收到回响',
              `${fromUser.displayName} 对你的作品发送了 ${ECHO_TYPES[echoType]} 回响`,
              { postId, echoType, fromUserId: userId },
            );
          }
        }

        return {
          ok: true,
          userId,
          post: mapPostForClient(post, { viewerId: userId, db, locale }),
          idempotent: Boolean(existing),
          rateLimit: {
            postHourRemaining: perPostHour.remaining,
            dayRemaining: perDay.remaining,
            resetAt: Math.min(perPostHour.resetAt, perDay.resetAt),
          },
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  };

  router.post('/social/echo', handleMoodInteraction);
  router.post('/social/mood', handleMoodInteraction);

  router.post('/social/gift', async (req: Request, res: Response) => {
    try {
      const senderId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      const locale = resolveLocale(req);
      ensureAuthenticated(senderId);
      const body = (req.body || {}) as any;
      const postId = ctx.sanitizeSegment(body.postId);
      const stickerId = ctx.sanitizeSegment(body.stickerId);
      if (!postId || !stickerId) throw new Error('postId and stickerId are required');

      const payload = await ctx.repository.write((db: any) => {
        ensureCounterStore(db);
        db.posts = db.posts || {};
        db.interactions.gifts = db.interactions.gifts || {};

        const post = db.posts[postId];
        if (!post) throw new Error('post not found');

        const receiverId = String(post.userId || '').trim();
        if (!receiverId) throw new Error('post receiver not found');
        if (isBlockedEither(db, senderId, receiverId)) throw new Error('Interaction blocked');

        const hour = hourBucket();
        const day = dayBucket();
        const perPostHour = bumpRate(
          db.interactions.rate,
          `gift:post:${senderId}:${postId}`,
          3,
          hour,
          3600_000,
        );
        const perDay = bumpRate(
          db.interactions.rate,
          `gift:day:${senderId}`,
          30,
          day,
          24 * 3600_000,
        );

        const sender = ensureUserRecord(db, senderId) as any;
        const receiver = ensureUserRecord(db, receiverId);

        const senderCount = Number(sender.wallet.inventory[stickerId] || 0);
        if (senderCount <= 0) {
          throw new Error('Insufficient sticker inventory');
        }

        sender.wallet.inventory[stickerId] = senderCount - 1;
        if (sender.wallet.inventory[stickerId] <= 0) {
          delete sender.wallet.inventory[stickerId];
        }
        receiver.wallet.inventory[stickerId] =
          Number(receiver.wallet.inventory[stickerId] || 0) + 1;

        bumpInventoryVersion(sender.wallet);
        bumpWalletVersion(sender.wallet);
        bumpInventoryVersion(receiver.wallet);
        bumpWalletVersion(receiver.wallet);

        const emoji = (STICKERS as any)[stickerId]?.emoji || '✨';
        const placed = {
          id: makeId('gift'),
          stickerId,
          emoji,
          x: 30 + Math.floor(Math.random() * 40),
          y: 30 + Math.floor(Math.random() * 40),
          size: 42 + Math.floor(Math.random() * 14),
          rotation: -12 + Math.floor(Math.random() * 24),
          zIndex: 10 + Math.floor(Math.random() * 6),
        };
        post.placedStickers = Array.isArray(post.placedStickers) ? post.placedStickers : [];
        post.placedStickers.push(placed);
        if (post.placedStickers.length > 60) {
          post.placedStickers = post.placedStickers.slice(post.placedStickers.length - 60);
        }
        post.giftCount = Number(post.giftCount || 0) + 1;
        post.updatedAt = now();

        const giftTxnId = makeId('gift_txn');
        db.interactions.gifts[giftTxnId] = {
          id: giftTxnId,
          postId,
          senderId,
          receiverId,
          stickerId,
          createdAt: now(),
        };

        addXp(db, senderId, XP_EVENT.sentGift, 'send_gift', { postId, receiverId, stickerId });
        addXp(db, receiverId, XP_EVENT.gotGift, 'receive_gift', { postId, senderId, stickerId });
        syncBadgesForUser(db, senderId);
        syncBadgesForUser(db, receiverId);

        if (receiverId !== senderId) {
          createNotification(
            db,
            receiverId,
            'gift',
            '收到贴纸礼物',
            `${sender.displayName} 给你送出了一张 ${emoji} 贴纸`,
            { postId, fromUserId: senderId, stickerId },
          );
        }

        return {
          ok: true,
          senderId,
          receiverId,
          post: mapPostForClient(post, { viewerId: senderId, db, locale }),
          senderWallet: snapshotWallet(sender.wallet),
          rateLimit: {
            postHourRemaining: perPostHour.remaining,
            dayRemaining: perDay.remaining,
            resetAt: Math.min(perPostHour.resetAt, perDay.resetAt),
          },
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/social/follow', async (req: Request, res: Response) => {
    try {
      const followerId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      ensureAuthenticated(followerId);
      const body = (req.body || {}) as any;
      const targetUserId = ctx.sanitizeSegment(body.targetUserId);
      if (!targetUserId) throw new Error('targetUserId is required');
      if (targetUserId === followerId) throw new Error('Cannot follow yourself');

      const payload = await ctx.repository.write((db: any) => {
        ensureRelations(db);
        ensureCounterStore(db);
        ensureUserRecord(db, targetUserId);
        ensureUserRecord(db, followerId);

        if (isBlockedEither(db, followerId, targetUserId)) {
          throw new Error('Follow blocked');
        }

        const day = dayBucket();
        bumpRate(db.relations.followRate, `follow:day:${followerId}`, 200, day, 24 * 3600_000);

        const key = followKey(followerId, targetUserId);
        const existing = db.relations.follows[key];
        if (!existing) {
          db.relations.follows[key] = {
            id: makeId('follow'),
            followerId,
            targetUserId,
            createdAt: now(),
          };
          updateRelationCounters(db, followerId);
          updateRelationCounters(db, targetUserId);
          addXp(db, targetUserId, XP_EVENT.newFollower, 'new_follower', { followerId });
          syncBadgesForUser(db, targetUserId);
          const followerProfile = ensureUserRecord(db, followerId) as any;
          createNotification(
            db,
            targetUserId,
            'follow',
            '新增关注',
            `${followerProfile.displayName} 关注了你`,
            { fromUserId: followerId },
          );
        }

        return {
          ok: true,
          followerId,
          targetUserId,
          isFollowing: true,
          counters: {
            follower: getRelationCounters(db, followerId),
            target: getRelationCounters(db, targetUserId),
          },
          idempotent: Boolean(existing),
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/social/unfollow', async (req: Request, res: Response) => {
    try {
      const followerId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      ensureAuthenticated(followerId);
      const body = (req.body || {}) as any;
      const targetUserId = ctx.sanitizeSegment(body.targetUserId);
      if (!targetUserId) throw new Error('targetUserId is required');

      const payload = await ctx.repository.write((db: any) => {
        ensureRelations(db);
        const key = followKey(followerId, targetUserId);
        const existing = db.relations.follows[key];
        if (existing) {
          delete db.relations.follows[key];
          updateRelationCounters(db, followerId);
          updateRelationCounters(db, targetUserId);
        }

        return {
          ok: true,
          followerId,
          targetUserId,
          isFollowing: false,
          counters: {
            follower: getRelationCounters(db, followerId),
            target: getRelationCounters(db, targetUserId),
          },
          idempotent: !existing,
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/social/block', async (req: Request, res: Response) => {
    try {
      const blockerId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      ensureAuthenticated(blockerId);
      const body = (req.body || {}) as any;
      const targetUserId = ctx.sanitizeSegment(body.targetUserId);
      if (!targetUserId) throw new Error('targetUserId is required');
      if (targetUserId === blockerId) throw new Error('Cannot block yourself');

      const payload = await ctx.repository.write((db: any) => {
        ensureRelations(db);
        ensureUserRecord(db, blockerId);
        ensureUserRecord(db, targetUserId);

        const key = blockKey(blockerId, targetUserId);
        const existing = db.relations.blocks[key];
        if (!existing) {
          db.relations.blocks[key] = {
            id: makeId('block'),
            blockerId,
            targetUserId,
            createdAt: now(),
          };
        }

        delete db.relations.follows[followKey(blockerId, targetUserId)];
        delete db.relations.follows[followKey(targetUserId, blockerId)];
        updateRelationCounters(db, blockerId);
        updateRelationCounters(db, targetUserId);

        return {
          ok: true,
          blockerId,
          targetUserId,
          isBlocked: true,
          idempotent: Boolean(existing),
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/social/unblock', async (req: Request, res: Response) => {
    try {
      const blockerId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      ensureAuthenticated(blockerId);
      const body = (req.body || {}) as any;
      const targetUserId = ctx.sanitizeSegment(body.targetUserId);
      if (!targetUserId) throw new Error('targetUserId is required');

      const payload = await ctx.repository.write((db: any) => {
        ensureRelations(db);
        const key = blockKey(blockerId, targetUserId);
        const existing = db.relations.blocks[key];
        if (existing) delete db.relations.blocks[key];
        return {
          ok: true,
          blockerId,
          targetUserId,
          isBlocked: false,
          idempotent: !existing,
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/social/report', async (req: Request, res: Response) => {
    try {
      const reporterId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      ensureAuthenticated(reporterId);
      const body = (req.body || {}) as any;
      const postId = ctx.sanitizeSegment(body.postId);
      const targetUserId = ctx.sanitizeSegment(body.targetUserId);
      const reason = String(body.reason || '').trim();
      const detail = String(body.detail || '').trim();
      if (!postId && !targetUserId) throw new Error('postId or targetUserId is required');
      if (!reason) throw new Error('reason is required');

      const payload = await ctx.repository.write((db: any) => {
        db.reports = db.reports || {};
        db.reports.items = db.reports.items || {};
        db.moderation = db.moderation || {};
        db.moderation.queue = db.moderation.queue || {};

        const reportId = makeId('report');
        const report = {
          id: reportId,
          reporterId,
          postId: postId || null,
          targetUserId: targetUserId || null,
          reason,
          detail,
          status: 'open',
          createdAt: now(),
          updatedAt: now(),
        };
        db.reports.items[reportId] = report;

        const queueId = makeId('review');
        db.moderation.queue[queueId] = {
          id: queueId,
          source: 'report',
          postId: postId || null,
          reportId,
          status: 'pending',
          createdAt: now(),
        };

        createNotification(
          db,
          reporterId,
          'report_result',
          '举报已提交',
          '我们已收到你的举报，会尽快处理。',
          { reportId },
        );

        return {
          ok: true,
          reporterId,
          report,
          queueId,
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.get('/lounge/profile/:userId', async (req: Request, res: Response) => {
    try {
      const viewerId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      const locale = resolveLocale(req);
      const params = (req.params || {}) as Record<string, string>;
      const targetUserId = ctx.sanitizeSegment(params.userId);
      if (!targetUserId) throw new Error('userId is required');

      const payload = await ctx.repository.write((db: any) => {
        ensureOfficialShowcasePosts(db);
        ensureRelations(db);
        const user = ensureUserRecord(db, targetUserId) as any;
        syncBadgesForUser(db, targetUserId);

        const posts = (Object.values(db.posts || {}) as any[]).filter(
          (post) => post.userId === targetUserId,
        );
        const publicPosts = posts.filter(
          (post) => post.visibility === 'public' && post.reviewState !== 'rejected',
        );
        const totalEchoes = publicPosts.reduce(
          (sum, post) => sum + Number(post.echoesCount || 0),
          0,
        );
        const totalGifts = publicPosts.reduce((sum, post) => sum + Number(post.giftCount || 0), 0);
        const moodPortrait = buildMoodPortraitFromPosts(publicPosts);
        const xp = getUserXp(db, targetUserId);
        const level = getLevelFromXp(xp);

        return {
          ok: true,
          profile: {
            userId: targetUserId,
            userName: user.displayName || `creator_${targetUserId.slice(0, 6)}`,
            userAvatar:
              user.avatar || DEFAULT_AVATARS[targetUserId.length % DEFAULT_AVATARS.length],
            hiddenMode: Boolean(user.hiddenMode),
            followers: countFollowers(db, targetUserId),
            following: countFollowing(db, targetUserId),
            totalPosts: publicPosts.length,
            totalEchoes,
            totalGifts,
            xp,
            level: level.id,
            badges: getUserBadges(db, targetUserId),
            moodPortrait,
            isFollowing:
              viewerId !== 'guest_user' ? isFollowing(db, viewerId, targetUserId) : false,
            isBlocked: viewerId !== 'guest_user' ? isBlockedBy(db, viewerId, targetUserId) : false,
            locale,
          },
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.get('/lounge/profile/:userId/posts', async (req: Request, res: Response) => {
    try {
      const viewerId = resolveUserId(req as AuthedRequest, ctx.sanitizeSegment);
      const locale = resolveLocale(req);
      const params = (req.params || {}) as Record<string, string>;
      const targetUserId = ctx.sanitizeSegment(params.userId);
      if (!targetUserId) throw new Error('userId is required');

      const query = (req.query || {}) as Record<string, unknown>;
      const limit = normalizeLimit(query.limit, 20, 50);
      const cursor = normalizeCursor(query.cursor);

      const payload = await ctx.repository.write((db: any) => {
        ensureOfficialShowcasePosts(db);
        const list = (Object.values(db.posts || {}) as any[])
          .filter((post) => post.userId === targetUserId)
          .filter((post) => enforceVisibilityForViewer(db, post, viewerId))
          .sort(sortByLatest);

        const sliced = list.slice(cursor, cursor + limit);
        const nextCursor =
          cursor + sliced.length < list.length ? String(cursor + sliced.length) : null;

        return {
          ok: true,
          posts: sliced.map((post) => mapPostForClient(post, { viewerId, db, locale })),
          cursor: String(cursor),
          nextCursor,
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  app.use('/api/mobile', router);
}
