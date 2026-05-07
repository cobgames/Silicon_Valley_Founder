import {
  LEGACY_CONDITION_FIELDS,
  type Card,
  type Choice,
  type Condition,
  type Effect,
  type Ending,
  type GameState,
  type Stats,
} from './gameTypes';

export interface RngLike {
  next(): number;
}

export const clamp = (num: number, min: number, max: number) => Math.min(Math.max(num, min), max);

interface BoundsAccumulator {
  min: Record<string, number>;
  max: Record<string, number>;
}

/** Merge legacy `min_money / max_sanity / ...` fields with the new
 * `minStats / maxStats` maps so the engine sees a single normalized shape. */
function collectBounds(condition: Condition): BoundsAccumulator {
  const min: Record<string, number> = { ...(condition.minStats || {}) };
  const max: Record<string, number> = { ...(condition.maxStats || {}) };
  for (const [field, [boundType, statKey]] of Object.entries(LEGACY_CONDITION_FIELDS)) {
    const value = (condition as Record<string, unknown>)[field];
    if (typeof value === 'number') {
      if (boundType === 'min') min[statKey] = value;
      else max[statKey] = value;
    }
  }
  return { min, max };
}

export const evaluateCondition = (
  condition: Condition,
  stats: Stats,
  tags: string[],
  turnCount: number,
): boolean => {
  const { min, max } = collectBounds(condition);
  for (const [statKey, threshold] of Object.entries(min)) {
    const current = Number(stats[statKey] ?? 0);
    if (current < threshold) return false;
  }
  for (const [statKey, threshold] of Object.entries(max)) {
    const current = Number(stats[statKey] ?? 0);
    if (current > threshold) return false;
  }

  if (condition.min_turn !== undefined && turnCount < condition.min_turn) return false;

  if (condition.has_tag) {
    const hasAll = condition.has_tag.every((tag) => tags.includes(tag));
    if (!hasAll) return false;
  }

  if (condition.stat && condition.op && condition.val !== undefined) {
    const currentVal = Number(stats[condition.stat] ?? 0);
    switch (condition.op) {
      case '<':
        if (!(currentVal < condition.val)) return false;
        break;
      case '<=':
        if (!(currentVal <= condition.val)) return false;
        break;
      case '>':
        if (!(currentVal > condition.val)) return false;
        break;
      case '>=':
        if (!(currentVal >= condition.val)) return false;
        break;
    }
  }

  return true;
};

export const checkEnding = (
  endings: Ending[],
  stats: Stats,
  tags: string[] = [],
  turnCount: number = 0,
): Ending | null => {
  for (const ending of endings) {
    if (!ending.condition) continue;
    if (evaluateCondition(ending.condition, stats, tags, turnCount)) return ending;
  }
  return null;
};

export const canShowCard = (card: Card, gameState: GameState): boolean => {
  if (!card.conditions) return true;
  return evaluateCondition(card.conditions, gameState.stats, gameState.tags, gameState.turnCount);
};

export interface PickNextCardOptions {
  cooldownTurns?: number;
  /**
   * The set of stat keys this game uses. When provided, low-stat boost
   * iterates over these rather than the legacy hard-coded four. Defaults to
   * the keys present on the current `gameState.stats`.
   */
  statKeys?: string[];
}

export const pickNextCard = (
  cards: Card[],
  gameState: GameState,
  rng: RngLike,
  options: PickNextCardOptions = {},
): Card | null => {
  const cooldownTurns = options.cooldownTurns ?? 8;
  const statKeys = options.statKeys ?? Object.keys(gameState.stats);

  const validCards = cards.filter((card) => {
    if (card.config?.unique && gameState.history.includes(card.id)) return false;
    return canShowCard(card, gameState);
  });

  const urgent = validCards.find((c) => c.is_urgent);
  if (urgent) return urgent;

  const recentHistory = gameState.history.slice(-cooldownTurns);
  let pool = validCards.filter((c) => !recentHistory.includes(c.id));
  if (pool.length === 0) pool = validCards;
  if (pool.length === 0) return cards[0] ?? null;

  const weightedCards = pool.map((card) => {
    let finalWeight = card.weight;

    for (const stat of statKeys) {
      if (Number(gameState.stats[stat] ?? 0) < 20) {
        const leftEffect = Number(card.left.effects[stat] ?? 0);
        const rightEffect = Number(card.right.effects[stat] ?? 0);
        if (leftEffect > 0 || rightEffect > 0) {
          finalWeight *= 5;
        }
      }
    }

    if (card.conditions?.has_tag) finalWeight *= 4;

    if (gameState.turnCount > 40) {
      if (card.conditions?.min_turn !== undefined && card.conditions.min_turn > 30) {
        finalWeight *= 2;
      }
    }

    return { card, finalWeight };
  });

  const totalWeight = weightedCards.reduce((acc, c) => acc + c.finalWeight, 0);
  let random = rng.next() * totalWeight;

  for (const item of weightedCards) {
    random -= item.finalWeight;
    if (random <= 0) return item.card;
  }

  return weightedCards[0].card;
};

export interface ApplyChoiceOptions {
  /**
   * Stat keys to apply the choice's effects to. Defaults to the union of
   * keys present on `gameState.stats` and `choice.effects` so already-known
   * stats are clamped even when an effect doesn't touch them.
   */
  statKeys?: string[];
  /** Inclusive lower bound for clamping each stat. Default 0. */
  minStat?: number;
  /** Inclusive upper bound for clamping each stat. Default 100. */
  maxStat?: number;
}

export interface ApplyChoiceResult {
  nextState: GameState;
  ending: Ending | null;
}

export const applyChoice = (
  gameState: GameState,
  choice: Choice,
  allEndings: Ending[],
  options: ApplyChoiceOptions = {},
): ApplyChoiceResult => {
  const minStat = options.minStat ?? 0;
  const maxStat = options.maxStat ?? 100;
  const statKeys = options.statKeys
    ? options.statKeys
    : Array.from(
        new Set([...Object.keys(gameState.stats), ...Object.keys(choice.effects as Effect)]),
      );

  const newStats: Stats = {};
  for (const key of statKeys) {
    const previous = Number(gameState.stats[key] ?? 0);
    const delta = Number((choice.effects as Effect)[key] ?? 0);
    newStats[key] = clamp(previous + delta, minStat, maxStat);
  }

  let newTags = [...gameState.tags];
  if (choice.add_tag) newTags = Array.from(new Set([...newTags, ...choice.add_tag]));
  if (choice.remove_tag) newTags = newTags.filter((t) => !choice.remove_tag?.includes(t));

  const turns = gameState.turnCount + 1;

  let ending: Ending | null = null;
  if (choice.trigger_ending) {
    ending = allEndings.find((e) => e.id === choice.trigger_ending) || null;
  }
  if (!ending) {
    ending = checkEnding(allEndings, newStats, newTags, turns);
  }

  const nextState: GameState = {
    ...gameState,
    stats: newStats,
    tags: newTags,
    turnCount: turns,
  };

  return { nextState, ending };
};
