import { StoryCardData } from '../types';
import { resolveOfficialProjectCover, resolveOfficialProjectTitle } from '@core/platformAssets';

export const MOCK_FEATURED: StoryCardData[] = [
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
    id: 'story-7',
    title: 'Cyberpunk Tokyo',
    coverImage:
      'https://images.unsplash.com/photo-1545127398-14699f92334b?auto=format&fit=crop&w=1000&q=80',
    author: { name: 'Kai', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=kai' },
    stats: { heat: 89000, likes: 4500 },
    tags: ['Neon', 'Future', 'Action'],
  },
  {
    id: 'story-12',
    title: 'Summer Ghost',
    coverImage:
      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1000&q=80',
    author: { name: 'Momo', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=momo' },
    stats: { heat: 25000, likes: 1800 },
    tags: ['Nostalgic', 'Healing', 'Summer'],
  },
];
