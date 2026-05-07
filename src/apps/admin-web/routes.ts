import type { AssetCategory } from './types';

// ============================================================================
// Route types
// ============================================================================

export interface AdminRoute {
  projectId: string | null;
  category: AssetCategory;
  assetId: string | null;
}

const DEFAULT_ROUTE: AdminRoute = {
  projectId: null,
  category: 'cards',
  assetId: null,
};

// ============================================================================
// Hash encoding: #projectId/category/assetId
// ============================================================================

export function parseHash(hash: string): AdminRoute {
  const cleaned = hash.replace(/^#/, '');
  if (!cleaned) return DEFAULT_ROUTE;

  const parts = cleaned.split('/');
  const projectId = parts[0] || null;
  const category = (
    ['roles', 'cards', 'endings', 'stats'].includes(parts[1]) ? parts[1] : 'cards'
  ) as AssetCategory;
  const assetId = parts[2] || null;

  return { projectId, category, assetId };
}

export function buildHash(route: AdminRoute): string {
  if (!route.projectId) return '';
  let h = `#${route.projectId}/${route.category}`;
  if (route.assetId) h += `/${route.assetId}`;
  return h;
}

export function setAdminHash(route: AdminRoute) {
  const base = `${window.location.pathname}${window.location.search}`;
  const hash = buildHash(route);
  window.history.replaceState(null, '', hash ? `${base}${hash}` : base);
}
