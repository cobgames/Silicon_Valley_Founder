import { describe, expect, it } from 'vitest';
import {
  applyChoice,
  canShowCard,
  checkEnding,
  clamp,
  evaluateCondition,
  pickNextCard,
  type RngLike,
} from './engine';
import type { Card, Choice, Effect, Ending, GameState, Stats } from './gameTypes';

const baseStats: Stats = { money: 50, sanity: 50, team: 50, hype: 50 };

const baseState: GameState = {
  stats: baseStats,
  tags: [],
  history: [],
  turnCount: 0,
  currentCard: null,
  isGameOver: false,
  ending: null,
  seed: 'test-seed',
  gameMode: 'NORMAL',
};

const makeCard = (over: Partial<Card> = {}): Card => ({
  id: over.id ?? 'card1',
  category: 'misc',
  text: 'Sample card',
  image_prompt: '',
  weight: 1,
  is_urgent: false,
  conditions: undefined,
  config: {},
  left: { text: 'left', effects: {} },
  right: { text: 'right', effects: {} },
  ...over,
});

class FixedRng implements RngLike {
  private values: number[];
  constructor(values: number[]) {
    this.values = [...values];
  }
  next(): number {
    return this.values.shift() ?? 0;
  }
}

// ============================================================================
// clamp
// ============================================================================

describe('clamp', () => {
  it('caps at max', () => {
    expect(clamp(150, 0, 100)).toBe(100);
  });
  it('floors at min', () => {
    expect(clamp(-5, 0, 100)).toBe(0);
  });
  it('passes through values in range', () => {
    expect(clamp(42, 0, 100)).toBe(42);
  });
});

// ============================================================================
// evaluateCondition
// ============================================================================

describe('evaluateCondition', () => {
  it('returns true for empty condition', () => {
    expect(evaluateCondition({}, baseStats, [], 0)).toBe(true);
  });

  it('honors min stat thresholds (legacy field)', () => {
    expect(evaluateCondition({ min_money: 100 }, baseStats, [], 0)).toBe(false);
    expect(evaluateCondition({ min_money: 10 }, baseStats, [], 0)).toBe(true);
  });

  it('honors max stat thresholds (legacy field)', () => {
    expect(evaluateCondition({ max_sanity: 30 }, baseStats, [], 0)).toBe(false);
    expect(evaluateCondition({ max_sanity: 80 }, baseStats, [], 0)).toBe(true);
  });

  it('honors generic minStats / maxStats maps', () => {
    expect(evaluateCondition({ minStats: { money: 100 } }, baseStats, [], 0)).toBe(false);
    expect(evaluateCondition({ minStats: { money: 10 } }, baseStats, [], 0)).toBe(true);
    expect(evaluateCondition({ maxStats: { sanity: 30 } }, baseStats, [], 0)).toBe(false);
    expect(evaluateCondition({ maxStats: { sanity: 80 } }, baseStats, [], 0)).toBe(true);
  });

  it('supports custom stat names beyond money/sanity/team/hype', () => {
    const customStats: Stats = { trust: 70, suspicion: 20 };
    expect(evaluateCondition({ minStats: { trust: 50 } }, customStats, [], 0)).toBe(true);
    expect(evaluateCondition({ minStats: { trust: 80 } }, customStats, [], 0)).toBe(false);
    expect(evaluateCondition({ maxStats: { suspicion: 30 } }, customStats, [], 0)).toBe(true);
    expect(evaluateCondition({ maxStats: { suspicion: 10 } }, customStats, [], 0)).toBe(false);
  });

  it('combines legacy + generic into a single check (legacy still wins per-stat)', () => {
    // Legacy `min_money: 80` overrides any value from `minStats.money` because
    // we copy it into the same record after seeding from minStats.
    expect(evaluateCondition({ minStats: { money: 10 }, min_money: 80 }, baseStats, [], 0)).toBe(
      false,
    );
  });

  it('honors min_turn', () => {
    expect(evaluateCondition({ min_turn: 5 }, baseStats, [], 3)).toBe(false);
    expect(evaluateCondition({ min_turn: 5 }, baseStats, [], 5)).toBe(true);
  });

  it('requires all has_tag tags', () => {
    expect(evaluateCondition({ has_tag: ['a', 'b'] }, baseStats, ['a'], 0)).toBe(false);
    expect(evaluateCondition({ has_tag: ['a', 'b'] }, baseStats, ['a', 'b'], 0)).toBe(true);
  });

  it('honors stat/op/val triples', () => {
    expect(evaluateCondition({ stat: 'money', op: '>', val: 49 }, baseStats, [], 0)).toBe(true);
    expect(evaluateCondition({ stat: 'money', op: '>', val: 50 }, baseStats, [], 0)).toBe(false);
    expect(evaluateCondition({ stat: 'money', op: '<=', val: 50 }, baseStats, [], 0)).toBe(true);
  });
});

describe('applyChoice (generic stats)', () => {
  it('clamps custom stat names declared by the game', () => {
    const customState: GameState = {
      ...baseState,
      stats: { trust: 50, suspicion: 90 } as Stats,
    };
    const choice: Choice = {
      text: 'press',
      effects: { trust: -200, suspicion: 200 } as Effect,
    };
    const { nextState } = applyChoice(customState, choice, []);
    expect(nextState.stats.trust).toBe(0);
    expect(nextState.stats.suspicion).toBe(100);
  });

  it('preserves untouched stat keys at clamped current values', () => {
    const customState: GameState = {
      ...baseState,
      stats: { trust: 70, suspicion: 30 } as Stats,
    };
    const choice: Choice = { text: 'idle', effects: {} as Effect };
    const { nextState } = applyChoice(customState, choice, []);
    expect(nextState.stats).toEqual({ trust: 70, suspicion: 30 });
  });
});

