/**
 * Project registry — see ADR-0004 (动态加载 + 配置驱动).
 *
 * Each project under `src/projects/<id>/` provides:
 *   - `game.config.json` — static metadata, validated by ProjectConfigSchema
 *   - `engine.tsx` — entry React component, loaded lazily on first use
 *
 * Both static (in-repo) and runtime (Studio-injected) projects share the
 * same descriptor shape. All entry components are wrapped in `React.lazy`
 * so first-paint never pays for games the user doesn't open.
 */

import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { parseProjectConfig, type ProjectConfig } from '@domain/creator/projectConfigSchema';

import svFounderConfig from '@projects/sv-founder/game.config.json';
import warringRealmsConfig from '@projects/warring-realms/game.config.json';
import midlifeRebootConfig from '@projects/midlife-reboot/game.config.json';
import renjianShuangchengConfig from '@projects/renjian-shuangcheng/game.config.json';

export type ProjectEntryProps = { onExit: (data: unknown) => void };
export type ProjectEntryComponent =
  | ComponentType<ProjectEntryProps>
  | LazyExoticComponent<ComponentType<ProjectEntryProps>>;

export interface ProjectDescriptor {
  id: string;
  name: string;
  version: string;
  config: ProjectConfig;
  entryComponent: ProjectEntryComponent;
  onProjectExit?: (data: unknown) => void;
}

type EntryLoader = () => Promise<{ default: ComponentType<ProjectEntryProps> }>;

interface StaticProjectSource {
  config: unknown;
  loadEntry: EntryLoader;
}

const staticSources: Record<string, StaticProjectSource> = {
  'sv-founder': {
    config: svFounderConfig,
    loadEntry: () =>
      import('@projects/sv-founder/engine').then((m) => ({ default: m.SVFounderEngine })),
  },
  'warring-realms': {
    config: warringRealmsConfig,
    loadEntry: () =>
      import('@projects/warring-realms/engine').then((m) => ({ default: m.WarringRealmsEngine })),
  },
  'midlife-reboot': {
    config: midlifeRebootConfig,
    loadEntry: () =>
      import('@projects/midlife-reboot/engine').then((m) => ({ default: m.MidlifeRebootEngine })),
  },
  'renjian-shuangcheng': {
    config: renjianShuangchengConfig,
    loadEntry: () =>
      import('@projects/renjian-shuangcheng/engine').then((m) => ({
        default: m.RenjianShuangchengEngine,
      })),
  },
};

function buildStaticDescriptor(source: StaticProjectSource): ProjectDescriptor {
  const config = parseProjectConfig(source.config);
  return {
    id: config.id,
    name: config.name,
    version: config.version,
    config,
    entryComponent: lazy(source.loadEntry),
    onProjectExit: (data) => {
      console.info(`[Project:${config.id}] exited`, data);
    },
  };
}

const staticProjectRegistry: Record<string, ProjectDescriptor> = Object.fromEntries(
  Object.entries(staticSources).map(([id, source]) => [id, buildStaticDescriptor(source)]),
);

/**
 * Runtime registry: Studio (or future UGC pipeline) can inject projects at runtime.
 */
const runtimeProjectRegistry: Record<string, ProjectDescriptor> = {};

/**
 * Backwards-compatible export. New code should use `getProjectById` /
 * `getProjectIds` instead so that runtime projects are visible.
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
