
import { SVFounderProject } from '../projects/sv-founder/index';
import { WarringRealmsProject } from '../projects/warring-realms/index';
import { MidlifeRebootProject } from '../projects/midlife-reboot/index';

/**
 * ProjectRegistry 是整个平台的中央项目索引。
 * 后续增加新游戏只需在此处添加一行配置。
 */
export const ProjectRegistry = {
  'sv-founder': SVFounderProject,
  'warring-realms': WarringRealmsProject,
  'midlife-reboot': MidlifeRebootProject,
  // 'clockwork-heart': ClockworkHeartProject,
} as const;

export type ProjectId = keyof typeof ProjectRegistry;
