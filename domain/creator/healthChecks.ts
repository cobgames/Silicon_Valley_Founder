import type { Card, Ending, Role } from '../engine/gameTypes';
import type { PackIssue, RulesetBundle } from './packTypes';

const uniq = <T>(items: T[]) => Array.from(new Set(items));

const collectStartTagsFromRoles = (roles?: Role[]) => {
  if (!roles || roles.length === 0) return [];
  return uniq(roles.flatMap((r) => r.start_tags ?? []));
};

const collectTagsFromCard = (card: Card): { used: string[]; produced: string[] } => {
  const used: string[] = [];
  const produced: string[] = [];

  if (card.conditions?.has_tag) used.push(...card.conditions.has_tag);

  if (card.left.add_tag) produced.push(...card.left.add_tag);
  if (card.right.add_tag) produced.push(...card.right.add_tag);
  if (card.left.remove_tag) used.push(...card.left.remove_tag);
  if (card.right.remove_tag) used.push(...card.right.remove_tag);

  return { used: uniq(used), produced: uniq(produced) };
};

const collectTagsFromEnding = (ending: Ending): string[] => {
  const used: string[] = [];
  if (ending.condition?.has_tag) used.push(...ending.condition.has_tag);
  return uniq(used);
};

const findDuplicateIds = (items: { id: string }[]) => {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const item of items) {
    if (seen.has(item.id)) duplicates.push(item.id);
    else seen.add(item.id);
  }
  return duplicates;
};

const hasAnyTriggerEnding = (cards: Card[]) =>
  cards.some((c) => c.left.trigger_ending || c.right.trigger_ending);

const computeReachableTags = (cards: Card[], startTags: string[]) => {
  const reachable = new Set(startTags);
  let changed = true;

  while (changed) {
    changed = false;
    for (const card of cards) {
      const requiredTags = card.conditions?.has_tag ?? [];
      const canReach = requiredTags.every((t) => reachable.has(t));
      if (!canReach) continue;

      const produced = [
        ...(card.left.add_tag ?? []),
        ...(card.right.add_tag ?? [])
      ];
      for (const t of produced) {
        if (!reachable.has(t)) {
          reachable.add(t);
          changed = true;
        }
      }
    }
  }

  return reachable;
};

export interface HealthCheckOptions {
  startTags?: string[];
  maxUniqueRatioWarning?: number;
  maxUrgentCountWarning?: number;
  maxUrgentRatioWarning?: number;
}

