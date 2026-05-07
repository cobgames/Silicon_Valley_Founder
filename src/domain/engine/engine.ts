import type { Card, Choice, Condition, Ending, GameState, Stats } from './gameTypes';

export interface RngLike {
  next(): number;
}

export const clamp = (num: number, min: number, max: number) => Math.min(Math.max(num, min), max);

export const evaluateCondition = (
  condition: Condition,
  stats: Stats,
  tags: string[],
  turnCount: number,
): boolean => {
  if (condition.min_money !== undefined && stats.money < condition.min_money) return false;
  if (condition.min_sanity !== undefined && stats.sanity < condition.min_sanity) return false;
  if (condition.min_team !== undefined && stats.team < condition.min_team) return false;
  if (condition.min_hype !== undefined && stats.hype < condition.min_hype) return false;

  if (condition.max_sanity !== undefined && stats.sanity > condition.max_sanity) return false;

  if (condition.min_turn !== undefined && turnCount < condition.min_turn) return false;

  if (condition.has_tag) {
    const hasAll = condition.has_tag.every((tag) => tags.includes(tag));
    if (!hasAll) return false;
  }

  if (condition.stat && condition.op && condition.val !== undefined) {
    const currentVal = stats[condition.stat];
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
}

export const pickNextCard = (
  cards: Card[],
  gameState: GameState,
  rng: RngLike,
  options: PickNextCardOptions = {},
): Card | null => {
  const cooldownTurns = options.cooldownTurns ?? 8;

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

    (['money', 'sanity', 'team', 'hype'] as const).forEach((stat) => {
      if (gameState.stats[stat] < 20) {
        if ((card.right.effects[stat] || 0) > 0 || (card.left.effects[stat] || 0) > 0) {
          finalWeight *= 5;
        }
      }
    });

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

export interface ApplyChoiceResult {
  nextState: GameState;
  ending: Ending | null;
}

export const applyChoice = (
  gameState: GameState,
  choice: Choice,
  allEndings: Ending[],
): ApplyChoiceResult => {
  const newStats: Stats = {
    money: clamp(gameState.stats.money + (choice.effects.money || 0), 0, 100),
    sanity: clamp(gameState.stats.sanity + (choice.effects.sanity || 0), 0, 100),
    team: clamp(gameState.stats.team + (choice.effects.team || 0), 0, 100),
    hype: clamp(gameState.stats.hype + (choice.effects.hype || 0), 0, 100),
  };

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
