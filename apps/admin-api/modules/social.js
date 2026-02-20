import express from 'express';
import {
  bumpInventoryVersion,
  bumpWalletVersion,
  ensureUserRecord,
  makeId,
  mutateDb,
  now,
  snapshotWallet,
  toSortedArray,
} from './dataStore.js';
import { STICKERS } from './constants.js';
import { resolveLocale, resolveUserId, sendBadRequest } from './routeHelpers.js';

const DEFAULT_AVATARS = [
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Aria',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Sion',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Lilly',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Momo',
];

const OFFICIAL_STORIES = [
  {
    id: 'renjian-shuangcheng',
    title: {
      'zh-CN': '人间双程',
      'en-US': 'When We Grow Old',
    },
    coverImage: '/Assets/life-theater/life-theater-bg-midlife-placeholder.png',
    author: { name: 'Official Studio', avatar: DEFAULT_AVATARS[0] },
    stats: { heat: 68000, likes: 3200 },
    tags: ['PGC', 'Romance', 'Era'],
  },
  {
    id: 'midlife-reboot',
    title: {
      'zh-CN': '中年再启',
      'en-US': 'Midlife Reboot',
    },
    coverImage: '/Assets/life-theater/life-theater-bg-midlife-placeholder.png',
    author: { name: 'Official Studio', avatar: DEFAULT_AVATARS[1] },
    stats: { heat: 42000, likes: 1200 },
    tags: ['PGC', 'Growth'],
  },
  {
    id: 'sv-founder',
    title: {
      'zh-CN': '硅谷创业者',
      'en-US': 'Silicon Valley Founder',
    },
    coverImage: '/Assets/life-theater/life-theater-bg-sv-placeholder.png',
    author: { name: 'Official Studio', avatar: DEFAULT_AVATARS[2] },
    stats: { heat: 27000, likes: 980 },
    tags: ['PGC', 'Startup'],
  },
  {
    id: 'warring-realms',
    title: {
      'zh-CN': '诸国权谋',
      'en-US': 'Warring Realms',
    },
    coverImage: '/Assets/life-theater/life-theater-bg-warring-placeholder.png',
    author: { name: 'Official Studio', avatar: DEFAULT_AVATARS[3] },
    stats: { heat: 25000, likes: 1800 },
    tags: ['PGC', 'Strategy'],
  },
];

function mapOfficialStoriesForLocale(locale) {
  return OFFICIAL_STORIES.map((story) => {
    const localizedTitle = story.title?.[locale] || story.title?.['zh-CN'] || story.id;
    return {
      ...story,
      title: localizedTitle,
    };
  });
}

function getUserDisplay(userId, body = {}) {
  const provided = String(body.userName || '').trim();
  const short = userId.slice(0, 6);
  return {
    userName: provided || `creator_${short}`,
    userAvatar: String(body.userAvatar || DEFAULT_AVATARS[userId.length % DEFAULT_AVATARS.length]),
  };
}

