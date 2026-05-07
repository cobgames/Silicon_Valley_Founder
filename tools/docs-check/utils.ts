import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface FrontmatterResult {
  data: Record<string, string>;
  hasFrontmatter: boolean;
}

const currentDir = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(currentDir, '..', '..');

export function toRepoPath(absolutePath: string): string {
  return path.relative(REPO_ROOT, absolutePath).replace(/\\/g, '/');
}

export function walkMarkdownFiles(
  startPath: string,
  options?: { exclude?: (absolutePath: string) => boolean },
): string[] {
  const absoluteStart = path.resolve(REPO_ROOT, startPath);
  if (!fs.existsSync(absoluteStart)) {
    return [];
  }

  const results: string[] = [];
  const stack = [absoluteStart];

  while (stack.length > 0) {
    const current = stack.pop() as string;
    const stat = fs.statSync(current);

    if (options?.exclude?.(current)) {
      continue;
    }

    if (stat.isDirectory()) {
      const children = fs.readdirSync(current).map((child) => path.join(current, child));
      stack.push(...children);
      continue;
    }

    if (current.endsWith('.md')) {
      results.push(current);
    }
  }

  return results.sort();
}

export function parseFrontmatter(markdown: string): FrontmatterResult {
  const lines = markdown.split(/\r?\n/);
  if (lines[0] !== '---') {
    return { hasFrontmatter: false, data: {} };
  }

  const endIndex = lines.findIndex((line, index) => index > 0 && line === '---');
  if (endIndex === -1) {
    return { hasFrontmatter: false, data: {} };
  }

  const data: Record<string, string> = {};
  for (let i = 1; i < endIndex; i += 1) {
    const line = lines[i].trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const separatorIndex = line.indexOf(':');
    if (separatorIndex === -1) {
      continue;
    }
    const key = line.slice(0, separatorIndex).trim();
    let value = line.slice(separatorIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    data[key] = value;
  }

  return { hasFrontmatter: true, data };
}

export function extractFirstHeading(markdown: string): string | null {
  const lines = markdown.split(/\r?\n/);
  for (const line of lines) {
    if (line.startsWith('# ')) {
      return line.slice(2).trim();
    }
  }
  return null;
}

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\s_-]+/g, '')
    .replace(/[.,!?()[\]{}:;"'`~@#$%^&*+=\\/|<>]+/g, '');
}

export function governedDocFiles(): string[] {
  const docsFiles = walkMarkdownFiles('docs', {
    exclude: (absolutePath) => {
      const repoPath = toRepoPath(absolutePath);
      if (repoPath.startsWith('docs/archive/')) {
        return true;
      }
      if (
        repoPath.startsWith('docs/reference/wiki/') &&
        repoPath !== 'docs/reference/wiki/README.md'
      ) {
        return true;
      }
      return false;
    },
  });

  const aiDocs = walkMarkdownFiles('src/shared/services/ai/docs');

  return [...new Set([...docsFiles, ...aiDocs])].sort();
}

export function docValidationScopeForLinks(): string[] {
  const fromDocs = governedDocFiles();
  const explicit = [
    'README.md',
    'src/apps/admin-api/README.md',
    'src/apps/admin-web/README.md',
    'src/apps/life-theater-web/README.md',
    'src/apps/platform-web/README.md',
    'src/apps/mobile-shell/README.md',
    'src/shared/services/ai/README.md',
    'src/shared/services/platform/README.md',
    'src/content/pgc/README.md',
  ]
    .map((file) => path.resolve(REPO_ROOT, file))
    .filter((file) => fs.existsSync(file));

  return [...new Set([...fromDocs, ...explicit])].sort();
}

export function ensureDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime());
}
