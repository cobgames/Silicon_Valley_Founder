
import type { RulesetBundle } from './domain/creator/packTypes';
import { parseRulesetBundle } from './domain/creator/packSchema';
import svFounderBundleJson from './content/pgc/sv-founder/bundles/v1/bundle.json';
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

/**
 * Global fallback image for any failed asset loads.
 */
export const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80';