export const runPackHealthChecks = (bundle: RulesetBundle, options: HealthCheckOptions = {}): PackIssue[] => {
  const issues: PackIssue[] = [];

  const startTags = options.startTags ?? collectStartTagsFromRoles(bundle.roles);
  const maxUniqueRatioWarning = options.maxUniqueRatioWarning ?? 0.35;
  const maxUrgentCountWarning = options.maxUrgentCountWarning ?? 8;
  const maxUrgentRatioWarning = options.maxUrgentRatioWarning ?? 0.2;

  // --- Basic sanity ---
  if (bundle.endings.length < 3) {
    issues.push({
      severity: 'warning',
      code: 'endings.too_few',
      message: `Recommended at least 3 endings (good/bad/hidden); found ${bundle.endings.length}.`,
      path: 'endings'
    });
  }

  const cardDupes = findDuplicateIds(bundle.cards);
  if (cardDupes.length > 0) {
    issues.push({
      severity: 'error',
      code: 'cards.duplicate_ids',
      message: `Duplicate card ids: ${uniq(cardDupes).join(', ')}`,
      path: 'cards'
    });
  }

  const endingDupes = findDuplicateIds(bundle.endings);
  if (endingDupes.length > 0) {
    issues.push({
      severity: 'error',
      code: 'endings.duplicate_ids',
      message: `Duplicate ending ids: ${uniq(endingDupes).join(', ')}`,
      path: 'endings'
    });
  }

  // --- trigger_ending references ---
  const endingIds = new Set(bundle.endings.map((e) => e.id));
  for (const card of bundle.cards) {
    for (const side of ['left', 'right'] as const) {
      const trigger = card[side].trigger_ending;
      if (trigger && !endingIds.has(trigger)) {
        issues.push({
          severity: 'error',
          code: 'cards.trigger_ending_missing',
          message: `Card ${card.id} ${side} triggers missing ending id: ${trigger}`,
          path: `cards.${card.id}.${side}.trigger_ending`
        });
      }
    }
  }

  // --- Tag connectivity (heuristic, ignores stats/turn gates) ---
  const allCardUsedTags = uniq(bundle.cards.flatMap((c) => collectTagsFromCard(c).used));
  const allCardProducedTags = uniq(bundle.cards.flatMap((c) => collectTagsFromCard(c).produced));
  const endingUsedTags = uniq(bundle.endings.flatMap((e) => collectTagsFromEnding(e)));

  const unreachableTags = allCardUsedTags
    .filter((t) => !startTags.includes(t))
    .filter((t) => !allCardProducedTags.includes(t));
  if (unreachableTags.length > 0) {
    issues.push({
      severity: 'warning',
      code: 'tags.unreachable',
      message: `Some tags are required but never produced (given startTags=[${startTags.join(', ')}]): ${unreachableTags.join(', ')}`,
      path: 'cards.conditions.has_tag'
    });
  }

  // If endings depend on tags, ensure those tags are at least reachable via tag graph.
  if (endingUsedTags.length > 0) {
    const reachable = computeReachableTags(bundle.cards, startTags);
    const unreachableEndingTags = endingUsedTags.filter((t) => !reachable.has(t));
    if (unreachableEndingTags.length > 0) {
      issues.push({
        severity: 'warning',
        code: 'endings.tags_unreachable',
        message: `Some ending tags may be unreachable via tag graph: ${unreachableEndingTags.join(', ')}`,
        path: 'endings.condition.has_tag'
      });
    }
  }

  // --- Dead-ending runs (heuristic) ---
  const anyConditionalEnding = bundle.endings.some((e) => e.condition);
  if (!anyConditionalEnding && !hasAnyTriggerEnding(bundle.cards)) {
    issues.push({
      severity: 'error',
      code: 'endings.unreachable_all',
      message: 'No endings have conditions and no cards trigger endings; endings can never occur.',
      path: 'endings'
    });
  }

  // --- Unique & urgent usage heuristics ---
  const uniqueCount = bundle.cards.filter((c) => c.config?.unique).length;
  const uniqueRatio = bundle.cards.length === 0 ? 0 : uniqueCount / bundle.cards.length;
  if (uniqueRatio > maxUniqueRatioWarning) {
    issues.push({
      severity: 'warning',
      code: 'cards.unique_too_many',
      message: `High unique card ratio (${(uniqueRatio * 100).toFixed(0)}%). Too many unique cards can drain the deck.`,
      path: 'cards'
    });
  }

  const urgentCards = bundle.cards.filter((c) => c.is_urgent);
  const urgentRatio = bundle.cards.length === 0 ? 0 : urgentCards.length / bundle.cards.length;
  if (urgentCards.length > maxUrgentCountWarning || urgentRatio > maxUrgentRatioWarning) {
    issues.push({
      severity: 'warning',
      code: 'cards.urgent_too_many',
      message: `High urgent card usage (${urgentCards.length}/${bundle.cards.length}). Urgent cards override normal selection when eligible.`,
      path: 'cards'
    });
  }

  // Urgent cards without conditions are almost always a mistake.
  for (const urgent of urgentCards) {
    if (!urgent.conditions) {
      issues.push({
        severity: 'warning',
        code: 'cards.urgent_without_conditions',
        message: `Urgent card ${urgent.id} has no conditions and may override normal flow unexpectedly.`,
        path: `cards.${urgent.id}.is_urgent`
      });
    }
  }

  return issues;
};
