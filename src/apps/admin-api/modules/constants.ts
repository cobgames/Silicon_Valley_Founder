// admin-api/modules/constants.ts — depth: src/apps/admin-api/modules
// Pure data + a small helper. Keep this file dependency-free.

export type StickerRarity = 'N' | 'R' | 'SR' | 'SSR' | 'SP';

export interface Sticker {
  id: string;
  name: string;
  emoji: string;
  rarity: StickerRarity;
}

export interface SparkPack {
  amountRmb: number;
  sparks: number;
}

export interface GachaPack {
  id: string;
  price1: number;
  price10: number;
  dailyFree: boolean;
  pool: string[];
}

export type AssetRegenerateKind =
  | 'card_text'
  | 'ending_text'
  | 'stat_text'
  | 'card_image'
  | 'ending_image'
  | 'role_image';

export const MEMBERSHIP_MONTHLY_SPARKS = {
  wanderer: 180,
  resident: 600,
  architect: 1800,
} as const;

export const SPARK_PACKS: Record<string, SparkPack> = {
  pack_12_120: { amountRmb: 12, sparks: 120 },
  pack_30_330: { amountRmb: 30, sparks: 330 },
  pack_68_800: { amountRmb: 68, sparks: 800 },
  pack_128_1600: { amountRmb: 128, sparks: 1600 },
};

export const STORYPACK_COST = 60;

export const ASSET_REGENERATE_COST: Record<AssetRegenerateKind, number> = {
  card_text: 2,
  ending_text: 3,
  stat_text: 3,
  card_image: 6,
  ending_image: 8,
  role_image: 10,
};

export const STICKER_MINT_COST = 30;

export const GACHA_PACKS: Record<string, GachaPack> = {
  p_daily: {
    id: 'p_daily',
    price1: 0,
    price10: 0,
    dailyFree: true,
    pool: ['s-tea', 's-cloud', 's-disk', 's-taxi'],
  },
  p_cozy: {
    id: 'p_cozy',
    price1: 20,
    price10: 180,
    dailyFree: false,
    pool: ['s-tea', 's-cloud', 's-book', 's-fox'],
  },
  p_cyber: {
    id: 'p_cyber',
    price1: 20,
    price10: 180,
    dailyFree: false,
    pool: ['s-disk', 's-bot', 's-alien', 's-hacker'],
  },
  p_city: {
    id: 'p_city',
    price1: 20,
    price10: 180,
    dailyFree: false,
    pool: ['s-taxi', 's-ramen', 's-tower'],
  },
};

export const STICKERS: Record<string, Sticker> = {
  's-tea': { id: 's-tea', name: 'Morning Tea', emoji: '🍵', rarity: 'N' },
  's-cloud': { id: 's-cloud', name: 'Fluffy Cloud', emoji: '☁️', rarity: 'N' },
  's-book': { id: 's-book', name: 'Old Book', emoji: '📖', rarity: 'R' },
  's-fox': { id: 's-fox', name: 'Sleeping Fox', emoji: '🦊', rarity: 'SSR' },
  's-disk': { id: 's-disk', name: 'Floppy Disk', emoji: '💾', rarity: 'N' },
  's-bot': { id: 's-bot', name: 'Mini Bot', emoji: '🤖', rarity: 'R' },
  's-alien': { id: 's-alien', name: 'Pixel Alien', emoji: '👾', rarity: 'SR' },
  's-hacker': { id: 's-hacker', name: 'Neon Cat', emoji: '🐱‍💻', rarity: 'SP' },
  's-taxi': { id: 's-taxi', name: 'Yellow Cab', emoji: '🚕', rarity: 'N' },
  's-ramen': { id: 's-ramen', name: 'Late Ramen', emoji: '🍜', rarity: 'R' },
  's-tower': { id: 's-tower', name: 'City Tower', emoji: '🗼', rarity: 'SSR' },
};

export function pickRandomSticker(pool: string[]): Sticker | null {
  if (!Array.isArray(pool) || pool.length === 0) return null;
  const idx = Math.floor(Math.random() * pool.length);
  return STICKERS[pool[idx]] || null;
}
