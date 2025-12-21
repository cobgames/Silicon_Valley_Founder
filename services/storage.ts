
import { MetaData } from '../types';

const KEY = 'nexus_sv_founder_v1';

const DEFAULT_META: MetaData = {
  coins: 0,
  sparks: 0,
  unlockedRoles: ['role_default'],
  unlockedEndings: [],
  unlockedRelics: [],
  collectedArtifacts: []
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
    if (raw) return { ...DEFAULT_META, ...JSON.parse(raw) };
  } catch (e) {
    console.error("Load failed", e);
  }
  return DEFAULT_META;
};
