import type { RulesetBundle } from '../domain/creator/packTypes';
import { parseRulesetBundle } from '../domain/creator/packSchema';
import type { ThemePack } from '../domain/theme';
import { parseThemePack } from '../domain/theme';
import type { Relic, ShopItem } from '../types';
import { parseRelics, parseShopItems } from '../domain/creator/economySchema';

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

const bundleModules = import.meta.glob('../content/pgc/*/bundles/v1/bundle.json', { eager: true }) as Record<
  string,
  { default: unknown }
>;

const themeModules = import.meta.glob('../content/pgc/*/themes/*.json', { eager: true }) as Record<
  string,
  { default: unknown }
>;

const shopModules = import.meta.glob('../content/pgc/*/economy/shop.json', { eager: true }) as Record<
  string,
  { default: unknown }
>;

const relicModules = import.meta.glob('../content/pgc/*/economy/relics.json', { eager: true }) as Record<
  string,
  { default: unknown }
>;

const extractSeriesId = (file: string) => {
  const m = file.match(/\/content\/pgc\/([^/]+)\//);
  return m?.[1] ?? null;
};

const staticBundles: Record<string, RulesetBundle> = {};
for (const [file, mod] of Object.entries(bundleModules)) {
  const seriesId = extractSeriesId(file);
  if (!seriesId) continue;
  staticBundles[seriesId] = (import.meta as any).env?.DEV ? parseRulesetBundle(mod.default) : (mod.default as RulesetBundle);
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
  staticShopBySeries[seriesId] = (import.meta as any).env?.DEV ? parseShopItems(mod.default) : (mod.default as ShopItem[]);
}

const staticRelicsBySeries: Record<string, Relic[]> = {};
for (const [file, mod] of Object.entries(relicModules)) {
  const seriesId = extractSeriesId(file);
  if (!seriesId) continue;
  staticRelicsBySeries[seriesId] = (import.meta as any).env?.DEV ? parseRelics(mod.default) : (mod.default as Relic[]);
}

const runtimeSeriesContent: Record<string, PgcSeriesContent> = {};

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

export const getPgcSeriesContent = (seriesId: string): PgcSeriesContent => {
  const runtime = runtimeSeriesContent[seriesId];
  if (runtime) {
    return clone(runtime);
  }

  const bundle = staticBundles[seriesId];
  if (!bundle) {
    throw new Error(`Unknown PGC series: ${seriesId}`);
  }

  const themes = staticThemesBySeries[seriesId] ?? {};
  const defaultThemeId = bundle.ruleset.default_theme_id ?? Object.keys(themes)[0] ?? 'clay_default';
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
    relics
  };
};
