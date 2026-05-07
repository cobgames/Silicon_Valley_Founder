import { create } from 'zustand';
import type {
  AssetCategory,
  AssetItem,
  PlatformResourceAsset,
  ProjectInfo,
  SystemAssetCategoryId,
} from '../types';
import type { PgcSeriesContent } from '@core/pgcContent';
import { getAvailableSeriesIds, getPgcSeriesContent } from '@core/pgcContent';
import { hydrateRuntimeStudioProjects } from '../services/studioProject';
import { buildStatAssets } from '../services/statAssetCatalog';
import { listPlatformAssetGroups, listPlatformAssets } from '@core/platformAssets';
import { normalizePlatformResourceAsset } from '../services/platformResourceService';

export const SYSTEM_ASSETS_PROJECT_ID = 'platform-assets';
export const SYSTEM_ASSETS_PROJECT_TITLE = '系统资源 / System Assets';
const DEFAULT_PLATFORM_GROUP = 'lounge';
const DEFAULT_PLATFORM_CATEGORY: SystemAssetCategoryId = 'mood_icon';

interface AdminState {
  // Data
  seriesIds: string[];
  projectData: Record<string, PgcSeriesContent>;
  projects: ProjectInfo[];
  platformResources: PlatformResourceAsset[];

  // Navigation
  selectedProjectId: string | null;
  selectedCategory: AssetCategory;
  selectedPlatformGroup: string;
  selectedPlatformCategoryId: SystemAssetCategoryId | string;
  selectedAssetId: string | null;
  searchQuery: string;

  // Actions
  init: () => void;
  selectProject: (id: string) => void;
  selectCategory: (cat: AssetCategory) => void;
  selectPlatformGroup: (group: string) => void;
  selectPlatformCategory: (categoryId: SystemAssetCategoryId | string) => void;
  selectAsset: (id: string | null) => void;
  setSearch: (q: string) => void;
  setPlatformResources: (resources: PlatformResourceAsset[]) => void;
  replaceProjectContent: (projectId: string, content: PgcSeriesContent) => void;
  upsertProjectContent: (projectId: string, content: PgcSeriesContent) => void;
}

function gatherPlatformResources(): PlatformResourceAsset[] {
  return listPlatformAssetGroups().flatMap((group) =>
    listPlatformAssets(group).map((item) =>
      normalizePlatformResourceAsset({
        id: item.resourceId,
        resourceId: item.resourceId,
        group: item.group,
        categoryId: item.categoryId,
        slot: item.slot,
        displayName: item.displayName,
        localeText: item.localeText,
        usage: item.usage,
        spec: item.spec,
        alpha: item.alpha,
        qa: item.qa,
        generation: item.generation,
        finalize: item.finalize,
        promptTemplate: item.promptTemplate,
        fallbackAssetPath: item.fallbackAssetPath,
        currentAssetPath: item.currentAssetPath,
        status: item.status,
        owner: item.owner,
        reviewer: item.reviewer,
        lastReviewedAt: item.lastReviewedAt,
        changeNote: item.changeNote,
        updatedAt: item.updatedAt,
      } as PlatformResourceAsset),
    ),
  );
}

function pickFirstPlatformAssetId(
  resources: PlatformResourceAsset[],
  group: string,
  categoryId: string,
): string | null {
  const hit =
    resources.find((item) => item.group === group && item.categoryId === categoryId) ||
    resources.find((item) => item.group === group) ||
    resources[0];
  return hit?.id || hit?.resourceId || null;
}

