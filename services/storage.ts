
import { MetaData } from '../types';

const KEY = 'nexus_sv_founder_v1';

const DEFAULT_META: MetaData = {
  coins: 0,
  sparks: 100, // Give some starter sparks
  unlockedRoles: ['role_default'],
  unlockedEndings: [],
  unlockedRelics: [],
  collectedArtifacts: [],
  likedStories: [],
  preferredViewMode: 'grid',
  inventory: {},
  lastDailyGacha: 0
};

export const saveMeta = (data: MetaData) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (e) {
    console.error("Save failed", e);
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
      return { ...DEFAULT_META, ...parsed };
    }
  } catch (e) {
    console.error("Load failed", e);
  }
  return DEFAULT_META;
};