function ensureSeedPosts(db) {
  db.posts = db.posts || {};
  if (Object.keys(db.posts).length > 0) return;

  const seed = [
    {
      id: 'l-1',
      userId: 'u1',
      userName: 'CozyPixel',
      userAvatar: DEFAULT_AVATARS[0],
      imageUrl: 'https://images.unsplash.com/photo-1541562232579-512a21360020?auto=format&fit=crop&w=600&q=80',
      title: 'Midnight Library',
      generationData: {
        prompt: 'Isometric tea cup, miniature library inside, warm volumetric lighting',
        seed: '428812',
        style: 'Ghibli Realism',
      },
      placedStickers: [
        { id: 'ps-1', emoji: '🔥', x: 20, y: 30 },
        { id: 'ps-2', emoji: '❤️', x: 80, y: 70 },
      ],
      echoesCount: 12,
      likesCount: 4,
      createdAt: now() - 3600_000,
      updatedAt: now() - 1200_000,
      visibility: 'public',
      releaseId: 'seed_release_1',
      artifactId: 'seed_artifact_1',
    },
    {
      id: 'l-2',
      userId: 'u2',
      userName: 'NeonDreamer',
      userAvatar: DEFAULT_AVATARS[1],
      imageUrl: 'https://images.unsplash.com/photo-1578632292335-df3abbb0d586?auto=format&fit=crop&w=600&q=80',
      title: 'Ramen Cyberpunk',
      generationData: {
        prompt: 'Futuristic ramen shop, neon signs, wet asphalt, synthwave mood',
        seed: '99201',
        style: 'Neon',
      },
      placedStickers: [{ id: 'ps-3', emoji: '✨', x: 50, y: 50 }],
      echoesCount: 8,
      likesCount: 6,
      createdAt: now() - 1800_000,
      updatedAt: now() - 600_000,
      visibility: 'public',
      releaseId: 'seed_release_2',
      artifactId: 'seed_artifact_2',
    },
  ];

  seed.forEach((post) => {
    db.posts[post.id] = post;
  });
}

function mapPostForClient(post) {
  return {
    id: post.id,
    userId: post.userId,
    userName: post.userName,
    userAvatar: post.userAvatar,
    imageUrl: post.imageUrl,
    title: post.title,
    generationData: post.generationData || {},
    placedStickers: Array.isArray(post.placedStickers) ? post.placedStickers : [],
    echoesCount: Number(post.echoesCount || 0),
    likesCount: Number(post.likesCount || 0),
    createdAt: Number(post.createdAt || 0),
    updatedAt: Number(post.updatedAt || 0),
    visibility: post.visibility || 'public',
    releaseId: post.releaseId || null,
    artifactId: post.artifactId || null,
  };
}

