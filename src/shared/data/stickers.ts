import { Sticker, GachaPack } from '../types';

export const ALL_STICKERS: Sticker[] = [
  // Cozy Pack
  {
    id: 's-tea',
    packId: 'p-cozy',
    name: 'Morning Tea',
    emoji: '🍵',
    rarity: 'N',
    visualStyle: 'bg-green-50',
  },
  {
    id: 's-cloud',
    packId: 'p-cozy',
    name: 'Fluffy Cloud',
    emoji: '☁️',
    rarity: 'N',
    visualStyle: 'bg-blue-50',
  },
  {
    id: 's-book',
    packId: 'p-cozy',
    name: 'Old Book',
    emoji: '📖',
    rarity: 'R',
    visualStyle: 'bg-amber-50',
  },
  {
    id: 's-fox',
    packId: 'p-cozy',
    name: 'Sleeping Fox',
    emoji: '🦊',
    rarity: 'SSR',
    visualStyle: 'bg-orange-100',
  },

  // Cyber Pack
  {
    id: 's-disk',
    packId: 'p-cyber',
    name: 'Floppy Disk',
    emoji: '💾',
    rarity: 'N',
    visualStyle: 'bg-indigo-50',
  },
  {
    id: 's-bot',
    packId: 'p-cyber',
    name: 'Mini Bot',
    emoji: '🤖',
    rarity: 'R',
    visualStyle: 'bg-slate-200',
  },
  {
    id: 's-alien',
    packId: 'p-cyber',
    name: 'Pixel Alien',
    emoji: '👾',
    rarity: 'SR',
    visualStyle: 'bg-purple-100',
  },
  {
    id: 's-hacker',
    packId: 'p-cyber',
    name: 'Neon Cat',
    emoji: '🐱‍💻',
    rarity: 'SP',
    visualStyle: 'bg-black text-green-400',
  },

  // City Lights
  { id: 's-taxi', packId: 'p-city', name: 'Yellow Cab', emoji: '🚕', rarity: 'N' },
  { id: 's-ramen', packId: 'p-city', name: 'Late Ramen', emoji: '🍜', rarity: 'R' },
  { id: 's-tower', packId: 'p-city', name: 'Tokyo Tower', emoji: '🗼', rarity: 'SSR' },
];

export const GACHA_PACKS: GachaPack[] = [
  {
    id: 'p-daily',
    name: 'Daily Free',
    price: 0,
    currency: 'sparks',
    description: 'A small gift for your journey.',
    icon: '📦',
    style: { bg: '#E6DCC3', accent: '#8D6E63', foil: false },
    pool: ['s-tea', 's-cloud', 's-disk', 's-taxi'],
    rates: { N: 0.8, R: 0.15, SR: 0.04, SSR: 0.009, SP: 0.001 },
  },
  {
    id: 'p-cozy',
    name: 'Cozy Vibes',
    price: 100,
    currency: 'sparks',
    description: 'Warmth for your digital soul.',
    icon: '🧶',
    style: { bg: '#FEF3C7', accent: '#F59E0B', foil: true },
    pool: ['s-tea', 's-cloud', 's-book', 's-fox'],
    rates: { N: 0.6, R: 0.25, SR: 0.1, SSR: 0.04, SP: 0.01 },
  },
  {
    id: 'p-cyber',
    name: 'Neon Dreams',
    price: 150,
    currency: 'sparks',
    description: 'Glitchy aesthetics from 2077.',
    icon: '🌆',
    style: { bg: '#E0E7FF', accent: '#6366F1', foil: true },
    pool: ['s-disk', 's-bot', 's-alien', 's-hacker'],
    rates: { N: 0.55, R: 0.25, SR: 0.12, SSR: 0.06, SP: 0.02 },
  },
];
