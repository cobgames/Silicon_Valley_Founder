
import { SVFounderProject } from '../projects/sv-founder/index';

/**
 * ProjectRegistry 是整个平台的中央项目索引。
 * 后续增加新游戏只需在此处添加一行配置。
 */
export const ProjectRegistry = {
  'sv-founder': SVFounderProject,
  // 'clockwork-heart': ClockworkHeartProject,
} as const;

export type ProjectId = keyof typeof ProjectRegistry;
