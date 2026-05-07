import { StoryCardData } from '../types';
import type { LocaleCode } from '@shared/i18n/types';
import { resolveOfficialProjectCover, resolveOfficialProjectTitle } from '@core/platformAssets';

const AUTHORS = [
  { name: 'Momo', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=momo' },
  { name: 'Kai', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=kai' },
  { name: 'Lead', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=nexus' },
  { name: 'Luna', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=luna' },
  { name: 'Yuki', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=yuki' },
  { name: 'Sora', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=sora' },
];

const IMAGES = [
  'https://images.unsplash.com/photo-1578632292335-df3abbb0d586',
  'https://images.unsplash.com/photo-1541562232579-512a21360020',
  'https://images.unsplash.com/photo-1528319725582-ddc0b6a1466c',
  'https://images.unsplash.com/photo-1550684848-fac1c5b4e853',
  'https://images.unsplash.com/photo-1533158307587-828f0a76ef46',
  'https://images.unsplash.com/photo-1502134249126-9f3755a50d78',
  'https://images.unsplash.com/photo-1518709268805-4e9042af9f23',
  'https://images.unsplash.com/photo-1545127398-14699f92334b',
  'https://images.unsplash.com/photo-1520034475321-cbe63696469a',
  'https://images.unsplash.com/photo-1493723843671-1d655e7d98f0',
];

const TITLES = [
  'Sunlit Afternoon Story',
  'Neon Rain in Tokyo',
  'The Silent Clock',
  'A li on Love',
  'Beyond the Veil',
  'Whispering Pines',
  'Digital Soul',
  'Catnip Empire',
  'Coffee and Chaos',
  'The Last Train Home',
  'Midnight Library',
  'Summer Ghost',
  'Starry Night Journey',
  'Broken Circuit',
  'Healing Breeze',
  'Urban Legend',
  'Cyber Dreams',
  'Pastel Sky',
  'Forgotten Memories',
  'Electric Heart',
  'Winter Solstice',
  'Emerald Garden',
  'Glitch in Time',
  'Paper Planes',
  'Ocean Echoes',
  'The Alchemist',
  'Neon Samurai',
  'Cozy Corner',
  'Lost in Translation',
  'Parallel World',
  'Moonlight Sonata',
  'Windy Hill',
  'Bittersweet Reality',
  'Pixel Perfect',
  'Golden Hour',
  'Secret Society',
  'Cloud Nine',
  'Under the Bridge',
  'Firefly Forest',
  'Robot Love',
  'Virtual Escape',
  'Ancient Scripts',
  'Future Nostalgia',
  'Rainy Jazz',
  'Manga Life',
  'Dream Catcher',
  'Silent Whisper',
  'Vivid Dreams',
  'Abstract Love',
  'Infinite Horizon',
];

const TAG_POOLS = {
  love: ['Love', 'Romance', 'Heartbreak'],
  daily: ['Healing', 'Daily Life', 'Slice of Life', 'Cozy'],
  fantasy: ['Fantasy', 'Magic', 'Adventure', 'Mystery'],
  all: ['Anime', 'Art', 'Story', 'Vibe', 'Cyberpunk'],
};

export const MOCK_STORIES: StoryCardData[] = Array.from({ length: 50 }).map((_, i) => {
  const author = AUTHORS[i % AUTHORS.length];
  const baseUrl = IMAGES[i % IMAGES.length];
  const categoryKeys = Object.keys(TAG_POOLS).filter((k) => k !== 'all');
  const category = categoryKeys[i % categoryKeys.length];
  const tags = [
    category.charAt(0).toUpperCase() + category.slice(1),
    TAG_POOLS[category as keyof typeof TAG_POOLS][
      Math.floor(Math.random() * TAG_POOLS[category as keyof typeof TAG_POOLS].length)
    ],
    TAG_POOLS.all[Math.floor(Math.random() * TAG_POOLS.all.length)],
  ];

  return {
    id: `story-${i}`,
    title: TITLES[i % TITLES.length],
    coverImage: `${baseUrl}?auto=format&fit=crop&w=800&q=80`,
    author: { ...author },
    stats: {
      heat: 5000 + Math.floor(Math.random() * 50000),
      likes: 200 + Math.floor(Math.random() * 2000),
    },
    tags: Array.from(new Set(tags)),
  };
});

export const MOCK_OFFICIAL_PROJECTS: StoryCardData[] = [
  {
    id: 'renjian-shuangcheng',
    title: resolveOfficialProjectTitle('renjian-shuangcheng', 'zh-CN', '人间双程'),
    coverImage: resolveOfficialProjectCover('renjian-shuangcheng'),
    author: {
      name: 'Official',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=official',
    },
    stats: { heat: 27000, likes: 980 },
    tags: ['PGC', 'Romance', 'Era'],
  },
  {
    id: 'sv-founder',
    title: resolveOfficialProjectTitle('sv-founder', 'zh-CN', '硅谷创业者'),
    coverImage: resolveOfficialProjectCover('sv-founder'),
    author: {
      name: 'Official',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=official',
    },
    stats: { heat: 42000, likes: 1200 },
    tags: ['PGC', 'Branching', 'Endings'],
  },
  {
    id: 'warring-realms',
    title: resolveOfficialProjectTitle('warring-realms', 'zh-CN', '诸国权谋'),
    coverImage: resolveOfficialProjectCover('warring-realms'),
    author: {
      name: 'Official',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=official',
    },
    stats: { heat: 18000, likes: 860 },
    tags: ['PGC', 'Intrigue', 'Dynasty'],
  },
  {
    id: 'midlife-reboot',
    title: resolveOfficialProjectTitle('midlife-reboot', 'zh-CN', '中年再启'),
    coverImage: resolveOfficialProjectCover('midlife-reboot'),
    author: {
      name: 'Official',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=official',
    },
    stats: { heat: 15000, likes: 640 },
    tags: ['PGC', 'Reboot', 'Realism'],
  },
];

export const MOCK_STORIES_WITH_PROJECTS: StoryCardData[] = [
  ...MOCK_OFFICIAL_PROJECTS,
  ...MOCK_STORIES,
];

export function localizeOfficialStoryTitle(storyId: string, locale: LocaleCode): string | null {
  return resolveOfficialProjectTitle(storyId, locale, '') || null;
}

export function localizeStoryCards(cards: StoryCardData[], locale: LocaleCode): StoryCardData[] {
  return cards.map((card) => {
    const localizedTitle = localizeOfficialStoryTitle(card.id, locale);
    if (!localizedTitle) return card;
    return {
      ...card,
      title: localizedTitle,
    };
  });
}
