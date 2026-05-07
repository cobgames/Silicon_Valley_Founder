// scripts/validate-bundle-images.mjs
//
// ADR-0009 §4: walk every PGC bundle.json and verify each declared image path
// (`card.image`, `ending.image`, `role.images.{avatar|portrait|background}`)
// resolves to a real file under `public/`. Exits non-zero on any miss.
//
// Run: `node scripts/validate-bundle-images.mjs`

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const PGC_ROOT = path.join(REPO_ROOT, 'src', 'content', 'pgc');
const PUBLIC_ROOT = path.join(REPO_ROOT, 'public');

const PATH_RE = /^\/Assets\/[A-Za-z0-9/_.-]+\.(png|jpe?g|webp|svg)$/i;

async function exists(absPath) {
  try {
    await fs.access(absPath);
    return true;
  } catch {
    return false;
  }
}

async function checkPath(declared, label, errors) {
  if (!declared || typeof declared !== 'object') return;
  const value = String(declared.path || '').trim();
  if (!value) {
    errors.push(`${label}: image entry has no path`);
    return;
  }
  if (!PATH_RE.test(value)) {
    errors.push(`${label}: invalid path "${value}" (must be /Assets/...<ext>)`);
    return;
  }
  const abs = path.join(PUBLIC_ROOT, value.replace(/^\//, ''));
  if (!(await exists(abs))) {
    errors.push(`${label}: file not found: ${value}`);
  }
}

async function checkBundle(seriesId, bundle) {
  const errors = [];
  let declarations = 0;
  for (const card of bundle.cards || []) {
    if (card.image) {
      declarations += 1;
      await checkPath(card.image, `${seriesId}.card[${card.id}].image`, errors);
    }
  }
  for (const ending of bundle.endings || []) {
    if (ending.image) {
      declarations += 1;
      await checkPath(ending.image, `${seriesId}.ending[${ending.id}].image`, errors);
    }
  }
  for (const role of bundle.roles || []) {
    for (const slot of ['avatar', 'portrait', 'background']) {
      const declared = role.images?.[slot];
      if (declared) {
        declarations += 1;
        await checkPath(declared, `${seriesId}.role[${role.id}].images.${slot}`, errors);
      }
    }
  }
  return { declarations, errors };
}

async function main() {
  const projects = await fs.readdir(PGC_ROOT, { withFileTypes: true });
  let totalDeclarations = 0;
  let totalErrors = 0;
  for (const entry of projects) {
    if (!entry.isDirectory()) continue;
    const bundlePath = path.join(PGC_ROOT, entry.name, 'bundles', 'v1', 'bundle.json');
    let raw;
    try {
      raw = await fs.readFile(bundlePath, 'utf8');
    } catch (err) {
      if (err.code === 'ENOENT') continue;
      throw err;
    }
    const bundle = JSON.parse(raw);
    const { declarations, errors } = await checkBundle(entry.name, bundle);
    totalDeclarations += declarations;
    totalErrors += errors.length;
    if (declarations === 0) {
      console.log(`[skip ] ${entry.name} — no self-describing image declarations`);
      continue;
    }
    if (errors.length === 0) {
      console.log(`[ok   ] ${entry.name} — ${declarations} declarations`);
    } else {
      console.log(`[fail ] ${entry.name} — ${errors.length}/${declarations} broken`);
      for (const msg of errors) console.log(`         ${msg}`);
    }
  }
  console.log(`done — checked ${totalDeclarations} declarations, ${totalErrors} broken`);
  if (totalErrors > 0) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
