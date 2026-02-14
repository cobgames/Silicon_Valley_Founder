import type { StatKey } from '@/domain/engine/gameTypes';

export const STAT_KEYS: StatKey[] = ['money', 'sanity', 'team', 'hype'];

export function getStatAssetId(statKey: StatKey): string {
  return `stat_${statKey}`;
}

export function parseStatAssetId(assetId: string): StatKey | null {
  const raw = String(assetId || '').trim();
  if (!raw.startsWith('stat_')) return null;
  const key = raw.slice(5) as StatKey;
  return STAT_KEYS.includes(key) ? key : null;
}
