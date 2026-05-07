#!/usr/bin/env node
/**
 * Fix-up companion to 2026-05-rewrite-imports.mjs.
 *
 * The previous codemod was too aggressive: it rewrote `../X/...` relative
 * imports to `@shared/X/...` even when the original `X/` was a SUBDIR of an
 * app (e.g. `apps/admin-web/services/`), not the project root. Those rewrites
 * now point at non-existent files.
 *
 * This script walks every import in src/ and:
 *   - if the import already resolves to a real file, leaves it alone;
 *   - otherwise, tries to find an in-app equivalent by walking up the file's
 *     ancestors and looking for a matching subpath. If found, rewrites the
 *     import to a relative path against that location.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..', '..');

const ALIAS_MAP = {
  '@app': path.join(ROOT, 'src/apps'),
  '@shared': path.join(ROOT, 'src/shared'),
  '@domain': path.join(ROOT, 'src/domain'),
  '@projects': path.join(ROOT, 'src/projects'),
  '@content': path.join(ROOT, 'src/content'),
  '@core': path.join(ROOT, 'src/core'),
  '@': path.join(ROOT, 'src'),
};

const SCAN_DIRS = ['src'];
const SCAN_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);
const IGNORE_DIRS = new Set(['node_modules', 'dist', 'backups']);
const RESOLVE_EXTS = ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx', '/index.js'];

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

function resolveAlias(importPath) {
  for (const [alias, target] of Object.entries(ALIAS_MAP)) {
    if (importPath === alias) return target;
    if (importPath.startsWith(alias + '/')) {
      return path.join(target, importPath.slice(alias.length + 1));
    }
  }
  return null;
}

function fileExistsAtAny(base) {
  for (const ext of RESOLVE_EXTS) {
    if (fs.existsSync(base + ext)) return true;
  }
  return false;
}

/**
 * Try to find an in-app sibling for an import that fails to resolve.
 * Walks up `fromFile`'s ancestors (within src/) and checks if the suffix
 * after the alias prefix exists relative to that ancestor.
 */
function findInAppFallback(importPath, fromFile) {
  const aliasMatch = /^(@[a-z]+)\/(.+)$/.exec(importPath);
  if (!aliasMatch) return null;
  const suffix = aliasMatch[2]; // e.g. "services/foo" for `@shared/services/foo`

  let dir = path.dirname(fromFile);
  const srcRoot = path.join(ROOT, 'src');
  while (dir.startsWith(srcRoot)) {
    const candidate = path.join(dir, suffix);
    if (fileExistsAtAny(candidate)) return candidate;
    if (dir === srcRoot) break;
    dir = path.dirname(dir);
  }
  return null;
}

function toRelativeImport(fromFile, targetAbs) {
  let rel = path.relative(path.dirname(fromFile), targetAbs);
  rel = rel.replace(/\\/g, '/');
  if (!rel.startsWith('.')) rel = './' + rel;
  return rel;
}

const files = [];
for (const d of SCAN_DIRS) walk(path.join(ROOT, d), files);

const importRe = /(['"])(@(?:app|shared|domain|projects|content|core)\/[^'"]+|@\/[^'"]+)(['"])/g;
let changed = 0;
let fixed = 0;
const samples = [];

for (const file of files) {
  const before = fs.readFileSync(file, 'utf8');
  let after = before;
  // The forward codemod over-rewrote relative imports that pointed to
  // SIBLINGS within a tree (e.g. `../types` from inside services/ai/ became
  // `@shared/types` instead of staying as a sibling reference). For every
  // alias-style import we see, if there's an in-tree sibling matching the
  // alias suffix, prefer that — it's almost certainly the original intent.
  after = after.replace(importRe, (match, q1, importPath, q2) => {
    const fallback = findInAppFallback(importPath, file);
    if (fallback) {
      const aliasResolved = resolveAlias(importPath);
      // Only override the alias resolution if the fallback is closer (deeper
      // in the file's own subtree) than the alias target. Closer = its
      // absolute path is a proper prefix of the file's directory.
      const aliasOk = aliasResolved && fileExistsAtAny(aliasResolved);
      const fileDir = path.dirname(file);
      const fallbackTreeRoot = path.dirname(fallback);
      const fallbackIsAncestor =
        fileDir === fallbackTreeRoot || fileDir.startsWith(fallbackTreeRoot + path.sep);

      if (!aliasOk || fallbackIsAncestor) {
        fixed += 1;
        return q1 + toRelativeImport(file, fallback) + q2;
      }
    }
    return match;
  });
  if (after !== before) {
    fs.writeFileSync(file, after, 'utf8');
    changed += 1;
    if (samples.length < 5) samples.push(path.relative(ROOT, file));
  }
}

console.log(`[fix-overrewrites] reverted ${fixed} imports across ${changed} files`);
if (samples.length) console.log(`[fix-overrewrites] samples: ${samples.join(', ')}`);
