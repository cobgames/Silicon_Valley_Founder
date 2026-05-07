export interface StudioWorkflowState {
  projectId: string;
  projectTitle?: string;
  sourceProjectId?: string;
  managedByStudio: boolean;
  storyGeneratedAt?: number;
  cardsGeneratedAt?: number;
  buildGeneratedAt?: number;
  generatedCardCount?: number;
  lastUpdatedAt: number;
}

type WorkflowMap = Record<string, StudioWorkflowState>;

const STUDIO_WORKFLOW_KEY = 'admin_studio_workflow_v1';

function canUseLocalStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function loadMap(): WorkflowMap {
  if (!canUseLocalStorage()) return {};
  try {
    const raw = window.localStorage.getItem(STUDIO_WORKFLOW_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as WorkflowMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    console.warn('[StudioWorkflow] Failed to load workflow state:', error);
    return {};
  }
}

function saveMap(map: WorkflowMap): void {
  if (!canUseLocalStorage()) return;
  try {
    window.localStorage.setItem(STUDIO_WORKFLOW_KEY, JSON.stringify(map));
  } catch (error) {
    console.warn('[StudioWorkflow] Failed to save workflow state:', error);
  }
}

function upsert(projectId: string, patch: Partial<StudioWorkflowState>): StudioWorkflowState {
  const map = loadMap();
  const current = map[projectId];
  const next: StudioWorkflowState = {
    ...current,
    ...patch,
    projectId,
    managedByStudio: patch.managedByStudio ?? current?.managedByStudio ?? false,
    lastUpdatedAt: Date.now(),
  };
  map[projectId] = next;
  saveMap(map);
  return next;
}

export function listStudioWorkflowStates(): StudioWorkflowState[] {
  return Object.values(loadMap()).sort((a, b) => b.lastUpdatedAt - a.lastUpdatedAt);
}

export function getStudioWorkflowState(projectId: string): StudioWorkflowState | null {
  return loadMap()[projectId] ?? null;
}

export function saveStudioWorkflowState(state: StudioWorkflowState): StudioWorkflowState {
  const map = loadMap();
  const next: StudioWorkflowState = {
    ...state,
    projectId: state.projectId,
    lastUpdatedAt: state.lastUpdatedAt || Date.now(),
  };
  map[state.projectId] = next;
  saveMap(map);
  return next;
}

export function markStudioStoryGenerated(
  projectId: string,
  options?: { projectTitle?: string; sourceProjectId?: string; managedByStudio?: boolean },
): StudioWorkflowState {
  return upsert(projectId, {
    projectTitle: options?.projectTitle,
    sourceProjectId: options?.sourceProjectId,
    managedByStudio:
      options?.managedByStudio ?? getStudioWorkflowState(projectId)?.managedByStudio ?? false,
    storyGeneratedAt: Date.now(),
  });
}

export function markStudioCardsGenerated(
  projectId: string,
  options?: {
    cardCount?: number;
    projectTitle?: string;
    sourceProjectId?: string;
    managedByStudio?: boolean;
  },
): StudioWorkflowState {
  return upsert(projectId, {
    projectTitle: options?.projectTitle,
    sourceProjectId: options?.sourceProjectId,
    managedByStudio:
      options?.managedByStudio ?? getStudioWorkflowState(projectId)?.managedByStudio ?? false,
    cardsGeneratedAt: Date.now(),
    generatedCardCount: options?.cardCount,
  });
}

export function markStudioBuildGenerated(
  projectId: string,
  options?: {
    projectTitle?: string;
    sourceProjectId?: string;
    managedByStudio?: boolean;
    cardCount?: number;
    includeStory?: boolean;
    includeCards?: boolean;
  },
): StudioWorkflowState {
  return upsert(projectId, {
    projectTitle: options?.projectTitle,
    sourceProjectId: options?.sourceProjectId,
    managedByStudio: options?.managedByStudio ?? true,
    buildGeneratedAt: Date.now(),
    storyGeneratedAt: options?.includeStory
      ? Date.now()
      : getStudioWorkflowState(projectId)?.storyGeneratedAt,
    cardsGeneratedAt: options?.includeCards
      ? Date.now()
      : getStudioWorkflowState(projectId)?.cardsGeneratedAt,
    generatedCardCount: options?.cardCount ?? getStudioWorkflowState(projectId)?.generatedCardCount,
  });
}

export interface StudioWorkflowGateIssue {
  severity: 'blocker' | 'warning';
  message: string;
}

export function getStudioWorkflowGateIssues(projectId: string): StudioWorkflowGateIssue[] {
  const state = getStudioWorkflowState(projectId);
  if (!state || !state.managedByStudio) return [];

  const issues: StudioWorkflowGateIssue[] = [];
  if (!state.storyGeneratedAt) {
    issues.push({
      severity: 'blocker',
      message: 'Studio 流程未完成：缺少故事生成阶段。',
    });
  }
  if (!state.cardsGeneratedAt) {
    issues.push({
      severity: 'blocker',
      message: 'Studio 流程未完成：缺少卡牌生成阶段。',
    });
  }
  if (!state.buildGeneratedAt) {
    issues.push({
      severity: 'blocker',
      message: 'Studio 流程未完成：缺少游戏构建阶段。',
    });
  }
  return issues;
}
