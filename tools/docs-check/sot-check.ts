import fs from 'node:fs';
import path from 'node:path';
import { governedDocFiles, normalizeText, parseFrontmatter, toRepoPath } from './utils';

const files = governedDocFiles();
const sotTitleGroups = new Map<string, string[]>();
const requiredSotRoots = [
  'docs/guides',
  'docs/product',
  'docs/architecture',
  'docs/engineering',
  'docs/operations',
  'docs/reference',
  'docs/standards',
  'src/shared/services/ai/docs',
];

const sotPerRoot = new Map<string, number>();
for (const root of requiredSotRoots) {
  sotPerRoot.set(root, 0);
}

let hasError = false;

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  const frontmatter = parseFrontmatter(content);
  if (!frontmatter.hasFrontmatter) {
    continue;
  }

  const repoPath = toRepoPath(file);
  const title = frontmatter.data.title || repoPath;
  const status = frontmatter.data.status;
  const isSot = frontmatter.data.source_of_truth === 'yes';

  if (isSot) {
    if (status !== 'active' && status !== 'deprecated') {
      hasError = true;
      console.error(
        `[docs-sot] source_of_truth=yes requires active/deprecated status: ${repoPath}`,
      );
    }

    const normalizedTitle = normalizeText(title);
    if (!sotTitleGroups.has(normalizedTitle)) {
      sotTitleGroups.set(normalizedTitle, []);
    }
    sotTitleGroups.get(normalizedTitle)?.push(repoPath);

    for (const root of requiredSotRoots) {
      if (repoPath === root || repoPath.startsWith(`${root}/`)) {
        sotPerRoot.set(root, (sotPerRoot.get(root) || 0) + 1);
      }
    }
  }

  if (status === 'deprecated' && !frontmatter.data.supersedes) {
    hasError = true;
    console.error(`[docs-sot] deprecated doc missing supersedes: ${repoPath}`);
  }
}

for (const [titleKey, paths] of sotTitleGroups.entries()) {
  if (paths.length > 1) {
    hasError = true;
    console.error(`[docs-sot] multiple SoT documents for title key '${titleKey}':`);
    paths.forEach((item) => console.error(`  - ${item}`));
  }
}

for (const [root, count] of sotPerRoot.entries()) {
  if (count < 1) {
    hasError = true;
    console.error(`[docs-sot] missing source_of_truth=yes document under: ${root}`);
  }
}

if (hasError) {
  process.exit(1);
}

console.log('[docs-sot] ok. source_of_truth constraints passed.');
