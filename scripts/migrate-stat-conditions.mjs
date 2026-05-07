// scripts/migrate-stat-conditions.mjs
//
// One-shot migration for ADR-0009 §1: rewrite Condition objects in PGC
// bundle.json files so they use generic `minStats / maxStats` maps instead
// of the legacy `min_money / min_sanity / min_team / min_hype / max_sanity`
// fields. The engine still accepts both shapes — this script is purely a
// data-cleanup pass to make the bundles representative of the new contract.
//
// Run: `node scripts/migrate-stat-conditions.mjs`

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const PGC_ROOT = path.join(REPO_ROOT, 'src', 'content', 'pgc');

const LEGACY_MIN = { min_money: 'money', min_sanity: 'sanity', min_team: 'team', min_hype: 'hype' };
const LEGACY_MAX = { max_sanity: 'sanity' };

function migrateCondition(condition) {
  if (!condition || typeof condition !== 'object' || Array.isArray(condition)) {
    return condition;
  }
  const next = { ...condition };
  const minStats = { ...(next.minStats || {}) };
  const maxStats = { ...(next.maxStats || {}) };
  let touched = false;

  for (const [legacy, statKey] of Object.entries(LEGACY_MIN)) {
    if (typeof next[legacy] === 'number') {
      minStats[statKey] = next[legacy];
      delete next[legacy];
      touched = true;
    }
  }
  for (const [legacy, statKey] of Object.entries(LEGACY_MAX)) {
    if (typeof next[legacy] === 'number') {
      maxStats[statKey] = next[legacy];
      delete next[legacy];
      touched = true;
    }
  }
  if (Object.keys(minStats).length > 0) next.minStats = minStats;
  if (Object.keys(maxStats).length > 0) next.maxStats = maxStats;
  return touched ? next : condition;
}

function walk(value) {
  if (Array.isArray(value)) {
    return value.map((item) => walk(item));
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, child] of Object.entries(value)) {
      if (key === 'conditions' || key === 'condition') {
        out[key] = migrateCondition(child);
      } else {
        out[key] = walk(child);
      }
    }
    return out;
  }
  return value;
}

async function main() {
  const projects = await fs.readdir(PGC_ROOT, { withFileTypes: true });
  let totalFiles = 0;
  let totalTouched = 0;
  for (const entry of projects) {
    if (!entry.isDirectory()) continue;
    const bundlePath = path.join(PGC_ROOT, entry.name, 'bundles', 'v1', 'bundle.json');
    try {
      const raw = await fs.readFile(bundlePath, 'utf8');
      const original = JSON.parse(raw);
      const migrated = walk(original);
      totalFiles += 1;
      const before = JSON.stringify(original);
      const after = JSON.stringify(migrated);
      if (before === after) {
        console.log(`[skip ] ${entry.name} — no legacy fields`);
        continue;
      }
      const formatted = `${JSON.stringify(migrated, null, 2)}\n`;
      await fs.writeFile(bundlePath, formatted, 'utf8');
      totalTouched += 1;
      console.log(`[write] ${entry.name} — migrated`);
    } catch (error) {
      if (error && error.code === 'ENOENT') continue;
      throw error;
    }
  }
  console.log(`done — ${totalTouched}/${totalFiles} bundles rewritten`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