export const useAdminStore = create<AdminState>((set) => ({
  seriesIds: [],
  projectData: {},
  projects: [],
  platformResources: [],

  selectedProjectId: null,
  selectedCategory: 'cards',
  selectedPlatformGroup: DEFAULT_PLATFORM_GROUP,
  selectedPlatformCategoryId: DEFAULT_PLATFORM_CATEGORY,
  selectedAssetId: null,
  searchQuery: '',

  init: () => {
    try {
      hydrateRuntimeStudioProjects();
    } catch (error) {
      console.warn('[AdminStore] Failed to hydrate runtime studio projects:', error);
    }

    const ids = getAvailableSeriesIds();
    const data: Record<string, PgcSeriesContent> = {};
    const projects: ProjectInfo[] = [];

    for (const id of ids) {
      const content = getPgcSeriesContent(id);
      data[id] = content;
      projects.push({
        id,
        title: content.bundle.ruleset.title,
        roleCount: content.bundle.roles?.length ?? 0,
        cardCount: content.bundle.cards.length,
        endingCount: content.bundle.endings.length,
        kind: 'pgc',
      });
    }

    const platformResources = gatherPlatformResources();

    projects.push({
      id: SYSTEM_ASSETS_PROJECT_ID,
      title: SYSTEM_ASSETS_PROJECT_TITLE,
      roleCount: 0,
      cardCount: platformResources.length,
      endingCount: 0,
      kind: 'system',
    });

    const firstId = ids[0] ?? SYSTEM_ASSETS_PROJECT_ID;

    set({
      seriesIds: ids,
      projectData: data,
      projects,
      platformResources,
      selectedProjectId: firstId,
      selectedAssetId:
        firstId === SYSTEM_ASSETS_PROJECT_ID
          ? pickFirstPlatformAssetId(
              platformResources,
              DEFAULT_PLATFORM_GROUP,
              DEFAULT_PLATFORM_CATEGORY,
            )
          : null,
      selectedCategory: firstId === SYSTEM_ASSETS_PROJECT_ID ? 'platform_resources' : 'cards',
    });
  },

  selectProject: (id) =>
    set((state) => {
      if (id === SYSTEM_ASSETS_PROJECT_ID) {
        return {
          selectedProjectId: id,
          selectedCategory: 'platform_resources',
          selectedAssetId: pickFirstPlatformAssetId(
            state.platformResources,
            state.selectedPlatformGroup,
            state.selectedPlatformCategoryId,
          ),
          searchQuery: '',
        };
      }
      return {
        selectedProjectId: id,
        selectedCategory:
          state.selectedCategory === 'platform_resources' ? 'cards' : state.selectedCategory,
        selectedAssetId: null,
        searchQuery: '',
      };
    }),
  selectCategory: (cat) =>
    set((state) => {
      if (state.selectedProjectId === SYSTEM_ASSETS_PROJECT_ID && cat !== 'platform_resources') {
        return state;
      }
      return { selectedCategory: cat, selectedAssetId: null, searchQuery: '' };
    }),
  selectPlatformGroup: (group) =>
    set((state) => ({
      selectedPlatformGroup: group,
      selectedAssetId: pickFirstPlatformAssetId(
        state.platformResources,
        group,
        state.selectedPlatformCategoryId,
      ),
    })),
  selectPlatformCategory: (categoryId) =>
    set((state) => ({
      selectedPlatformCategoryId: categoryId,
      selectedAssetId: pickFirstPlatformAssetId(
        state.platformResources,
        state.selectedPlatformGroup,
        categoryId,
      ),
    })),
  selectAsset: (id) => set({ selectedAssetId: id }),
  setSearch: (q) => set({ searchQuery: q }),
  setPlatformResources: (resources) =>
    set((state) => {
      const normalized = (Array.isArray(resources) ? resources : []).map((item) =>
        normalizePlatformResourceAsset(item),
      );
      let nextSelectedAssetId = state.selectedAssetId;
      if (state.selectedCategory === 'platform_resources') {
        const visible = normalized.filter(
          (item) =>
            item.group === state.selectedPlatformGroup &&
            item.categoryId === state.selectedPlatformCategoryId,
        );
        const exists = visible.some(
          (item) => item.id === nextSelectedAssetId || item.resourceId === nextSelectedAssetId,
        );
        if (!exists) {
          nextSelectedAssetId = pickFirstPlatformAssetId(
            normalized,
            state.selectedPlatformGroup,
            state.selectedPlatformCategoryId,
          );
        }
      }
      return {
        platformResources: normalized,
        selectedAssetId: nextSelectedAssetId,
      };
    }),
  replaceProjectContent: (projectId, content) =>
    set((state) => {
      if (!state.projectData[projectId]) return state;
      const nextProjectData = {
        ...state.projectData,
        [projectId]: content,
      };
      const nextProjects = state.projects.map((project) =>
        project.id === projectId
          ? {
              ...project,
              title: content.bundle.ruleset.title,
              roleCount: content.bundle.roles?.length ?? 0,
              cardCount: content.bundle.cards.length,
              endingCount: content.bundle.endings.length,
            }
          : project,
      );
      return {
        projectData: nextProjectData,
        projects: nextProjects,
        selectedAssetId: null,
        searchQuery: '',
      };
    }),
  upsertProjectContent: (projectId, content) =>
    set((state) => {
      const existing = state.projects.find((project) => project.id === projectId);
      const projectInfo: ProjectInfo = {
        id: projectId,
        title: content.bundle.ruleset.title,
        roleCount: content.bundle.roles?.length ?? 0,
        cardCount: content.bundle.cards.length,
        endingCount: content.bundle.endings.length,
        kind: 'pgc',
      };

      const nextProjects = existing
        ? state.projects.map((project) => (project.id === projectId ? projectInfo : project))
        : [
            ...state.projects.filter((project) => project.id !== SYSTEM_ASSETS_PROJECT_ID),
            projectInfo,
            ...state.projects.filter((project) => project.id === SYSTEM_ASSETS_PROJECT_ID),
          ];

      const nextSeriesIds = state.seriesIds.includes(projectId)
        ? state.seriesIds
        : [...state.seriesIds, projectId];

      return {
        seriesIds: nextSeriesIds,
        projectData: {
          ...state.projectData,
          [projectId]: content,
        },
        projects: nextProjects,
        selectedProjectId: state.selectedProjectId ?? projectId,
        selectedAssetId: null,
        searchQuery: '',
      };
    }),
}));

