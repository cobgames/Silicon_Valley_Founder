import fs from 'node:fs';
import path from 'node:path';

import { ALL_CARDS } from '../data/cards/index';
import { ENDINGS } from '../data/endings';
import { ROLES } from '../data/roles';

import type { RulesetBundle } from '../domain/creator/packTypes';

const writeJson = (filePath: string, data: unknown) => {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
};

const projectId = process.argv[2] ?? 'sv-founder';
if (projectId !== 'sv-founder') {
  console.error('Only sv-founder export is wired for now.');
  process.exit(2);
}

const rulesetPath = path.join('content', 'pgc', 'sv-founder', 'ruleset.json');
const ruleset = JSON.parse(fs.readFileSync(rulesetPath, 'utf8'));

const bundle: RulesetBundle = {
  ruleset,
  roles: ROLES,
  cards: ALL_CARDS,
  endings: ENDINGS
};

const outPath = path.join('content', 'pgc', 'sv-founder', 'bundles', 'v1', 'bundle.json');
writeJson(outPath, bundle);

console.log(`Exported PGC bundle -> ${outPath}`);

