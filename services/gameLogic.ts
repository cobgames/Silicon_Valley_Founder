
import { CARDS, ENDINGS } from '../constants';
import type { Card, GameState, Stats, Ending } from '../types';
import { rng } from './random';
import { clamp, checkEnding as domainCheckEnding, pickNextCard as domainPickNextCard, canShowCard } from '../domain/engine';

export { clamp };

export const checkCondition = (card: Card, gameState: GameState): boolean => {
  return canShowCard(card, gameState);
};

export const pickNextCard = (gameState: GameState): Card | null => {
  return domainPickNextCard(CARDS, gameState, rng);
};

export const checkEnding = (stats: Stats, tags: string[] = [], turnCount: number = 0): Ending | null => {
  return domainCheckEnding(ENDINGS, stats, tags, turnCount);
};
