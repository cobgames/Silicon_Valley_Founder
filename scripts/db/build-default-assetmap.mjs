#!/usr/bin/env node
/**
 * Scan `public/Assets/projects/<game>/{originals,final}/<assetId>/...` and
 * emit a flat list of `AssetMapEntry` objects into
 * `src/core/default-asset-map.json`. The runtime imports that JSON to seed
 * `snapshotAssetMapStore` so the in-game card / role / ending images render
 * out of the box on a fresh checkout, with no admin-web session required.
 *
 * Why this exists:
 *   - Card / role / ending images are looked up via
 *     `getAssetMapImageSrc(projectId, assetId, slot)` which reads localStorage
 *     `admin_asset_map_v1` (admin-only) plus the in-memory snapshot store.
 *   - localStorage is per-browser-profile and not in git → cross-machine
 *     reproducibility was broken.
 *   - This script restores reproducibility by treating the **filesystem
 *     layout** under `public/Assets/projects/` as the canonical default.
 *
 * Naming conventions handled:
 *   - originals: `<assetId>/<slot>/v<major>.<minor>.<ext>`
 *   - final:     `<assetId>/<slot>_final_v<major>.<minor>.<ext>`
 *
 * Tie-break: `final/` entries win over `originals/`; within each, highest
 * `v<n>.<m>` wins.
 *
 * Run: `npm run db:build-asset-map`
 */

import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../lib.mjs';

const ASSETS_PROJECTS_ROOT = path.join(REPO_ROOT, 'public', 'Assets', 'projects');
const OUTPUT_PATH = path.join(REPO_ROOT, 'src', 'core', 'default-asset-map.json');

const IMAGE_EXT = /\.(png|jpg|jpeg|webp|svg)$/i;
const VERSION_RE = /v(\d+)\.(\d+)/;
const FINAL_FILE_RE = /^([a-z]+)_final_v(\d+)\.(\d+)\.([a-z]+)$/i;

/** Compare two `v<a>.<b>` strings. Higher = newer. */
function versionScore(name) {
  const m = VERSION_RE.exec(name);
  if (!m) return 0;
  return Number(m[1]) * 1000 + Number(m[2]);
}

function listDirs(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name);
  } catch {
    return [];
  }
}

function listFiles(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => e.name);
  } catch {
    return [];
  }
}

/**
 * For `originals/<assetId>/<slot>/`, find the highest `v<n>.<m>` file.
 * Returns the public URL (`/Assets/...`) or null.
 */
function pickOriginalForSlot(game, assetId, slot) {
  const dir = path.join(ASSETS_PROJECTS_ROOT, game, 'originals', assetId, slot);
  const files = listFiles(dir).filter((f) => IMAGE_EXT.test(f));
  if (files.length === 0) return null;
  files.sort((a, b) => versionScore(b) - versionScore(a));
  const best = files[0];
  return `/Assets/projects/${game}/originals/${assetId}/${slot}/${best}`;
}

/**
 * For `final/<assetId>/`, group files by slot prefix and pick highest per slot.
 * Returns a map `{ slot: '/Assets/...' }`.
 */
function pickFinalsByAssetId(game, assetId) {
  const dir = path.join(ASSETS_PROJECTS_ROOT, game, 'final', assetId);
  const files = listFiles(dir).filter((f) => IMAGE_EXT.test(f));
  /** @type {Record<string, { file: string; score: number }>} */
  const bestBySlot = {};
  for (const file of files) {
    const m = FINAL_FILE_RE.exec(file);
    if (!m) continue;
    const slot = m[1].toLowerCase();
    const score = Number(m[2]) * 1000 + Number(m[3]);
    if (!bestBySlot[slot] || score > bestBySlot[slot].score) {
      bestBySlot[slot] = { file, score };
    }
  }
  /** @type {Record<string, string>} */
  const result = {};
  for (const [slot, { file }] of Object.entries(bestBySlot)) {
    result[slot] = `/Assets/projects/${game}/final/${assetId}/${file}`;
  }
  return result;
}

/** Build entries for one game. Walks both `originals/` and `final/`. */
function entriesForGame(game) {
  const gameDir = path.join(ASSETS_PROJECTS_ROOT, game);
  if (!statSync(gameDir, { throwIfNoEntry: false })?.isDirectory()) return [];

  /** @type {Map<string, any>} */
  const byKey = new Map();
  const now = Date.now();

  // Originals (lower priority — finals will overwrite)
  const originalsRoot = path.join(gameDir, 'originals');
  for (const assetId of listDirs(originalsRoot)) {
    for (const slot of listDirs(path.join(originalsRoot, assetId))) {
      const url = pickOriginalForSlot(game, assetId, slot);
      if (!url) continue;
      const key = `${game}:${assetId}:${slot}`;
      byKey.set(key, {
        projectId: game,
        assetId,
        slot,
        source: 'local',
        localPath: url,
        mimeType: mimeFromUrl(url),
        updatedAt: now,
      });
    }
  }

  // Finals (higher priority — overwrite originals)
  const finalRoot = path.join(gameDir, 'final');
  for (const assetId of listDirs(finalRoot)) {
    const slotMap = pickFinalsByAssetId(game, assetId);
    for (const [slot, url] of Object.entries(slotMap)) {
      const key = `${game}:${assetId}:${slot}`;
      byKey.set(key, {
        projectId: game,
        assetId,
        slot,
        source: 'local',
        localPath: url,
        mimeType: mimeFromUrl(url),
        updatedAt: now,
      });
    }
  }

  return Array.from(byKey.values()).sort((a, b) => {
    if (a.assetId !== b.assetId) return a.assetId.localeCompare(b.assetId);
    return a.slot.localeCompare(b.slot);
  });
}

function mimeFromUrl(url) {
  const ext = (url.match(/\.([a-z]+)(?:\?|$)/i)?.[1] || 'png').toLowerCase();
  return (
    {
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      webp: 'image/webp',
      svg: 'image/svg+xml',
    }[ext] || 'image/png'
  );
}

// ---------------------------------------------------------------------------

if (!statSync(ASSETS_PROJECTS_ROOT, { throwIfNoEntry: false })?.isDirectory()) {
  console.error(`[asset-map] missing dir: ${ASSETS_PROJECTS_ROOT}`);
  process.exit(1);
}

const games = listDirs(ASSETS_PROJECTS_ROOT);
const allEntries = [];
const summary = [];

for (const game of games) {
  const entries = entriesForGame(game);
  allEntries.push(...entries);
  summary.push(`  ${game}: ${entries.length} entries`);
}

mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
writeFileSync(OUTPUT_PATH, JSON.stringify(allEntries, null, 2) + '\n', 'utf8');

const sizeKB = (Buffer.byteLength(readFileSync(OUTPUT_PATH)) / 1024).toFixed(1);
console.log(`[asset-map] wrote ${path.relative(REPO_ROOT, OUTPUT_PATH)} (${sizeKB} KB)`);
console.log(summary.join('\n'));
console.log(`[asset-map] total: ${allEntries.length} entries`);