// ============================================================================
// Derived selectors (stable references — no new objects per render)
// ============================================================================

type AssetSelectorCache = {
  projectDataRef: AdminState['projectData'];
  platformResourcesRef: AdminState['platformResources'];
  selectedProjectId: AdminState['selectedProjectId'];
  selectedCategory: AdminState['selectedCategory'];
  selectedPlatformGroup: AdminState['selectedPlatformGroup'];
  selectedPlatformCategoryId: AdminState['selectedPlatformCategoryId'];
  searchQuery: AdminState['searchQuery'];
  result: AssetItem[];
};

let assetsSelectorCache: AssetSelectorCache | null = null;

function buildAssets(
  projectData: Record<string, PgcSeriesContent>,
  platformResources: PlatformResourceAsset[],
  selectedProjectId: string | null,
  selectedCategory: AssetCategory,
  selectedPlatformGroup: string,
  selectedPlatformCategoryId: string,
  searchQuery: string,
): AssetItem[] {
  let items: AssetItem[];

  switch (selectedCategory) {
    case 'roles':
      if (!selectedProjectId || !projectData[selectedProjectId]) return [];
      items = (projectData[selectedProjectId].bundle.roles ?? []).map((r) => ({
        type: 'role' as const,
        data: r,
      }));
      break;
    case 'cards':
      if (!selectedProjectId || !projectData[selectedProjectId]) return [];
      items = projectData[selectedProjectId].bundle.cards.map((c) => ({
        type: 'card' as const,
        data: c,
      }));
      break;
    case 'endings':
      if (!selectedProjectId || !projectData[selectedProjectId]) return [];
      items = projectData[selectedProjectId].bundle.endings.map((e) => ({
        type: 'ending' as const,
        data: e,
      }));
      break;
    case 'stats':
      if (!selectedProjectId || !projectData[selectedProjectId]) return [];
      items = buildStatAssets(projectData[selectedProjectId].bundle.ruleset).map((s) => ({
        type: 'stat' as const,
        data: s,
      }));
      break;
    case 'platform_resources':
      items = platformResources
        .filter((resource) => resource.group === selectedPlatformGroup)
        .filter((resource) => resource.categoryId === selectedPlatformCategoryId)
        .map((resource) => ({ type: 'platform_resource' as const, data: resource }));
      break;
  }

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    items = items.filter((item) => {
      const id = item.data.id.toLowerCase();
      if (id.includes(q)) return true;
      if (item.type === 'role') return item.data.name.toLowerCase().includes(q);
      if (item.type === 'card')
        return (
          item.data.text.toLowerCase().includes(q) || item.data.category.toLowerCase().includes(q)
        );
      if (item.type === 'ending')
        return (
          item.data.title.toLowerCase().includes(q) || item.data.type.toLowerCase().includes(q)
        );
      if (item.type === 'stat') {
        return (
          item.data.label.toLowerCase().includes(q) ||
          item.data.key.toLowerCase().includes(q) ||
          item.data.description.toLowerCase().includes(q)
        );
      }
      if (item.type === 'platform_resource') {
        return (
          item.data.resourceId.toLowerCase().includes(q) ||
          item.data.slot.toLowerCase().includes(q) ||
          item.data.categoryId.toLowerCase().includes(q) ||
          (item.data.localeText['zh-CN'] || '').toLowerCase().includes(q) ||
          (item.data.localeText['en-US'] || '').toLowerCase().includes(q) ||
          (item.data.displayName?.['zh-CN'] || '').toLowerCase().includes(q) ||
          (item.data.displayName?.['en-US'] || '').toLowerCase().includes(q) ||
          (item.data.promptTemplate || '').toLowerCase().includes(q) ||
          (item.data.usage?.surface || '').toLowerCase().includes(q) ||
          (item.data.usage?.component || '').toLowerCase().includes(q) ||
          (item.data.usage?.description || '').toLowerCase().includes(q)
        );
      }
      return false;
    });
  }

  return items;
}

