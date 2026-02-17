
import type { LoungePost } from '../types';
import { ALL_LOUNGE_POSTS } from '../data/lounge';
import {
  fetchCommunityFeed,
  giftSticker as giftStickerApi,
  publishArtifact,
  sendEcho,
} from './api/endpoints';
import type { CommunityPost } from './api/types';

function mapPost(input: CommunityPost): LoungePost {
  const visibility = input.visibility === 'private' ? 'private' : 'public';
  return {
    id: input.id,
    userId: input.userId,
    userName: input.userName,
    userAvatar: input.userAvatar,
    imageUrl: input.imageUrl,
    title: input.title,
    generationData: {
      prompt: input.generationData?.prompt || '',
      seed: input.generationData?.seed || '',
      lora: input.generationData?.lora,
      style: input.generationData?.style,
    },
    placedStickers: Array.isArray(input.placedStickers) ? input.placedStickers : [],
    echoesCount: Number(input.echoesCount || 0),
    likesCount: Number(input.likesCount || 0),
    createdAt: Number(input.createdAt || Date.now()),
    updatedAt: Number(input.updatedAt || Date.now()),
    visibility,
  };
}

export const loungeService = {
  async getPosts(sort: 'latest' | 'hot' = 'latest'): Promise<LoungePost[]> {
    try {
      const response = await fetchCommunityFeed(sort);
      return response.posts.map(mapPost);
    } catch (error) {
      // Fallback to local seed so the page remains playable offline.
      await new Promise((resolve) => setTimeout(resolve, 200));
      return [...ALL_LOUNGE_POSTS];
    }
  },

  async publishArtifact(input: { artifactId: string; title?: string; imageUrl?: string }): Promise<LoungePost> {
    const response = await publishArtifact(input);
    return mapPost(response.post);
  },

  async echo(postId: string, echoType: string) {
    return sendEcho({ postId, echoType });
  },

  async giftSticker(postId: string, stickerId: string) {
    return giftStickerApi({ postId, stickerId });
  }
};
