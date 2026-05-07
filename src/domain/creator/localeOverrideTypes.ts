import type { RulesetManifest } from './packTypes';
import type { Card, Ending, Role } from '../engine/gameTypes';
import type { Relic, ShopItem } from '@shared/types';

export interface LocaleOverrideRoleEntry {
  id: string;
  name?: Role['name'];
  description?: Role['description'];
  icon?: Role['icon'];
  avatar_prompt?: Role['avatar_prompt'];
  portrait_prompt?: Role['portrait_prompt'];
  background_prompt?: Role['background_prompt'];
}

export interface LocaleOverrideCardEntry {
  id: string;
  category?: Card['category'];
  text?: Card['text'];
  image_prompt?: Card['image_prompt'];
  left?: {
    text?: Card['left']['text'];
  };
  right?: {
    text?: Card['right']['text'];
  };
}

export interface LocaleOverrideEndingEntry {
  id: string;
  title?: Ending['title'];
  text?: Ending['text'];
  image_prompt?: Ending['image_prompt'];
  source_story?: Ending['source_story'];
}

export interface LocaleOverrideShopItemEntry {
  id: string;
  name?: ShopItem['name'];
  description?: ShopItem['description'];
  icon?: ShopItem['icon'];
}

export interface LocaleOverrideRelicEntry {
  id: string;
  name?: Relic['name'];
  description?: Relic['description'];
  icon?: Relic['icon'];
}

export interface LocaleOverrideRulesetEntry {
  title?: RulesetManifest['title'];
  description?: RulesetManifest['description'];
  stat_display?: RulesetManifest['stat_display'];
}

export interface LocaleOverrideBundle {
  ruleset?: LocaleOverrideRulesetEntry;
  roles?: LocaleOverrideRoleEntry[];
  cards?: LocaleOverrideCardEntry[];
  endings?: LocaleOverrideEndingEntry[];
  shopItems?: LocaleOverrideShopItemEntry[];
  relics?: LocaleOverrideRelicEntry[];
}
