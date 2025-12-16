
import { CARDS, ENDINGS } from '../constants';
import { Card, GameState, Stats, Ending, Condition } from '../types';
import { rng } from './random'; // Import the seeded RNG

export const clamp = (num: number, min: number, max: number) => Math.min(Math.max(num, min), max);

// Extracted core validation logic to be reused by both Cards and Endings
const evaluateCondition = (c: Condition, stats: Stats, tags: string[], turnCount: number): boolean => {
  if (c.min_money && stats.money < c.min_money) return false;
  if (c.min_sanity && stats.sanity < c.min_sanity) return false;
  if (c.min_team && stats.team < c.min_team) return false;
  if (c.min_hype && stats.hype < c.min_hype) return false;
  
  // Max checks (Useful for "Low Sanity" or "Low Money" conditions in complex endings)
  if (c.max_sanity && stats.sanity > c.max_sanity) return false;
  
  if (c.min_turn && turnCount < c.min_turn) return false;

  if (c.has_tag) {
    const hasAll = c.has_tag.every(t => tags.includes(t));
    if (!hasAll) return false;
  }

  // Legacy single stat check support
  if (c.stat && c.op && c.val !== undefined) {
    const currentVal = stats[c.stat];
    switch (c.op) {
      case '<': if (!(currentVal < c.val)) return false; break;
      case '<=': if (!(currentVal <= c.val)) return false; break;
      case '>': if (!(currentVal > c.val)) return false; break;
      case '>=': if (!(currentVal >= c.val)) return false; break;
    }
  }

  return true;
};

export const checkCondition = (card: Card, gameState: GameState): boolean => {
  if (!card.conditions) return true;
  return evaluateCondition(card.conditions, gameState.stats, gameState.tags, gameState.turnCount);
};

export const pickNextCard = (gameState: GameState): Card | null => {
  const COOLDOWN_TURNS = 8; 
  
  let validCards = CARDS.filter(card => {
    if (card.config?.unique && gameState.history.includes(card.id)) return false;
    return checkCondition(card, gameState);
  });

  const urgent = validCards.find(c => c.is_urgent);
  if (urgent) return urgent;

  const recentHistory = gameState.history.slice(-COOLDOWN_TURNS);
  let pool = validCards.filter(c => !recentHistory.includes(c.id));

  if (pool.length === 0) pool = validCards;
  if (pool.length === 0) return CARDS[0];

  const weightedCards = pool.map(card => {
    let finalWeight = card.weight;
    
    (['money', 'sanity', 'team', 'hype'] as const).forEach(stat => {
      if (gameState.stats[stat] < 20) {
         if ((card.right.effects[stat] || 0) > 0 || (card.left.effects[stat] || 0) > 0) {
           finalWeight *= 5;
         }
      }
    });

    if (card.conditions?.has_tag) finalWeight *= 4;

    if (gameState.turnCount > 40) {
        if (card.conditions?.min_turn && card.conditions.min_turn > 30) {
            finalWeight *= 2; 
        }
    }

    return { card, finalWeight };
  });

  const totalWeight = weightedCards.reduce((acc, c) => acc + c.finalWeight, 0);
  
  // USE SEEDED RNG HERE
  let random = rng.next() * totalWeight;
  
  for (const item of weightedCards) {
    random -= item.finalWeight;
    if (random <= 0) return item.card;
  }

  return weightedCards[0].card;
};

export const checkEnding = (stats: Stats, tags: string[] = [], turnCount: number = 0): Ending | null => {
  for (const ending of ENDINGS) {
    if (!ending.condition) continue;
    const matched = evaluateCondition(ending.condition, stats, tags, turnCount);
    if (matched) return ending;
  }
  return null;
};
