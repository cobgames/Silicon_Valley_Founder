import type { RulesetBundle } from '@domain/creator/packTypes';
import { parseRulesetBundle } from '@domain/creator/packSchema';
import type { ThemePack } from '@domain/theme';
import { parseThemePack } from '@domain/theme';
import type { Relic, ShopItem } from '@shared/types';
import { parseRelics, parseShopItems } from '@domain/creator/economySchema';
import { replaceSnapshotAssetMaps, type AssetMapEntry } from './assetMap';
import { registerBundleAssetMap } from './bundleAssetMap';
import type { LocaleCode } from '@shared/i18n/types';
import { normalizeLocale } from '@shared/i18n/types';
import type { LocaleOverrideBundle } from '@domain/creator/localeOverrideTypes';
import { parseLocaleOverrideBundle } from '@domain/creator/localeOverrideSchema';
import { applyPgcLocaleOverride } from './pgcLocale';

export interface PgcSeriesContent {
  seriesId: string;
  bundle: RulesetBundle;
  themes: Record<string, ThemePack>;
  themeIds: string[];
  defaultThemeId: string;
  shopItems: ShopItem[];
  relics: Relic[];
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const bundleModules = import.meta.glob('@content/pgc/*/bundles/v1/bundle.json', {
  eager: true,
}) as Record<string, { default: unknown }>;

const themeModules = import.meta.glob('@content/pgc/*/themes/*.json', { eager: true }) as Record<
  string,
  { default: unknown }
>;

const shopModules = import.meta.glob('@content/pgc/*/economy/shop.json', {
  eager: true,
}) as Record<string, { default: unknown }>;

const relicModules = import.meta.glob('@content/pgc/*/economy/relics.json', {
  eager: true,
}) as Record<string, { default: unknown }>;

const localeOverrideModules = import.meta.glob('@content/pgc/*/bundles/v1/locales/*.json', {
  eager: true,
}) as Record<string, { default: unknown }>;

const extractSeriesId = (file: string) => {
  const m = file.match(/\/content\/pgc\/([^/]+)\//);
  return m?.[1] ?? null;
};

const extractLocaleCode = (file: string): LocaleCode | null => {
  const m = file.match(/\/locales\/([^/]+)\.json$/);
  if (!m?.[1]) return null;
  return normalizeLocale(m[1]);
};

const staticBundles: Record<string, RulesetBundle> = {};
for (const [file, mod] of Object.entries(bundleModules)) {
  const seriesId = extractSeriesId(file);
  if (!seriesId) continue;
  const parsed = (import.meta as any).env?.DEV
    ? parseRulesetBundle(mod.default)
    : (mod.default as RulesetBundle);
  staticBundles[seriesId] = parsed;
  // ADR-0009 §4: register the bundle's self-describing image refs into the
  // asset-map fallback chain so card.image / role.images / ending.image are
  // honoured at runtime without an extra build step.
  registerBundleAssetMap(seriesId, parsed);
}

const staticThemesBySeries: Record<string, Record<string, ThemePack>> = {};
for (const [file, mod] of Object.entries(themeModules)) {
  const seriesId = extractSeriesId(file);
  const themeId = file.split('/').pop()?.replace('.json', '') ?? null;
  if (!seriesId || !themeId) continue;
  staticThemesBySeries[seriesId] ||= {};
  staticThemesBySeries[seriesId][themeId] = (import.meta as any).env?.DEV
    ? parseThemePack(mod.default)
    : (mod.default as ThemePack);
}

const staticShopBySeries: Record<string, ShopItem[]> = {};
for (const [file, mod] of Object.entries(shopModules)) {
  const seriesId = extractSeriesId(file);
  if (!seriesId) continue;
  staticShopBySeries[seriesId] = (import.meta as any).env?.DEV
    ? parseShopItems(mod.default)
    : (mod.default as ShopItem[]);
}

const staticRelicsBySeries: Record<string, Relic[]> = {};
for (const [file, mod] of Object.entries(relicModules)) {
  const seriesId = extractSeriesId(file);
  if (!seriesId) continue;
  staticRelicsBySeries[seriesId] = (import.meta as any).env?.DEV
    ? parseRelics(mod.default)
    : (mod.default as Relic[]);
}

const staticLocaleOverridesBySeries: Record<
  string,
  Partial<Record<LocaleCode, LocaleOverrideBundle>>
> = {};
for (const [file, mod] of Object.entries(localeOverrideModules)) {
  const seriesId = extractSeriesId(file);
  const locale = extractLocaleCode(file);
  if (!seriesId || !locale) continue;
  staticLocaleOverridesBySeries[seriesId] ||= {};
  staticLocaleOverridesBySeries[seriesId][locale] = (import.meta as any).env?.DEV
    ? parseLocaleOverrideBundle(mod.default)
    : (mod.default as LocaleOverrideBundle);
}

const runtimeSeriesContent: Record<string, PgcSeriesContent> = {};

interface SnapshotCurrentPointer {
  projectId?: string;
  snapshotId?: string;
  manifestPath?: string;
}

interface SnapshotManifestPayload {
  schemaVersion?: string;
  snapshotId?: string;
  projectId?: string;
  content?: unknown;
  assetMaps?: AssetMapEntry[];
}

function buildStaticSeriesContent(seriesId: string): PgcSeriesContent {
  const bundle = staticBundles[seriesId];
  if (!bundle) {
    throw new Error(`Unknown PGC series: ${seriesId}`);
  }

  const themes = staticThemesBySeries[seriesId] ?? {};
  const defaultThemeId =
    bundle.ruleset.default_theme_id ?? Object.keys(themes)[0] ?? 'clay_default';
  const themeIds = bundle.ruleset.available_theme_ids ?? Object.keys(themes);
  const shopItems = staticShopBySeries[seriesId] ?? [];
  const relics = staticRelicsBySeries[seriesId] ?? [];

  return {
    seriesId,
    bundle,
    themes,
    themeIds,
    defaultThemeId,
    shopItems,
    relics,
  };
}

function normalizeSnapshotSeriesContent(seriesId: string, raw: unknown): PgcSeriesContent | null {
  if (!raw || typeof raw !== 'object') return null;
  const payload = raw as Partial<PgcSeriesContent>;
  if (!payload.bundle) return null;

  try {
    const bundle = parseRulesetBundle(payload.bundle);
    const themesInput = payload.themes && typeof payload.themes === 'object' ? payload.themes : {};
    const themes: Record<string, ThemePack> = {};
    Object.entries(themesInput).forEach(([themeId, value]) => {
      try {
        themes[themeId] = parseThemePack(value);
      } catch (error) {
        console.warn(`[pgcContent] Skip invalid snapshot theme ${themeId}:`, error);
      }
    });

    const fallbackThemeIds = Object.keys(themes);
    const themeIds =
      Array.isArray(payload.themeIds) && payload.themeIds.length > 0
        ? payload.themeIds
        : (bundle.ruleset.available_theme_ids ?? fallbackThemeIds);
    const defaultThemeId =
      payload.defaultThemeId || bundle.ruleset.default_theme_id || themeIds[0] || 'clay_default';

    const shopItems = parseShopItems(Array.isArray(payload.shopItems) ? payload.shopItems : []);
    const relics = parseRelics(Array.isArray(payload.relics) ? payload.relics : []);

    return {
      seriesId,
      bundle,
      themes,
      themeIds,
      defaultThemeId,
      shopItems,
      relics,
    };
  } catch (error) {
    console.warn(`[pgcContent] Failed to parse snapshot content for ${seriesId}:`, error);
    return null;
  }
}

function resolveSnapshotManifestPath(
  seriesId: string,
  pointer: SnapshotCurrentPointer,
  preferredSnapshotId?: string,
): string | null {
  if (typeof preferredSnapshotId === 'string' && preferredSnapshotId.trim()) {
    return `/content/projects/${seriesId}/snapshots/${preferredSnapshotId.trim()}/manifest.json`;
  }
  if (typeof pointer.manifestPath === 'string' && pointer.manifestPath.trim()) {
    return pointer.manifestPath.trim();
  }
  if (typeof pointer.snapshotId === 'string' && pointer.snapshotId.trim()) {
    return `/content/projects/${seriesId}/snapshots/${pointer.snapshotId.trim()}/manifest.json`;
  }
  return null;
}

async function tryLoadJSON(url: string): Promise<unknown | null> {
  try {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

export async function hydrateSeriesFromPublishedSnapshot(
  seriesId: string,
  options?: { snapshotId?: string },
): Promise<boolean> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return false;
  const pointerUrl = `/content/projects/${seriesId}/snapshot.current.json`;
  const pointerRaw = await tryLoadJSON(pointerUrl);
  if (!pointerRaw || typeof pointerRaw !== 'object') {
    if (!options?.snapshotId) return false;
  }

  const manifestPath = resolveSnapshotManifestPath(
    seriesId,
    (pointerRaw || {}) as SnapshotCurrentPointer,
    options?.snapshotId,
  );
  if (!manifestPath) return false;

  const manifestRaw = await tryLoadJSON(manifestPath);
  if (!manifestRaw || typeof manifestRaw !== 'object') return false;

  const manifest = manifestRaw as SnapshotManifestPayload;
  const normalized = normalizeSnapshotSeriesContent(seriesId, manifest.content);
  if (!normalized) return false;

  registerRuntimeSeriesContent(seriesId, normalized);
  replaceSnapshotAssetMaps(seriesId, Array.isArray(manifest.assetMaps) ? manifest.assetMaps : []);
  registerBundleAssetMap(seriesId, normalized.bundle);
  return true;
}

export async function preloadPublishedSnapshots(seriesIds?: string[]): Promise<void> {
  const ids =
    Array.isArray(seriesIds) && seriesIds.length > 0 ? seriesIds : getAvailableSeriesIds();
  await Promise.all(ids.map((seriesId) => hydrateSeriesFromPublishedSnapshot(seriesId)));
}

export function registerRuntimeSeriesContent(seriesId: string, content: PgcSeriesContent): void {
  runtimeSeriesContent[seriesId] = clone({
    ...content,
    seriesId,
  });
}

export function unregisterRuntimeSeriesContent(seriesId: string): void {
  delete runtimeSeriesContent[seriesId];
}

export function hasRuntimeSeriesContent(seriesId: string): boolean {
  return Boolean(runtimeSeriesContent[seriesId]);
}

export const getAvailableSeriesIds = (): string[] => {
  const staticIds = Object.keys(staticBundles);
  const runtimeIds = Object.keys(runtimeSeriesContent);
  return Array.from(new Set([...staticIds, ...runtimeIds]));
};

function resolveSeriesLocaleOverride(
  seriesId: string,
  locale?: LocaleCode,
): LocaleOverrideBundle | null {
  const normalized = normalizeLocale(locale);
  if (!normalized || normalized === 'zh-CN') return null;
  return staticLocaleOverridesBySeries[seriesId]?.[normalized] || null;
}

export const getPgcSeriesContent = (seriesId: string, locale?: LocaleCode): PgcSeriesContent => {
  const runtime = runtimeSeriesContent[seriesId];
  const baseContent = runtime ? clone(runtime) : buildStaticSeriesContent(seriesId);
  const localeOverride = resolveSeriesLocaleOverride(seriesId, locale);
  if (!localeOverride) {
    return baseContent;
  }

  const localized = applyPgcLocaleOverride(
    {
      bundle: baseContent.bundle,
      shopItems: baseContent.shopItems,
      relics: baseContent.relics,
    },
    localeOverride,
  );

  return {
    ...baseContent,
    bundle: localized.bundle,
    shopItems: localized.shopItems,
    relics: localized.relics,
  };
};
