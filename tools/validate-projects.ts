#!/usr/bin/env tsx
/**
 * Validate every project's `game.config.json` against ProjectConfigSchema.
 * Exits non-zero on the first failure so CI catches drift early.
 *
 * Run: `npm run validate:projects`
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { safeParseProjectConfig } from '../src/domain/creator/projectConfigSchema';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..');
const PROJECTS_DIR = path.join(ROOT, 'src', 'projects');

if (!fs.existsSync(PROJECTS_DIR)) {
  console.error(`[validate-projects] missing directory: ${PROJECTS_DIR}`);
  process.exit(1);
}

const entries = fs
  .readdirSync(PROJECTS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  // pgc-series is the shared engine, not a project instance
  .filter((d) => d.name !== 'pgc-series');

let failed = 0;
let validated = 0;

for (const entry of entries) {
  const configPath = path.join(PROJECTS_DIR, entry.name, 'game.config.json');
  if (!fs.existsSync(configPath)) {
    failed += 1;
    console.error(`[validate-projects] missing game.config.json: ${entry.name}`);
    continue;
  }

  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch (err) {
    failed += 1;
    console.error(`[validate-projects] invalid JSON in ${entry.name}/game.config.json:`, err);
    continue;
  }

  const result = safeParseProjectConfig(raw);
  if (!result.success) {
    failed += 1;
    console.error(`[validate-projects] schema mismatch in ${entry.name}/game.config.json:`);
    for (const issue of result.error.issues) {
      console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
    }
    continue;
  }

  // Cross-check: directory name must equal config.id
  if (result.data.id !== entry.name) {
    failed += 1;
    console.error(
      `[validate-projects] id mismatch in ${entry.name}: config says '${result.data.id}'`,
    );
    continue;
  }

  // Cross-check: rulesetPath (if declared) must exist
  if (result.data.rulesetPath) {
    const rulesetAbs = path.join(ROOT, result.data.rulesetPath);
    if (!fs.existsSync(rulesetAbs)) {
      failed += 1;
      console.error(
        `[validate-projects] rulesetPath does not exist for ${entry.name}: ${result.data.rulesetPath}`,
      );
      continue;
    }
  }

  validated += 1;
}

if (failed > 0) {
  console.error(`[validate-projects] FAILED — ${failed} project(s) had issues`);
  process.exit(1);
}

console.log(`[validate-projects] ok — validated ${validated} project(s)`);
