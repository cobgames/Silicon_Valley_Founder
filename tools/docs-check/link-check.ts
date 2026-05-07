import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, docValidationScopeForLinks, toRepoPath } from './utils';

const LINK_REGEX = /\[[^\]]+\]\(([^)]+)\)/g;

function normalizeTarget(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('<') && trimmed.endsWith('>')) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function isExternal(target: string): boolean {
  return (
    target.startsWith('http://') ||
    target.startsWith('https://') ||
    target.startsWith('mailto:') ||
    target.startsWith('tel:') ||
    target.startsWith('javascript:')
  );
}

function resolveTarget(filePath: string, target: string): string | null {
  if (!target || target.startsWith('#') || isExternal(target)) {
    return null;
  }

  const [pathWithoutQuery] = target.split('?');
  const [pathWithoutHash] = pathWithoutQuery.split('#');
  if (!pathWithoutHash) {
    return null;
  }

  if (pathWithoutHash.startsWith('/')) {
    return path.resolve(REPO_ROOT, pathWithoutHash.slice(1));
  }
  return path.resolve(path.dirname(filePath), pathWithoutHash);
}

function existsAsFileOrDir(candidate: string): boolean {
  if (fs.existsSync(candidate)) {
    return true;
  }
  if (!path.extname(candidate) && fs.existsSync(`${candidate}.md`)) {
    return true;
  }
  return false;
}

const files = docValidationScopeForLinks();
let hasError = false;

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  const matches = content.matchAll(LINK_REGEX);
  for (const match of matches) {
    const rawTarget = match[1];
    const target = normalizeTarget(rawTarget);
    const resolved = resolveTarget(file, target);
    if (!resolved) {
      continue;
    }

    if (!existsAsFileOrDir(resolved)) {
      hasError = true;
      console.error(`[docs-links] broken link in ${toRepoPath(file)} -> ${target}`);
    }
  }
}

if (hasError) {
  process.exit(1);
}

console.log(`[docs-links] ok. checked ${files.length} markdown files.`);
