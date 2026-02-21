import fs from 'node:fs';
import {
  ensureDate,
  governedDocFiles,
  parseFrontmatter,
  toRepoPath,
} from './utils';

const REQUIRED_FIELDS = ['title', 'status', 'owner', 'last_updated', 'source_of_truth'] as const;
const STATUS_SET = new Set(['active', 'deprecated', 'archived', 'draft']);
const SOURCE_OF_TRUTH_SET = new Set(['yes', 'no']);

const files = governedDocFiles();
let hasError = false;

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  const frontmatter = parseFrontmatter(content);
  const repoPath = toRepoPath(file);

  if (!frontmatter.hasFrontmatter) {
    hasError = true;
    console.error(`[docs-meta] missing frontmatter: ${repoPath}`);
    continue;
  }

  for (const field of REQUIRED_FIELDS) {
    if (!frontmatter.data[field]) {
      hasError = true;
      console.error(`[docs-meta] missing field '${field}': ${repoPath}`);
    }
  }

  const status = frontmatter.data.status;
  if (status && !STATUS_SET.has(status)) {
    hasError = true;
    console.error(`[docs-meta] invalid status '${status}': ${repoPath}`);
  }

  const sourceOfTruth = frontmatter.data.source_of_truth;
  if (sourceOfTruth && !SOURCE_OF_TRUTH_SET.has(sourceOfTruth)) {
    hasError = true;
    console.error(`[docs-meta] invalid source_of_truth '${sourceOfTruth}': ${repoPath}`);
  }

  const lastUpdated = frontmatter.data.last_updated;
  if (lastUpdated && !ensureDate(lastUpdated)) {
    hasError = true;
    console.error(`[docs-meta] invalid last_updated '${lastUpdated}': ${repoPath}`);
  }

  if (status === 'deprecated' && !frontmatter.data.supersedes) {
    hasError = true;
    console.error(`[docs-meta] deprecated doc must define supersedes: ${repoPath}`);
  }
}

if (hasError) {
  process.exit(1);
}

console.log(`[docs-meta] ok. validated ${files.length} markdown files.`);
