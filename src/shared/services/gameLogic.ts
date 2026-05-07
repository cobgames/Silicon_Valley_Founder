import type { Card, GameState, Stats, Ending } from '../types';
import { rng } from './random';
import {
  clamp,
  checkEnding as domainCheckEnding,
  pickNextCard as domainPickNextCard,
  canShowCard,
} from '@domain/engine';

export { clamp };

export const checkCondition = (card: Card, gameState: GameState): boolean => {
  return canShowCard(card, gameState);
};

export const pickNextCard = (cards: Card[], gameState: GameState): Card | null => {
  return domainPickNextCard(cards, gameState, rng);
};

export const checkEnding = (
  endings: Ending[],
  stats: Stats,
  tags: string[] = [],
  turnCount: number = 0,
): Ending | null => {
  return domainCheckEnding(endings, stats, tags, turnCount);
};
