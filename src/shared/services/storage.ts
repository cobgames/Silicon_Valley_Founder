import { MetaData } from '../types';

const KEY = 'nexus_sv_founder_v1';

const DEFAULT_META: MetaData = {
  coins: 0,
  sparks: 100, // Give some starter sparks
  freeQuota: {
    storyPack: 1,
    previewImages: 2,
  },
  walletVersion: 1,
  unlockedRoles: ['role_default'],
  unlockedEndings: [],
  unlockedRelics: [],
  collectedArtifacts: [],
  likedStories: [],
  preferredViewMode: 'grid',
  inventory: {},
  inventoryVersion: 1,
  membershipExpiresAt: null,
  lastDailyGacha: 0,
};

export const saveMeta = (data: MetaData) => {
  try {
    // 本地仅作为离线缓存，线上以服务端钱包状态为准。
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Save failed', e);
  }
};

export const loadMeta = (): MetaData => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Migration: If inventory was array, convert to object
      if (Array.isArray(parsed.inventory?.stickers)) {
        const newInv: Record<string, number> = {};
        parsed.inventory.stickers.forEach((s: string) => {
          newInv[s] = (newInv[s] || 0) + 1;
        });
        parsed.inventory = newInv;
      }
      const merged = { ...DEFAULT_META, ...parsed };
      merged.freeQuota = {
        ...DEFAULT_META.freeQuota,
        ...(parsed.freeQuota && typeof parsed.freeQuota === 'object' ? parsed.freeQuota : {}),
      };
      merged.inventory =
        parsed.inventory && typeof parsed.inventory === 'object'
          ? parsed.inventory
          : { ...DEFAULT_META.inventory };
      return merged;
    }
  } catch (e) {
    console.error('Load failed', e);
  }
  return DEFAULT_META;
};
