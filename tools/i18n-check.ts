import { MESSAGE_KEYS } from '../src/i18n/schema';
import { zhCNMessages } from '../src/i18n/messages/zh-CN';
import { enUSMessages } from '../src/i18n/messages/en-US';

function diffKeys(expected: string[], actual: Record<string, string>) {
  const expectedSet = new Set(expected);
  const actualKeys = Object.keys(actual);
  const missing = expected.filter((key) => !(key in actual));
  const extra = actualKeys.filter((key) => !expectedSet.has(key));
  return { missing, extra };
}

function checkLocale(name: string, messages: Record<string, string>) {
  const { missing, extra } = diffKeys([...MESSAGE_KEYS], messages);
  return { name, missing, extra };
}

const checks = [
  checkLocale('zh-CN', zhCNMessages),
  checkLocale('en-US', enUSMessages),
];

let hasError = false;
for (const result of checks) {
  if (result.missing.length > 0) {
    hasError = true;
    console.error(`[i18n-check] ${result.name} missing keys (${result.missing.length}):`);
    result.missing.forEach((key) => console.error(`  - ${key}`));
  }
  if (result.extra.length > 0) {
    hasError = true;
    console.error(`[i18n-check] ${result.name} has extra keys (${result.extra.length}):`);
    result.extra.forEach((key) => console.error(`  - ${key}`));
  }
}

if (hasError) {
  process.exit(1);
}

console.log(`[i18n-check] ok. validated ${MESSAGE_KEYS.length} keys for zh-CN/en-US.`);
