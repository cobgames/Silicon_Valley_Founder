// src/core/bundleAssetMap.test.ts
//
// ADR-0009 §4: bundle-self-describing asset map. These tests pin down the
// extraction logic (from card / role / ending → keyed AssetMapEntry) and
// the lookup precedence in the assetMap fallback chain.

import { afterEach, describe, expect, it } from 'vitest';
import {
  _bundleAssetMapSize,
  _resetBundleAssetMap,
  getBundleAssetMapEntry,
  registerBundleAssetMap,
} from './bundleAssetMap';
import { getAssetMap, replaceSnapshotAssetMaps } from './assetMap';
import type { RulesetBundle } from '@domain/creator/packTypes';

const sampleBundle: RulesetBundle = {
  ruleset: {
    pack_id: 'demo',
    version: '1.0.0',
    title: 'Demo',
    stats: ['money'],
  },
  cards: [
    {
      id: 'card_001',
      category: 'misc',
      text: 'Sample',
      weight: 1,
      image_prompt: 'a microchip',
      left: { text: 'L', effects: {} },
      right: { text: 'R', effects: {} },
      image: {
        path: '/Assets/projects/demo/originals/card_001/image/v2.1.jpg',
        mimeType: 'image/jpeg',
        source: 'original',
      },
    },
    {
      id: 'card_no_image',
      category: 'misc',
      text: 'Plain',
      weight: 1,
      image_prompt: '',
      left: { text: 'L', effects: {} },
      right: { text: 'R', effects: {} },
    },
  ],
  endings: [
    {
      id: 'end_demo_good',
      type: 'GOOD_END',
      title: 'Good',
      text: '',
      image_prompt: '',
      condition: {},
      image: {
        path: '/Assets/projects/demo/final/end_demo_good/image_final.png',
        source: 'final',
      },
    },
  ],
  roles: [
    {
      id: 'role_demo',
      name: 'Demo',
      description: '',
      price: 0,
      icon: '🎭',
      start_stats: { money: 50 },
      start_tags: [],
      avatar_prompt: '',
      images: {
        avatar: { path: '/Assets/projects/demo/originals/role_demo/avatar/v1.0.png' },
        portrait: { path: '/Assets/projects/demo/originals/role_demo/portrait/v1.0.png' },
      },
    },
  ],
};

afterEach(() => {
  _resetBundleAssetMap();
});

describe('registerBundleAssetMap', () => {
  it('extracts card.image into the lookup', () => {
    registerBundleAssetMap('demo', sampleBundle);
    const entry = getBundleAssetMapEntry('demo', 'card_001', 'image');
    expect(entry).not.toBeNull();
    expect(entry?.localPath).toBe('/Assets/projects/demo/originals/card_001/image/v2.1.jpg');
    expect(entry?.source).toBe('local');
    expect(entry?.mimeType).toBe('image/jpeg');
  });

  it('marks finalized endings as `final` source', () => {
    registerBundleAssetMap('demo', sampleBundle);
    const entry = getBundleAssetMapEntry('demo', 'end_demo_good', 'image');
    expect(entry?.source).toBe('final');
    expect(entry?.finalPath).toBe('/Assets/projects/demo/final/end_demo_good/image_final.png');
    expect(entry?.localPath).toBeUndefined();
  });

  it('extracts each role image slot independently', () => {
    registerBundleAssetMap('demo', sampleBundle);
    expect(getBundleAssetMapEntry('demo', 'role_demo', 'avatar')?.localPath).toBe(
      '/Assets/projects/demo/originals/role_demo/avatar/v1.0.png',
    );
    expect(getBundleAssetMapEntry('demo', 'role_demo', 'portrait')?.localPath).toBe(
      '/Assets/projects/demo/originals/role_demo/portrait/v1.0.png',
    );
    // background was not declared
    expect(getBundleAssetMapEntry('demo', 'role_demo', 'background')).toBeNull();
  });

  it('skips entries without an image declaration', () => {
    registerBundleAssetMap('demo', sampleBundle);
    expect(getBundleAssetMapEntry('demo', 'card_no_image', 'image')).toBeNull();
  });

  it('replaces (does not merge) on re-register so stale entries are evicted', () => {
    registerBundleAssetMap('demo', sampleBundle);
    const sizeBefore = _bundleAssetMapSize();
    expect(sizeBefore).toBeGreaterThan(0);

    const reduced: RulesetBundle = { ...sampleBundle, cards: [], endings: [], roles: [] };
    registerBundleAssetMap('demo', reduced);
    expect(_bundleAssetMapSize()).toBe(0);
  });

  it('keeps other projects untouched on re-register', () => {
    registerBundleAssetMap('demo', sampleBundle);
    registerBundleAssetMap('other', sampleBundle);
    const beforeOther = _bundleAssetMapSize();
    expect(beforeOther).toBeGreaterThan(0);

    registerBundleAssetMap('demo', { ...sampleBundle, cards: [], endings: [], roles: [] });
    // demo entries gone, other entries stay.
    expect(getBundleAssetMapEntry('demo', 'card_001', 'image')).toBeNull();
    expect(getBundleAssetMapEntry('other', 'card_001', 'image')).not.toBeNull();
  });
});

describe('assetMap fallback precedence (ADR-0009 §4)', () => {
  it('returns bundle self-describe entry when nothing else has a match', () => {
    registerBundleAssetMap('demo', sampleBundle);
    const entry = getAssetMap('demo', 'card_001', 'image');
    expect(entry?.localPath).toBe('/Assets/projects/demo/originals/card_001/image/v2.1.jpg');
  });

  it('snapshot store wins over bundle self-describe', () => {
    registerBundleAssetMap('demo', sampleBundle);
    replaceSnapshotAssetMaps('demo', [
      {
        projectId: 'demo',
        assetId: 'card_001',
        slot: 'image',
        source: 'local',
        localPath: '/Assets/snapshot-override.png',
        updatedAt: Date.now(),
      },
    ]);
    const entry = getAssetMap('demo', 'card_001', 'image');
    expect(entry?.localPath).toBe('/Assets/snapshot-override.png');
    // cleanup
    replaceSnapshotAssetMaps('demo', []);
  });

  it('returns null when nothing in any layer matches', () => {
    registerBundleAssetMap('demo', sampleBundle);
    expect(getAssetMap('demo', 'unknown_card', 'image')).toBeNull();
  });
});
