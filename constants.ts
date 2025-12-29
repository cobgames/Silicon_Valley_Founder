
import type { RulesetBundle } from './domain/creator/packTypes';
import { parseRulesetBundle } from './domain/creator/packSchema';
import svFounderBundleJson from './content/pgc/sv-founder/bundles/v1/bundle.json';
import { parseThemePack } from './domain/theme';
import type { ThemePack } from './domain/theme';
import { SHOP_ITEMS as SHOP_DATA } from './data/shop';
import { RELICS as RELICS_DATA } from './data/relics';

const svFounderBundle: RulesetBundle = (import.meta as any).env?.DEV
  ? parseRulesetBundle(svFounderBundleJson)
  : (svFounderBundleJson as RulesetBundle);

export const ROLES = svFounderBundle.roles ?? [];
export const ENDINGS = svFounderBundle.endings;
export const CARDS = svFounderBundle.cards;
export const SHOP_ITEMS = SHOP_DATA;
export const RELICS = RELICS_DATA;

const themeModules = import.meta.glob('./content/pgc/sv-founder/themes/*.json', { eager: true }) as Record<
  string,
  { default: unknown }
>;

const themes: Record<string, ThemePack> = {};
for (const [file, mod] of Object.entries(themeModules)) {
  const id = file.split('/').pop()?.replace('.json', '');
  if (!id) continue;
  themes[id] = (import.meta as any).env?.DEV ? parseThemePack(mod.default) : (mod.default as ThemePack);
}

export const PGC_THEME_DEFAULT_ID = svFounderBundle.ruleset.default_theme_id ?? 'clay_default';
export const PGC_THEME = themes[PGC_THEME_DEFAULT_ID] ?? themes['clay_default'] ?? null;
export const PGC_THEME_LIBRARY = themes;
export const PGC_THEME_IDS = svFounderBundle.ruleset.available_theme_ids ?? Object.keys(themes);
export const getPgcTheme = (themeId: string) => themes[themeId] ?? null;

/**
 * Global fallback image for any failed asset loads.
 */
export const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80';