export function registerSocialRoutes(app, ctx) {
  const router = express.Router();

  router.get('/feed', async (req, res) => {
    try {
      const sort = String(req.query?.sort || 'latest').trim().toLowerCase();
      const feed = await mutateDb(ctx.repoRoot, (db) => {
        ensureSeedPosts(db);
        const list = toSortedArray(db.posts, (a, b) => {
          if (sort === 'hot') {
            const aHot = Number(a.echoesCount || 0) + Number(a.likesCount || 0);
            const bHot = Number(b.echoesCount || 0) + Number(b.likesCount || 0);
            if (bHot !== aHot) return bHot - aHot;
          }
          return Number(b.createdAt || 0) - Number(a.createdAt || 0);
        });
        return list
          .filter((post) => post.visibility === 'public')
          .map(mapPostForClient);
      });

      res.json({ ok: true, posts: feed, sort });
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.get('/stories', async (req, res) => {
    const locale = resolveLocale(req);
    res.json({ ok: true, stories: mapOfficialStoriesForLocale(locale) });
  });

  router.post('/artifact/publish', async (req, res) => {
    try {
      const userId = resolveUserId(req, ctx.sanitizeSegment);
      const artifactId = ctx.sanitizeSegment(req.body?.artifactId);
      if (!artifactId) throw new Error('artifactId is required');

      const payload = await mutateDb(ctx.repoRoot, (db) => {
        const user = ensureUserRecord(db, userId);
        db.drafts = db.drafts || {};
        db.posts = db.posts || {};

        const draft = db.drafts[artifactId];
        if (!draft || draft.userId !== userId) {
          throw new Error('draft not found');
        }

        const releaseId = makeId('release');
        const postId = makeId('post');
        const display = getUserDisplay(userId, req.body || {});
        const post = {
          id: postId,
          userId,
          userName: display.userName,
          userAvatar: display.userAvatar,
          imageUrl: String(req.body?.imageUrl || draft.previewImages?.[0] || '/Assets/life-theater/life-theater-bg-midlife-placeholder.png'),
          title: String(req.body?.title || draft.title || 'Untitled Story').trim(),
          generationData: {
            prompt: draft.intent || '',
            seed: String(draft.seed || ''),
            style: draft.style || '',
          },
          placedStickers: [],
          echoesCount: 0,
          likesCount: 0,
          createdAt: now(),
          updatedAt: now(),
          visibility: 'public',
          releaseId,
          artifactId,
        };

        db.posts[postId] = post;
        draft.lastReleaseId = releaseId;
        draft.publishedPostId = postId;
        draft.visibility = 'public';
        user.updatedAt = now();

        return {
          ok: true,
          userId,
          post: mapPostForClient(post),
          wallet: snapshotWallet(user.wallet),
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/social/echo', async (req, res) => {
    try {
      const userId = resolveUserId(req, ctx.sanitizeSegment);
      const postId = ctx.sanitizeSegment(req.body?.postId);
      const echoType = String(req.body?.echoType || 'spark').trim().toLowerCase();
      if (!postId) throw new Error('postId is required');

      const payload = await mutateDb(ctx.repoRoot, (db) => {
        db.posts = db.posts || {};
        db.interactions = db.interactions || { echoes: {}, gifts: {} };
        db.interactions.echoes = db.interactions.echoes || {};

        const post = db.posts[postId];
        if (!post) throw new Error('post not found');

        const interactionKey = `${userId}:${postId}:${echoType}`;
        const existing = db.interactions.echoes[interactionKey];
        if (!existing) {
          db.interactions.echoes[interactionKey] = {
            id: makeId('echo'),
            userId,
            postId,
            echoType,
            createdAt: now(),
          };
          post.echoesCount = Number(post.echoesCount || 0) + 1;
          post.updatedAt = now();
        }

        return {
          ok: true,
          userId,
          post: mapPostForClient(post),
          idempotent: Boolean(existing),
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  router.post('/social/gift', async (req, res) => {
    try {
      const senderId = resolveUserId(req, ctx.sanitizeSegment);
      const postId = ctx.sanitizeSegment(req.body?.postId);
      const stickerId = ctx.sanitizeSegment(req.body?.stickerId);
      if (!postId || !stickerId) throw new Error('postId and stickerId are required');

      const payload = await mutateDb(ctx.repoRoot, (db) => {
        db.posts = db.posts || {};
        db.interactions = db.interactions || { echoes: {}, gifts: {} };
        db.interactions.gifts = db.interactions.gifts || {};

        const post = db.posts[postId];
        if (!post) throw new Error('post not found');

        const receiverId = String(post.userId || '').trim();
        if (!receiverId) throw new Error('post receiver not found');

        const sender = ensureUserRecord(db, senderId);
        const receiver = ensureUserRecord(db, receiverId);

        const senderCount = Number(sender.wallet.inventory[stickerId] || 0);
        if (senderCount <= 0) {
          throw new Error('Insufficient sticker inventory');
        }

        sender.wallet.inventory[stickerId] = senderCount - 1;
        if (sender.wallet.inventory[stickerId] <= 0) {
          delete sender.wallet.inventory[stickerId];
        }
        receiver.wallet.inventory[stickerId] = Number(receiver.wallet.inventory[stickerId] || 0) + 1;

        bumpInventoryVersion(sender.wallet);
        bumpWalletVersion(sender.wallet);
        bumpInventoryVersion(receiver.wallet);
        bumpWalletVersion(receiver.wallet);

        const emoji = STICKERS[stickerId]?.emoji || '✨';
        const placed = {
          id: makeId('gift'),
          emoji,
          x: 30 + Math.floor(Math.random() * 40),
          y: 30 + Math.floor(Math.random() * 40),
        };
        post.placedStickers = Array.isArray(post.placedStickers) ? post.placedStickers : [];
        post.placedStickers.push(placed);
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

        return {
          ok: true,
          senderId,
          receiverId,
          post: mapPostForClient(post),
          senderWallet: snapshotWallet(sender.wallet),
        };
      });

      res.json(payload);
    } catch (error) {
      sendBadRequest(res, error);
    }
  });

  app.use('/api/mobile', router);
}
