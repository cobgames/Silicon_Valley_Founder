// src/core/bundleAssetMap.ts
//
// ADR-0009 §4: bundle-self-describing asset map.
//
// Each PGC `bundle.json` may declare its own `image` / `images` paths on
// cards / endings / roles. This module collects those declarations into a
// single keyed lookup that the runtime asset-map fallback chain consults
// **before** the auto-generated `default-asset-map.json`. The order is:
//
//   1. localStorage `admin_asset_map_v1`         (admin live edits)
//   2. snapshotAssetMapStore (default-asset-map) (filesystem-derived seed)
//   3. bundleAssetMapStore   (this module)       (bundle.json self-describe)
//
// `default-asset-map.json` and the bundle self-describe layer are both
// "static defaults", but the bundle one wins because it is the design-time
// declaration: a creator who pinned `card_001.image.path` on the bundle
// always sees that image, no matter what the filesystem scanner would have
// picked. (For pre-§4 bundles with no `image` field on any entry, this layer
// is empty and the legacy default-asset-map remains the seed.)
//
// The store is rebuildable so admin-web / studio flows that mutate a bundle
// in memory can republish the keyed lookup without a full reload.

import type { Card, Ending, Role } from '@domain/engine/gameTypes';
import type { RulesetBundle } from '@domain/creator/packTypes';
import type { AssetMapEntry, AssetMapSlot } from './assetMap';

const bundleStore: Record<string, AssetMapEntry> = {};

function inferMimeType(pathValue: string, declared?: string): string {
  if (declared && declared.trim()) return declared.trim();
  const ext = pathValue.toLowerCase().match(/\.([a-z]+)$/)?.[1];
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    case 'svg':
      return 'image/svg+xml';
    default:
      return 'image/png';
  }
}

function key(projectId: string, assetId: string, slot: AssetMapSlot): string {
  return `${projectId}:${assetId}:${slot}`;
}

function entryFromImage(
  projectId: string,
  assetId: string,
  slot: AssetMapSlot,
  image: { path: string; mimeType?: string; source?: 'original' | 'final' },
  updatedAt: number,
): AssetMapEntry {
  if (image.source === 'final') {
    return {
      projectId,
      assetId,
      slot,
      source: 'final',
      finalPath: image.path,
      mimeType: inferMimeType(image.path, image.mimeType),
      updatedAt,
    };
  }
  return {
    projectId,
    assetId,
    slot,
    source: 'local',
    localPath: image.path,
    mimeType: inferMimeType(image.path, image.mimeType),
    updatedAt,
  };
}

function ingestCards(projectId: string, cards: Card[] | undefined, now: number) {
  if (!cards) return;
  for (const card of cards) {
    if (card.image?.path) {
      bundleStore[key(projectId, card.id, 'image')] = entryFromImage(
        projectId,
        card.id,
        'image',
        card.image,
        now,
      );
    }
  }
}

function ingestEndings(projectId: string, endings: Ending[] | undefined, now: number) {
  if (!endings) return;
  for (const ending of endings) {
    if (ending.image?.path) {
      bundleStore[key(projectId, ending.id, 'image')] = entryFromImage(
        projectId,
        ending.id,
        'image',
        ending.image,
        now,
      );
    }
  }
}

function ingestRoles(projectId: string, roles: Role[] | undefined, now: number) {
  if (!roles) return;
  const slots = ['avatar', 'portrait', 'background'] as const;
  for (const role of roles) {
    for (const slot of slots) {
      const declared = role.images?.[slot];
      if (declared?.path) {
        bundleStore[key(projectId, role.id, slot)] = entryFromImage(
          projectId,
          role.id,
          slot,
          declared,
          now,
        );
      }
    }
  }
}

/**
 * Replace all bundle self-describing entries for `projectId` with the assets
 * declared on this bundle. Call on bundle load, on snapshot rehydration, or
 * after admin-web has patched a bundle in memory.
 */
export function registerBundleAssetMap(projectId: string, bundle: RulesetBundle): void {
  const now = Date.now();
  // Drop existing entries for this project before re-ingesting.
  for (const k of Object.keys(bundleStore)) {
    if (k.startsWith(`${projectId}:`)) delete bundleStore[k];
  }
  ingestCards(projectId, bundle.cards, now);
  ingestEndings(projectId, bundle.endings, now);
  ingestRoles(projectId, bundle.roles, now);
}

export function getBundleAssetMapEntry(
  projectId: string,
  assetId: string,
  slot: AssetMapSlot,
): AssetMapEntry | null {
  return bundleStore[key(projectId, assetId, slot)] ?? null;
}

/** For tests + tooling. */
export function _resetBundleAssetMap(): void {
  for (const k of Object.keys(bundleStore)) delete bundleStore[k];
}

export function _bundleAssetMapSize(): number {
  return Object.keys(bundleStore).length;
}
