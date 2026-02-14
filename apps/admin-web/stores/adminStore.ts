import { create } from 'zustand';
import type { AssetCategory, AssetItem, ProjectInfo } from '../types';
import type { PgcSeriesContent } from '@/core/pgcContent';
import { getAvailableSeriesIds, getPgcSeriesContent } from '@/core/pgcContent';
import { hydrateRuntimeStudioProjects } from '../services/studioProject';
import { buildStatAssets } from '../services/statAssetCatalog';

interface AdminState {
  // Data
  seriesIds: string[];
  projectData: Record<string, PgcSeriesContent>;
  projects: ProjectInfo[];

  // Navigation
  selectedProjectId: string | null;
  selectedCategory: AssetCategory;
  selectedAssetId: string | null;
  searchQuery: string;

  // Actions
  init: () => void;
  selectProject: (id: string) => void;
  selectCategory: (cat: AssetCategory) => void;
  selectAsset: (id: string | null) => void;
  setSearch: (q: string) => void;
  replaceProjectContent: (projectId: string, content: PgcSeriesContent) => void;
  upsertProjectContent: (projectId: string, content: PgcSeriesContent) => void;
}

export const useAdminStore = create<AdminState>((set) => ({
  seriesIds: [],
  projectData: {},
  projects: [],

  selectedProjectId: null,
  selectedCategory: 'cards',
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
      });
    }

    const firstId = ids[0] ?? null;
    set({
      seriesIds: ids,
      projectData: data,
      projects,
      selectedProjectId: firstId,
    });
  },

  selectProject: (id) => set({ selectedProjectId: id, selectedAssetId: null, searchQuery: '' }),
  selectCategory: (cat) => set({ selectedCategory: cat, selectedAssetId: null, searchQuery: '' }),
  selectAsset: (id) => set({ selectedAssetId: id }),
  setSearch: (q) => set({ searchQuery: q }),
  replaceProjectContent: (projectId, content) => set((state) => {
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
        : project
    );
    return {
      projectData: nextProjectData,
      projects: nextProjects,
      selectedAssetId: null,
      searchQuery: '',
    };
  }),
  upsertProjectContent: (projectId, content) => set((state) => {
    const existing = state.projects.find((project) => project.id === projectId);
    const projectInfo: ProjectInfo = {
      id: projectId,
      title: content.bundle.ruleset.title,
      roleCount: content.bundle.roles?.length ?? 0,
      cardCount: content.bundle.cards.length,
      endingCount: content.bundle.endings.length,
    };

    const nextProjects = existing
      ? state.projects.map((project) => (project.id === projectId ? projectInfo : project))
      : [...state.projects, projectInfo];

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

function buildAssets(
  projectData: Record<string, PgcSeriesContent>,
  selectedProjectId: string | null,
  selectedCategory: AssetCategory,
  searchQuery: string
): AssetItem[] {
  if (!selectedProjectId || !projectData[selectedProjectId]) return [];

  const bundle = projectData[selectedProjectId].bundle;
  let items: AssetItem[];

  switch (selectedCategory) {
    case 'roles':
      items = (bundle.roles ?? []).map((r) => ({ type: 'role' as const, data: r }));
      break;
    case 'cards':
      items = bundle.cards.map((c) => ({ type: 'card' as const, data: c }));
      break;
    case 'endings':
      items = bundle.endings.map((e) => ({ type: 'ending' as const, data: e }));
      break;
    case 'stats':
      items = buildStatAssets(bundle.ruleset).map((s) => ({ type: 'stat' as const, data: s }));
      break;
  }

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    items = items.filter((item) => {
      const id = item.data.id.toLowerCase();
      if (id.includes(q)) return true;
      if (item.type === 'role') return item.data.name.toLowerCase().includes(q);
      if (item.type === 'card') return item.data.text.toLowerCase().includes(q) || item.data.category.toLowerCase().includes(q);
      if (item.type === 'ending') return item.data.title.toLowerCase().includes(q) || item.data.type.toLowerCase().includes(q);
      if (item.type === 'stat') {
        return item.data.label.toLowerCase().includes(q)
          || item.data.key.toLowerCase().includes(q)
          || item.data.description.toLowerCase().includes(q);
      }
      return false;
    });
  }

  return items;
}

// Memoization cache for selectAssets
let _prevKey = '';
let _prevAssets: AssetItem[] = [];

export function selectAssets(s: AdminState): AssetItem[] {
  const key = `${s.selectedProjectId}:${s.selectedCategory}:${s.searchQuery}`;
  if (key === _prevKey) return _prevAssets;
  _prevKey = key;
  _prevAssets = buildAssets(s.projectData, s.selectedProjectId, s.selectedCategory, s.searchQuery);
  return _prevAssets;
}

export function selectCurrentAsset(s: AdminState): AssetItem | null {
  if (!s.selectedAssetId) return null;
  const assets = selectAssets(s);
  return assets.find((a) => a.data.id === s.selectedAssetId) ?? null;
}
