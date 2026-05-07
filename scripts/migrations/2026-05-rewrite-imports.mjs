#!/usr/bin/env node
/**
 * One-shot codemod for ADR-0003 (统一源码到 src/).
 *
 * Rewrites legacy `@/<root-dir>/...` imports to the new structured aliases:
 *   @/components/X    → @shared/components/X
 *   @/views/X         → @shared/views/X
 *   @/hooks/X         → @shared/hooks/X
 *   @/services/X      → @shared/services/X
 *   @/data/X          → @shared/data/X
 *   @/types           → @shared/types
 *   @/constants       → @shared/constants
 *   @/src/components/X → @shared/components/X
 *   @/src/stores/X     → @shared/stores/X
 *   @/src/platform/X   → @shared/services/platform/X
 *   @/src/i18n/X       → @shared/i18n/X
 *   @/src/config/X     → @shared/config/X
 *   @/src/test-platform → @shared/test-platform
 *   @/apps/X          → @app/X
 *   @/domain/X        → @domain/X
 *   @/projects/X      → @projects/X
 *   @/content/X       → @content/X
 *   @/core/X          → @core/X
 *
 * Run once after the move:
 *   node scripts/migrations/2026-05-rewrite-imports.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..', '..');

const SCAN_DIRS = ['src', 'tools', 'scripts'];
const SCAN_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);
const IGNORE_DIRS = new Set(['node_modules', 'dist', 'backups', 'image_gen', 'docs', 'migrations']);

// Order matters: more specific prefixes first.
// `R` = `(\.\.\/)+` (one or more `../`); `S` = `\.\.\/` for single up.
const UP = String.raw`(?:\.\.\/)+`;

const REWRITES = [
  // === @/-style aliased imports ===
  [/(['"])@\/src\/components\//g, '$1@shared/components/'],
  [/(['"])@\/src\/stores\//g, '$1@shared/stores/'],
  [/(['"])@\/src\/platform\//g, '$1@shared/services/platform/'],
  [/(['"])@\/src\/i18n\//g, '$1@shared/i18n/'],
  [/(['"])@\/src\/config\//g, '$1@shared/config/'],
  [/(['"])@\/src\/test-platform(['"\/])/g, '$1@shared/test-platform$2'],

  [/(['"])@\/components\//g, '$1@shared/components/'],
  [/(['"])@\/views\//g, '$1@shared/views/'],
  [/(['"])@\/hooks\//g, '$1@shared/hooks/'],
  [/(['"])@\/services\//g, '$1@shared/services/'],
  [/(['"])@\/data\//g, '$1@shared/data/'],
  [/(['"])@\/types(['"\/])/g, '$1@shared/types$2'],
  [/(['"])@\/constants(['"\/])/g, '$1@shared/constants$2'],

  [/(['"])@\/apps\//g, '$1@app/'],
  [/(['"])@\/domain\//g, '$1@domain/'],
  [/(['"])@\/projects\//g, '$1@projects/'],
  [/(['"])@\/content\//g, '$1@content/'],
  [/(['"])@\/core\//g, '$1@core/'],

  // === Relative imports that crossed migrated boundaries ===
  // `../src/components/X` (and deeper) → `@shared/components/X`
  [new RegExp(`(['"])${UP}src\\/components\\/`, 'g'), '$1@shared/components/'],
  [new RegExp(`(['"])${UP}src\\/stores\\/`, 'g'), '$1@shared/stores/'],
  [new RegExp(`(['"])${UP}src\\/platform\\/`, 'g'), '$1@shared/services/platform/'],
  [new RegExp(`(['"])${UP}src\\/i18n\\/`, 'g'), '$1@shared/i18n/'],
  [new RegExp(`(['"])${UP}src\\/config\\/`, 'g'), '$1@shared/config/'],
  [new RegExp(`(['"])${UP}src\\/test-platform(['"\\/])`, 'g'), '$1@shared/test-platform$2'],

  // `../views/X` etc. → aliases (only matches relative imports because plain alias paths don't start with .)
  [new RegExp(`(['"])${UP}views\\/`, 'g'), '$1@shared/views/'],
  [new RegExp(`(['"])${UP}components\\/`, 'g'), '$1@shared/components/'],
  [new RegExp(`(['"])${UP}hooks\\/`, 'g'), '$1@shared/hooks/'],
  [new RegExp(`(['"])${UP}services\\/`, 'g'), '$1@shared/services/'],
  [new RegExp(`(['"])${UP}data\\/`, 'g'), '$1@shared/data/'],

  [new RegExp(`(['"])${UP}domain\\/`, 'g'), '$1@domain/'],
  [new RegExp(`(['"])${UP}core\\/`, 'g'), '$1@core/'],
  [new RegExp(`(['"])${UP}projects\\/`, 'g'), '$1@projects/'],
  [new RegExp(`(['"])${UP}content\\/`, 'g'), '$1@content/'],
  [new RegExp(`(['"])${UP}apps\\/`, 'g'), '$1@app/'],

  // Bare `'../types'` and `'../constants'` (root-level files moved into shared/)
  [new RegExp(`(['"])${UP}types(['"\\/])`, 'g'), '$1@shared/types$2'],
  [new RegExp(`(['"])${UP}constants(['"\\/])`, 'g'), '$1@shared/constants$2'],
];

function walk(dir, files) {
  const ents = fs.readdirSync(dir, { withFileTypes: true });
  for (const ent of ents) {
    if (ent.name.startsWith('.')) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (IGNORE_DIRS.has(ent.name)) continue;
      walk(p, files);
    } else if (SCAN_EXTS.has(path.extname(ent.name))) {
      files.push(p);
    }
  }
  return files;
}

const files = [];
for (const d of SCAN_DIRS) {
  const abs = path.join(ROOT, d);
  if (fs.existsSync(abs)) walk(abs, files);
}

let changed = 0;
const samples = [];

for (const file of files) {
  const before = fs.readFileSync(file, 'utf8');
  let after = before;
  for (const [re, replacement] of REWRITES) {
    after = after.replace(re, replacement);
  }
  if (after !== before) {
    fs.writeFileSync(file, after, 'utf8');
    changed += 1;
    if (samples.length < 5) samples.push(path.relative(ROOT, file));
  }
}

console.log(`[rewrite-imports] modified ${changed} of ${files.length} files`);
if (samples.length) console.log(`[rewrite-imports] samples: ${samples.join(', ')}`);
