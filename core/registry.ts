import type { ComponentType } from 'react';
import { SVFounderProject } from '../projects/sv-founder/index';
import { WarringRealmsProject } from '../projects/warring-realms/index';
import { MidlifeRebootProject } from '../projects/midlife-reboot/index';
import { RenjianShuangchengProject } from '../projects/renjian-shuangcheng/index';

export interface ProjectDescriptor {
  id: string;
  name: string;
  version: string;
  entryComponent: ComponentType<{ onExit: (data: any) => void }>;
  onProjectExit?: (data: any) => void;
}

/**
 * 静态项目注册表：仓库内固化项目。
 */
const staticProjectRegistry: Record<string, ProjectDescriptor> = {
  'sv-founder': SVFounderProject,
  'warring-realms': WarringRealmsProject,
  'midlife-reboot': MidlifeRebootProject,
  'renjian-shuangcheng': RenjianShuangchengProject,
};

/**
 * 运行时项目注册表：Studio 可在浏览器内动态注入新项目。
 */
const runtimeProjectRegistry: Record<string, ProjectDescriptor> = {};

/**
 * 兼容旧代码：仅暴露静态注册表对象。
 * 新代码请优先使用 getProjectById / getProjectIds。
 */
export const ProjectRegistry = staticProjectRegistry;

export type ProjectId = string;

export function registerRuntimeProject(project: ProjectDescriptor): void {
  runtimeProjectRegistry[project.id] = project;
}

export function unregisterRuntimeProject(projectId: string): void {
  delete runtimeProjectRegistry[projectId];
}

export function getProjectById(projectId: string): ProjectDescriptor | null {
  return runtimeProjectRegistry[projectId] ?? staticProjectRegistry[projectId] ?? null;
}

export function getProjectIds(): string[] {
  const staticIds = Object.keys(staticProjectRegistry);
  const runtimeIds = Object.keys(runtimeProjectRegistry);
  return Array.from(new Set([...staticIds, ...runtimeIds]));
}

export function hasProject(projectId: string): boolean {
  return getProjectById(projectId) !== null;
}