export function selectAssets(s: AdminState): AssetItem[] {
  if (
    assetsSelectorCache &&
    assetsSelectorCache.projectDataRef === s.projectData &&
    assetsSelectorCache.platformResourcesRef === s.platformResources &&
    assetsSelectorCache.selectedProjectId === s.selectedProjectId &&
    assetsSelectorCache.selectedCategory === s.selectedCategory &&
    assetsSelectorCache.selectedPlatformGroup === s.selectedPlatformGroup &&
    assetsSelectorCache.selectedPlatformCategoryId === s.selectedPlatformCategoryId &&
    assetsSelectorCache.searchQuery === s.searchQuery
  ) {
    return assetsSelectorCache.result;
  }

  const result = buildAssets(
    s.projectData,
    s.platformResources,
    s.selectedProjectId,
    s.selectedCategory,
    s.selectedPlatformGroup,
    s.selectedPlatformCategoryId,
    s.searchQuery,
  );

  assetsSelectorCache = {
    projectDataRef: s.projectData,
    platformResourcesRef: s.platformResources,
    selectedProjectId: s.selectedProjectId,
    selectedCategory: s.selectedCategory,
    selectedPlatformGroup: s.selectedPlatformGroup,
    selectedPlatformCategoryId: s.selectedPlatformCategoryId,
    searchQuery: s.searchQuery,
    result,
  };

  return result;
}

export function selectCurrentAsset(s: AdminState): AssetItem | null {
  if (!s.selectedAssetId) return null;
  const assets = selectAssets(s);
  return (
    assets.find(
      (a) =>
        a.data.id === s.selectedAssetId ||
        (a.type === 'platform_resource' && a.data.resourceId === s.selectedAssetId),
    ) ?? null
  );
}
