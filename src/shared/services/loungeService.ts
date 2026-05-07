import type { LoungePost } from '../types';
import {
  blockAuthor,
  fetchCommunityFeed,
  fetchCreatorPosts,
  fetchCreatorProfile,
  fetchLeaderboard,
  fetchNotifications,
  followAuthor,
  giftSticker as giftStickerApi,
  markAllNotificationsRead,
  markNotificationRead,
  publishArtifact,
  registerPushToken,
  reportPost,
  publishEndingToLounge,
  sendEcho,
  unblockAuthor,
  unfollowAuthor,
  unregisterPushToken,
} from './api/endpoints';
import type {
  CommunityPost,
  EchoType,
  LeaderboardResponse,
  LoungeProfileResponse,
  NotificationsResponse,
  PushTokenRequest,
  ReportRequest,
  PublishEndingRequest,
} from './api/types';

function emptyEchoBreakdown() {
  return {
    peaceful: 0,
    dreamy: 0,
    warm: 0,
    blue: 0,
    healing: 0,
    awe: 0,
  };
}

function emptyGiftPreview() {
  return {
    items: [],
    overflow: 0,
    total: 0,
  };
}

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
    tags: Array.isArray(input.tags) ? input.tags : [],
    placedStickers: Array.isArray(input.placedStickers) ? input.placedStickers : [],
    echoesCount: Number(input.echoesCount || 0),
    echoBreakdown: {
      ...emptyEchoBreakdown(),
      ...(input.echoBreakdown || {}),
    },
    moodTop: Array.isArray(input.moodTop) ? input.moodTop : [],
    giftCount: Number(input.giftCount || 0),
    giftPreview:
      input.giftPreview && typeof input.giftPreview === 'object'
        ? {
            ...emptyGiftPreview(),
            ...input.giftPreview,
            items: Array.isArray(input.giftPreview.items) ? input.giftPreview.items : [],
          }
        : emptyGiftPreview(),
    likesCount: Number(input.likesCount || 0),
    createdAt: Number(input.createdAt || Date.now()),
    updatedAt: Number(input.updatedAt || Date.now()),
    visibility,
    reviewState: input.reviewState || 'approved',
    rankScore: Number(input.rankScore || 0),
    isFollowedAuthor: Boolean(input.isFollowedAuthor),
    isBlockedAuthor: Boolean(input.isBlockedAuthor),
    releaseId: input.releaseId || null,
    artifactId: input.artifactId || null,
  };
}

export const loungeService = {
  async getPosts(options?: {
    tab?: 'for_you' | 'following' | 'latest';
    sort?: 'latest' | 'hot';
    cursor?: string;
    limit?: number;
    viewerContext?: Record<string, unknown>;
  }): Promise<{
    posts: LoungePost[];
    tab: 'for_you' | 'following' | 'latest';
    cursor: string;
    nextCursor: string | null;
    sort: 'latest' | 'hot' | 'for_you';
  }> {
    try {
      const response = await fetchCommunityFeed(options);
      return {
        posts: response.posts.map(mapPost),
        tab: response.tab,
        cursor: response.cursor,
        nextCursor: response.nextCursor,
        sort: response.sort,
      };
    } catch (error) {
      await new Promise((resolve) => setTimeout(resolve, 200));
      return {
        posts: [],
        tab: options?.tab || 'latest',
        cursor: '0',
        nextCursor: null,
        sort: options?.sort || 'latest',
      };
    }
  },

  async publishArtifact(input: {
    artifactId: string;
    title?: string;
    imageUrl?: string;
  }): Promise<LoungePost> {
    const response = await publishArtifact(input);
    return mapPost(response.post);
  },

  async echo(postId: string, echoType: EchoType) {
    return sendEcho({ postId, echoType });
  },

  async giftSticker(postId: string, stickerId: string) {
    return giftStickerApi({ postId, stickerId });
  },

  async follow(targetUserId: string) {
    return followAuthor(targetUserId);
  },

  async unfollow(targetUserId: string) {
    return unfollowAuthor(targetUserId);
  },

  async block(targetUserId: string) {
    return blockAuthor(targetUserId);
  },

  async unblock(targetUserId: string) {
    return unblockAuthor(targetUserId);
  },

  async report(input: ReportRequest) {
    return reportPost(input);
  },

  async publishEnding(input: PublishEndingRequest) {
    return publishEndingToLounge(input);
  },

  async getCreatorProfile(userId: string): Promise<LoungeProfileResponse> {
    return fetchCreatorProfile(userId);
  },

  async getCreatorPosts(
    userId: string,
    options?: { cursor?: string; limit?: number },
  ): Promise<{ posts: LoungePost[]; cursor: string; nextCursor: string | null }> {
    const response = await fetchCreatorPosts(userId, options);
    return {
      posts: response.posts.map(mapPost),
      cursor: response.cursor,
      nextCursor: response.nextCursor,
    };
  },

  async getNotifications(options?: {
    cursor?: string;
    limit?: number;
  }): Promise<NotificationsResponse> {
    return fetchNotifications(options);
  },

  async readNotification(notificationId: string) {
    return markNotificationRead(notificationId);
  },

  async readAllNotifications() {
    return markAllNotificationsRead();
  },

  async getLeaderboard(options?: {
    type?: 'works' | 'creators';
    period?: 'day' | 'week';
    cursor?: string;
    limit?: number;
  }): Promise<LeaderboardResponse> {
    return fetchLeaderboard(options);
  },

  async registerPush(input: PushTokenRequest) {
    return registerPushToken(input);
  },

  async unregisterPush(input: { token?: string; platform: 'ios' | 'web'; deviceId?: string }) {
    return unregisterPushToken(input);
  },
};
