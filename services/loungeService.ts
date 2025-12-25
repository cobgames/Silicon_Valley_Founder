
import { LoungePost } from '../types';
import { ALL_LOUNGE_POSTS } from '../data/lounge';

export const loungeService = {
  async getPosts(): Promise<LoungePost[]> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 400));
    return [...ALL_LOUNGE_POSTS];
  }
};