// ============================================================================
// checkEnding
// ============================================================================

describe('checkEnding', () => {
  const success: Ending = {
    id: 'success_money',
    type: 'GOOD_END',
    title: 'Rich',
    text: '',
    image_prompt: '',
    condition: { min_money: 90 },
  };

  const burnout: Ending = {
    id: 'burnout',
    type: 'BAD_END',
    title: 'Burnout',
    text: '',
    image_prompt: '',
    condition: { max_sanity: 5 },
  };

  it('returns null when no ending matches', () => {
    expect(checkEnding([success, burnout], baseStats, [], 0)).toBeNull();
  });

  it('returns the first matching ending', () => {
    expect(checkEnding([success, burnout], { ...baseStats, money: 95 }, [], 0)).toBe(success);
  });

  it('skips endings without conditions', () => {
    const noCondition = { ...success, condition: undefined as unknown as typeof success.condition };
    expect(checkEnding([noCondition], baseStats, [], 0)).toBeNull();
  });
});

// ============================================================================
// canShowCard
// ============================================================================

describe('canShowCard', () => {
  it('always shows cards without conditions', () => {
    expect(canShowCard(makeCard(), baseState)).toBe(true);
  });

  it('respects card conditions', () => {
    const gated = makeCard({ conditions: { min_money: 80 } });
    expect(canShowCard(gated, baseState)).toBe(false);
    expect(canShowCard(gated, { ...baseState, stats: { ...baseStats, money: 90 } })).toBe(true);
  });
});

// ============================================================================
// pickNextCard
// ============================================================================

describe('pickNextCard', () => {
  it('returns null when the deck is empty', () => {
    expect(pickNextCard([], baseState, new FixedRng([0]))).toBe(null);
  });

  it('falls back to the first card when nothing passes conditions', () => {
    const card = makeCard({ id: 'gated', conditions: { min_money: 200 } });
    // Engine intentionally bails out to the first card so the game never deadlocks.
    expect(pickNextCard([card], baseState, new FixedRng([0]))?.id).toBe('gated');
  });

  it('prefers urgent cards over weighted choice', () => {
    const calm = makeCard({ id: 'calm', weight: 100 });
    const urgent = makeCard({ id: 'urgent', weight: 1, is_urgent: true });
    const picked = pickNextCard([calm, urgent], baseState, new FixedRng([0.99]));
    expect(picked?.id).toBe('urgent');
  });

  it('skips unique cards already in history', () => {
    const seen = makeCard({ id: 'unique', config: { unique: true } });
    const fresh = makeCard({ id: 'fresh' });
    const state: GameState = { ...baseState, history: ['unique'] };
    const picked = pickNextCard([seen, fresh], state, new FixedRng([0.5]));
    expect(picked?.id).toBe('fresh');
  });

  it('avoids cards on cooldown when alternatives exist', () => {
    const recent = makeCard({ id: 'recent' });
    const fresh = makeCard({ id: 'fresh' });
    const state: GameState = {
      ...baseState,
      history: Array.from({ length: 5 }, () => 'recent'),
    };
    const picked = pickNextCard([recent, fresh], state, new FixedRng([0.5]), {
      cooldownTurns: 8,
    });
    expect(picked?.id).toBe('fresh');
  });
});

// ============================================================================
// applyChoice
// ============================================================================

describe('applyChoice', () => {
  it('applies effects clamped to [0,100]', () => {
    const choice: Choice = { text: 'risky', effects: { money: 200, sanity: -200 } };
    const { nextState } = applyChoice(baseState, choice, []);
    expect(nextState.stats.money).toBe(100);
    expect(nextState.stats.sanity).toBe(0);
  });

  it('adds and removes tags atomically', () => {
    const choice: Choice = {
      text: 'pivot',
      effects: {},
      add_tag: ['has_pivoted'],
      remove_tag: ['burned_out'],
    };
    const before: GameState = { ...baseState, tags: ['burned_out', 'co_founded'] };
    const { nextState } = applyChoice(before, choice, []);
    expect(nextState.tags).toContain('has_pivoted');
    expect(nextState.tags).toContain('co_founded');
    expect(nextState.tags).not.toContain('burned_out');
  });

  it('increments turnCount', () => {
    const { nextState } = applyChoice(baseState, { text: '', effects: {} }, []);
    expect(nextState.turnCount).toBe(1);
  });

  it('triggers explicit ending when choice declares one', () => {
    const ending: Ending = {
      id: 'pivot_success',
      type: 'GOOD_END',
      title: '',
      text: '',
      image_prompt: '',
      condition: {},
    };
    const choice: Choice = { text: '', effects: {}, trigger_ending: 'pivot_success' };
    const { ending: triggered } = applyChoice(baseState, choice, [ending]);
    expect(triggered).toBe(ending);
  });

  it('detects implicit ending after stat changes', () => {
    const ending: Ending = {
      id: 'broke',
      type: 'BAD_END',
      title: '',
      text: '',
      image_prompt: '',
      condition: { stat: 'money', op: '<=', val: 0 },
    };
    const choice: Choice = { text: '', effects: { money: -100 } };
    const { ending: triggered } = applyChoice(baseState, choice, [ending]);
    expect(triggered).toBe(ending);
  });
});
