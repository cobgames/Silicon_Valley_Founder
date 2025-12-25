
import { ROLES as ROLES_DATA } from './data/roles';
import { ENDINGS as ENDINGS_DATA } from './data/endings';
import { ALL_CARDS } from './data/cards/index';
import { SHOP_ITEMS as SHOP_DATA } from './data/shop';
import { RELICS as RELICS_DATA } from './data/relics';

export const ROLES = ROLES_DATA;
export const ENDINGS = ENDINGS_DATA;
export const CARDS = ALL_CARDS;
export const SHOP_ITEMS = SHOP_DATA;
export const RELICS = RELICS_DATA;

/**
 * Global fallback image for any failed asset loads.
 */
export const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80';
