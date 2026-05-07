import type { RulesetBundle } from '@domain/creator/packTypes';
import type {
  LocaleOverrideBundle,
  LocaleOverrideCardEntry,
  LocaleOverrideEndingEntry,
  LocaleOverrideRelicEntry,
  LocaleOverrideRoleEntry,
  LocaleOverrideShopItemEntry,
} from '@domain/creator/localeOverrideTypes';
import type { Relic, ShopItem } from '@shared/types';

interface LocaleOverrideTarget {
  bundle: RulesetBundle;
  shopItems: ShopItem[];
  relics: Relic[];
}

function createOverrideMap<T extends { id: string }>(entries: T[] | undefined): Map<string, T> {
  const map = new Map<string, T>();
  if (!Array.isArray(entries)) return map;
  entries.forEach((entry) => {
    if (!entry?.id) return;
    map.set(entry.id, entry);
  });
  return map;
}

function applyRoleOverrides(
  roles: RulesetBundle['roles'],
  roleMap: Map<string, LocaleOverrideRoleEntry>,
) {
  if (!Array.isArray(roles) || roleMap.size === 0) return roles;
  return roles.map((role) => {
    const override = roleMap.get(role.id);
    if (!override) return role;
    return {
      ...role,
      ...(override.name ? { name: override.name } : null),
      ...(override.description ? { description: override.description } : null),
      ...(override.icon ? { icon: override.icon } : null),
      ...(override.avatar_prompt ? { avatar_prompt: override.avatar_prompt } : null),
      ...(override.portrait_prompt ? { portrait_prompt: override.portrait_prompt } : null),
      ...(override.background_prompt ? { background_prompt: override.background_prompt } : null),
    };
  });
}

function applyCardOverrides(
  cards: RulesetBundle['cards'],
  cardMap: Map<string, LocaleOverrideCardEntry>,
) {
  if (!Array.isArray(cards) || cardMap.size === 0) return cards;
  return cards.map((card) => {
    const override = cardMap.get(card.id);
    if (!override) return card;
    return {
      ...card,
      ...(override.category ? { category: override.category } : null),
      ...(override.text ? { text: override.text } : null),
      ...(override.image_prompt ? { image_prompt: override.image_prompt } : null),
      ...(override.left?.text ? { left: { ...card.left, text: override.left.text } } : null),
      ...(override.right?.text ? { right: { ...card.right, text: override.right.text } } : null),
    };
  });
}

function applyEndingOverrides(
  endings: RulesetBundle['endings'],
  endingMap: Map<string, LocaleOverrideEndingEntry>,
) {
  if (!Array.isArray(endings) || endingMap.size === 0) return endings;
  return endings.map((ending) => {
    const override = endingMap.get(ending.id);
    if (!override) return ending;
    return {
      ...ending,
      ...(override.title ? { title: override.title } : null),
      ...(override.text ? { text: override.text } : null),
      ...(override.image_prompt ? { image_prompt: override.image_prompt } : null),
      ...(override.source_story ? { source_story: override.source_story } : null),
    };
  });
}

function applyShopOverrides(
  items: ShopItem[],
  itemMap: Map<string, LocaleOverrideShopItemEntry>,
): ShopItem[] {
  if (!Array.isArray(items) || itemMap.size === 0) return items;
  return items.map((item) => {
    const override = itemMap.get(item.id);
    if (!override) return item;
    return {
      ...item,
      ...(override.name ? { name: override.name } : null),
      ...(override.description ? { description: override.description } : null),
      ...(override.icon ? { icon: override.icon } : null),
    };
  });
}

function applyRelicOverrides(
  relics: Relic[],
  relicMap: Map<string, LocaleOverrideRelicEntry>,
): Relic[] {
  if (!Array.isArray(relics) || relicMap.size === 0) return relics;
  return relics.map((relic) => {
    const override = relicMap.get(relic.id);
    if (!override) return relic;
    return {
      ...relic,
      ...(override.name ? { name: override.name } : null),
      ...(override.description ? { description: override.description } : null),
      ...(override.icon ? { icon: override.icon } : null),
    };
  });
}

export function applyPgcLocaleOverride(
  target: LocaleOverrideTarget,
  override?: LocaleOverrideBundle | null,
): LocaleOverrideTarget {
  if (!override) {
    return target;
  }

  const roleMap = createOverrideMap(override.roles);
  const cardMap = createOverrideMap(override.cards);
  const endingMap = createOverrideMap(override.endings);
  const shopMap = createOverrideMap(override.shopItems);
  const relicMap = createOverrideMap(override.relics);

  const baseRuleset = target.bundle.ruleset;
  const ruleset = override.ruleset
    ? {
        ...baseRuleset,
        ...(override.ruleset.title ? { title: override.ruleset.title } : null),
        ...(override.ruleset.description ? { description: override.ruleset.description } : null),
        ...(override.ruleset.stat_display
          ? {
              stat_display: {
                ...(baseRuleset.stat_display || {}),
                ...override.ruleset.stat_display,
              },
            }
          : null),
      }
    : baseRuleset;

  return {
    bundle: {
      ...target.bundle,
      ruleset,
      roles: applyRoleOverrides(target.bundle.roles, roleMap),
      cards: applyCardOverrides(target.bundle.cards, cardMap),
      endings: applyEndingOverrides(target.bundle.endings, endingMap),
    },
    shopItems: applyShopOverrides(target.shopItems, shopMap),
    relics: applyRelicOverrides(target.relics, relicMap),
  };
}
