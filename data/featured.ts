
import { StoryCardData } from '../types';

export const MOCK_FEATURED: StoryCardData[] = [
  {
    id: 'renjian-shuangcheng',
    title: '人间双程 · When We Grow Old',
    coverImage: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=1000&q=80',
    author: { name: 'Official', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=official' },
    stats: { heat: 27000, likes: 980 },
    tags: ['PGC', 'Romance', 'Era']
  },
  {
    id: 'sv-founder',
    title: 'Silicon Valley Founder',
    coverImage: 'https://images.unsplash.com/photo-1493723843671-1d655e7d98f0?auto=format&fit=crop&w=1000&q=80',
    author: { name: 'Official', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=official' },
    stats: { heat: 42000, likes: 1200 },
    tags: ['PGC', 'Branching', 'Endings']
  },
  {
    id: 'warring-realms',
    title: '诸国权谋 · Warring Realms',
    coverImage: 'https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&w=1000&q=80',
    author: { name: 'Official', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=official' },
    stats: { heat: 18000, likes: 860 },
    tags: ['PGC', 'Intrigue', 'Dynasty']
  },
  {
    id: 'story-7',
    title: 'Cyberpunk Tokyo',
    coverImage: 'https://images.unsplash.com/photo-1545127398-14699f92334b?auto=format&fit=crop&w=1000&q=80',
    author: { name: 'Kai', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=kai' },
    stats: { heat: 89000, likes: 4500 },
    tags: ['Neon', 'Future', 'Action']
  },
  {
    id: 'story-12',
    title: 'Summer Ghost',
    coverImage: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1000&q=80',
    author: { name: 'Momo', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=momo' },
    stats: { heat: 25000, likes: 1800 },
    tags: ['Nostalgic', 'Healing', 'Summer']
  }
];
