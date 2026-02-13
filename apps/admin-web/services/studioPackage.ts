import type { PgcSeriesContent } from '@/core/pgcContent';
import type { ProjectModelSettings } from './modelSettings';
import { saveProjectModelSettings } from './modelSettings';
import type { StudioWorkflowState } from './studioWorkflow';
import { getStudioWorkflowState, saveStudioWorkflowState } from './studioWorkflow';
import type { AssetMapEntry } from '@/core/assetMap';
import { listProjectAssetMaps, replaceProjectAssetMaps } from '@/core/assetMap';
import { getProjectById } from '@/core/registry';
import { registerRuntimeSeriesProject } from './studioProject';

const RESERVED_PROJECT_IDS = new Set(['sv-founder', 'warring-realms', 'midlife-reboot']);

export interface StudioProjectPackage {
  schemaVersion: '1.0';
  exportedAt: number;
  source: 'admin-web-studio';
  project: {
    projectId: string;
    title: string;
    content: PgcSeriesContent;
    modelSettings?: ProjectModelSettings;
    workflowState?: StudioWorkflowState | null;
    assetMaps?: AssetMapEntry[];
  };
}

export interface ImportStudioProjectPackageResult {
  projectId: string;
  renamed: boolean;
  content: PgcSeriesContent;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function resolveImportProjectId(rawProjectId: string): { projectId: string; renamed: boolean } {
  const projectId = rawProjectId;
  if (!RESERVED_PROJECT_IDS.has(projectId)) return { projectId, renamed: false };

  const base = `${projectId}-import`;
  let index = 1;
  while (getProjectById(`${base}-${index}`) || RESERVED_PROJECT_IDS.has(`${base}-${index}`)) {
    index += 1;
  }
  return { projectId: `${base}-${index}`, renamed: true };
}

export function exportStudioProjectPackageJSON(
  projectId: string,
  content: PgcSeriesContent,
  modelSettings?: ProjectModelSettings | null
): string {
  const payload: StudioProjectPackage = {
    schemaVersion: '1.0',
    exportedAt: Date.now(),
    source: 'admin-web-studio',
    project: {
      projectId,
      title: content.bundle.ruleset.title || projectId,
      content: clone(content),
      modelSettings: modelSettings ? clone(modelSettings) : undefined,
      workflowState: clone(getStudioWorkflowState(projectId)),
      assetMaps: clone(listProjectAssetMaps(projectId)),
    },
  };

  return JSON.stringify(payload, null, 2);
}

export function importStudioProjectPackageJSON(raw: string): ImportStudioProjectPackageResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('项目包导入失败：JSON 格式不合法。');
  }

  if (!isObject(parsed) || parsed.schemaVersion !== '1.0' || !isObject(parsed.project)) {
    throw new Error('项目包导入失败：不支持的项目包格式。');
  }

  const project = parsed.project as Record<string, unknown>;
  const rawProjectId = String(project.projectId || '').trim();
  if (!rawProjectId) {
    throw new Error('项目包导入失败：缺少 projectId。');
  }
  if (!isObject(project.content)) {
    throw new Error('项目包导入失败：缺少 content。');
  }

  const { projectId, renamed } = resolveImportProjectId(rawProjectId);
  const content = clone(project.content as unknown as PgcSeriesContent);
  content.seriesId = projectId;
  content.bundle.ruleset.pack_id = projectId;

  const registered = registerRuntimeSeriesProject(projectId, content);

  if (isObject(project.modelSettings)) {
    saveProjectModelSettings(projectId, project.modelSettings as unknown as ProjectModelSettings);
  }

  if (isObject(project.workflowState)) {
    const workflow = project.workflowState as unknown as StudioWorkflowState;
    saveStudioWorkflowState({
      ...workflow,
      projectId,
      projectTitle: registered.content.bundle.ruleset.title,
      sourceProjectId: workflow.sourceProjectId || rawProjectId,
      managedByStudio: true,
      lastUpdatedAt: Date.now(),
    });
  }

  const maps = Array.isArray(project.assetMaps) ? project.assetMaps : [];
  if (maps.length > 0) {
    const normalizedMaps = maps
      .filter((entry): entry is AssetMapEntry => isObject(entry))
      .map((entry) => ({
        ...(entry as AssetMapEntry),
        projectId,
      }));
    replaceProjectAssetMaps(projectId, normalizedMaps);
  }

  return {
    projectId,
    renamed,
    content: registered.content,
  };
}
