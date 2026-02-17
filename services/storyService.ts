
import { StoryCardData } from '../types';
import { MOCK_STORIES_WITH_PROJECTS } from '../data/stories';
import { MOCK_FEATURED } from '../data/featured';
import { fetchOfficialStories } from './api/endpoints';

export interface StoryFilter {
  category?: string;
  limit?: number;
  offset?: number;
}

/**
 * StoryService 负责处理所有与故事列表相关的数据请求。
 * 目前使用 Mock 数据，未来只需修改此处的逻辑即可对接真实 API。
 */
export const storyService = {
  /**
   * 获取顶部推荐故事
   */
  async getFeaturedStories(): Promise<StoryCardData[]> {
    try {
      const response = await fetchOfficialStories();
      return response.stories.slice(0, 4);
    } catch (error) {
      await new Promise(resolve => setTimeout(resolve, 200));
      return [...MOCK_FEATURED];
    }
  },

  /**
   * 获取故事列表
   * @param filter 过滤条件
   */
  async getStories(filter?: StoryFilter): Promise<StoryCardData[]> {
    let results = [...MOCK_STORIES_WITH_PROJECTS];
    try {
      const response = await fetchOfficialStories();
      if (Array.isArray(response.stories) && response.stories.length > 0) {
        results = [...response.stories];
      }
    } catch {
      // Ignore and fallback to local seed data.
    }

    // 模拟网络延迟（保持与原交互节奏接近）
    await new Promise(resolve => setTimeout(resolve, 180));

    // 根据分类过滤
    if (filter?.category && filter.category !== 'all') {
      results = results.filter(story => 
        story.tags.some(tag => tag.toLowerCase().includes(filter.category!.toLowerCase()))
      );
    }

    // 处理分页/限制
    if (filter?.limit) {
      const offset = filter.offset || 0;
      results = results.slice(offset, offset + filter.limit);
    }

    return results;
  },

  /**
   * 根据 ID 获取单个故事详情
   */
  async getStoryById(id: string): Promise<StoryCardData | undefined> {
    return MOCK_STORIES_WITH_PROJECTS.find(s => s.id === id) || MOCK_FEATURED.find(s => s.id === id);
  }
};
