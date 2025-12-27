import fs from 'node:fs';
import path from 'node:path';
import { validateRulesetBundle } from '../domain/creator/validator';

type Args = Record<string, string | boolean>;

const parseArgs = (argv: string[]): Args => {
  const args: Args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith('--')) {
      args[key] = true;
    } else {
      args[key] = next;
      i++;
    }
  }
  return args;
};

const readJson = (filePath: string) => {
  const content = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(content);
};

const args = parseArgs(process.argv.slice(2));

const input = args.input;
if (!input || typeof input !== 'string') {
  console.error('Usage: npm run validate:pack -- --input <ruleset_bundle.json>');
  process.exit(2);
}

const abs = path.isAbsolute(input) ? input : path.join(process.cwd(), input);
const data = readJson(abs);

const result = validateRulesetBundle(data);

const errors = result.issues.filter((i) => i.severity === 'error');
const warnings = result.issues.filter((i) => i.severity === 'warning');

for (const issue of result.issues) {
  const where = issue.path ? ` (${issue.path})` : '';
  console.log(`[${issue.severity.toUpperCase()}] ${issue.code}${where}: ${issue.message}`);
}

console.log(`\nSummary: ${errors.length} error(s), ${warnings.length} warning(s).`);

if (errors.length > 0) process.exit(1);

