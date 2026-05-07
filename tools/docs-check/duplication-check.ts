import fs from 'node:fs';
import {
  extractFirstHeading,
  governedDocFiles,
  normalizeText,
  parseFrontmatter,
  toRepoPath,
} from './utils';

const files = governedDocFiles();
const titleGroups = new Map<string, string[]>();

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  const frontmatter = parseFrontmatter(content);
  if (!frontmatter.hasFrontmatter) {
    continue;
  }
  const status = frontmatter.data.status;
  if (status !== 'active' && status !== 'deprecated') {
    continue;
  }

  const title = frontmatter.data.title || extractFirstHeading(content) || toRepoPath(file);
  const normalizedTitle = normalizeText(title);
  if (!normalizedTitle) {
    continue;
  }

  if (!titleGroups.has(normalizedTitle)) {
    titleGroups.set(normalizedTitle, []);
  }
  titleGroups.get(normalizedTitle)?.push(toRepoPath(file));
}

let hasError = false;
for (const [normalizedTitle, paths] of titleGroups.entries()) {
  if (paths.length > 1) {
    hasError = true;
    console.error(`[docs-dup] duplicate topic title key '${normalizedTitle}':`);
    paths.forEach((item) => console.error(`  - ${item}`));
  }
}

if (hasError) {
  process.exit(1);
}

console.log(
  `[docs-dup] ok. no duplicate active/deprecated topic titles across ${files.length} files.`,
);
