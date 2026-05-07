import { LoungePost } from '../types';

const USER_AVATARS = [
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Aria',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Sion',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Lilly',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Momo',
];

export const ALL_LOUNGE_POSTS: LoungePost[] = [
  {
    id: 'l-1',
    userId: 'u1',
    userName: 'CozyPixel',
    userAvatar: USER_AVATARS[0],
    imageUrl:
      'https://images.unsplash.com/photo-1541562232579-512a21360020?auto=format&fit=crop&w=600&q=80',
    title: 'Midnight Library',
    generationData: {
      prompt:
        'Isometric tea cup, miniature library inside, glowing books, dark wood, volumetric lighting, magical atmosphere',
      seed: '428812',
      style: 'Ghibli Realism',
    },
    placedStickers: [
      { id: 'ps-1', emoji: '🔥', x: 20, y: 30 },
      { id: 'ps-2', emoji: '❤️', x: 80, y: 70 },
    ],
  },
  {
    id: 'l-2',
    userId: 'u2',
    userName: 'NeonDreamer',
    userAvatar: USER_AVATARS[1],
    imageUrl:
      'https://images.unsplash.com/photo-1578632292335-df3abbb0d586?auto=format&fit=crop&w=600&q=80',
    title: 'Ramen Cyberpunk',
    generationData: {
      prompt:
        'Futuristic ramen shop, neon signs, wet asphalt, pink and cyan lighting, hyper-detailed, synthwave vibe',
      seed: '99201',
      lora: 'cyberpunk_xl_v2',
    },
    placedStickers: [{ id: 'ps-3', emoji: '🔥', x: 50, y: 50 }],
  },
];
