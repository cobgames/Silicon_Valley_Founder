import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from './utils';

const requiredDirs = [
  'docs/guides',
  'docs/product',
  'docs/architecture',
  'docs/engineering',
  'docs/operations',
  'docs/reference',
  'docs/standards',
  'docs/archive',
  'docs/reference/wiki',
  'docs/Project_Sanctuary_Wiki',
];

const allowedRootFiles = new Set(['README.md', 'INDEX.md', 'migration-map.md']);
const allowedRootDirs = new Set([
  'guides',
  'product',
  'architecture',
  'engineering',
  'operations',
  'reference',
  'standards',
  'archive',
  'Project_Sanctuary_Wiki',
]);

let hasError = false;

for (const dir of requiredDirs) {
  if (!fs.existsSync(path.resolve(REPO_ROOT, dir))) {
    hasError = true;
    console.error(`[docs-structure] missing required directory: ${dir}`);
  }
}

const docsRoot = path.resolve(REPO_ROOT, 'docs');
const rootEntries = fs.readdirSync(docsRoot);
for (const entry of rootEntries) {
  const absoluteEntry = path.join(docsRoot, entry);
  const stat = fs.statSync(absoluteEntry);
  if (stat.isDirectory()) {
    if (!allowedRootDirs.has(entry)) {
      hasError = true;
      console.error(`[docs-structure] unexpected docs root directory: docs/${entry}`);
    }
  } else if (stat.isFile()) {
    if (!allowedRootFiles.has(entry)) {
      hasError = true;
      console.error(`[docs-structure] unexpected docs root file: docs/${entry}`);
    }
  }
}

const legacyWikiReadme = path.resolve(REPO_ROOT, 'docs/Project_Sanctuary_Wiki/README.md');
const legacyWikiIndex = path.resolve(
  REPO_ROOT,
  'docs/Project_Sanctuary_Wiki/Master_Documentation_Index.md',
);
if (!fs.existsSync(legacyWikiReadme) || !fs.existsSync(legacyWikiIndex)) {
  hasError = true;
  console.error('[docs-structure] missing compatibility files under docs/Project_Sanctuary_Wiki');
}

const abnormalDir = path.resolve(REPO_ROOT, 'docs/reference/wiki/04.');
if (fs.existsSync(abnormalDir)) {
  hasError = true;
  console.error('[docs-structure] abnormal empty directory still exists: docs/reference/wiki/04.');
}

if (hasError) {
  process.exit(1);
}

console.log('[docs-structure] ok. documentation tree matches required information architecture.');
