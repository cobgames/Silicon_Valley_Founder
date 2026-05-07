export const SUPPORTED_LOCALES = ['zh-CN', 'en-US'] as const;

export type LocaleCode = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: LocaleCode = 'zh-CN';
export const LOCALE_STORAGE_KEY = 'sanctuary_locale';
export const LOCALE_QUERY_KEY = 'lang';

const ZH_PREFIX = ['zh', 'zh-cn', 'zh-hans', 'zh-sg', 'zh-hk', 'zh-tw'];
const EN_PREFIX = ['en', 'en-us', 'en-gb', 'en-au', 'en-ca'];

export function normalizeLocale(input: unknown): LocaleCode | null {
  if (typeof input !== 'string') return null;
  const normalized = input.trim();
  if (!normalized) return null;
  if (SUPPORTED_LOCALES.includes(normalized as LocaleCode)) {
    return normalized as LocaleCode;
  }

  const lower = normalized.toLowerCase();
  if (ZH_PREFIX.some((prefix) => lower === prefix || lower.startsWith(`${prefix}-`))) {
    return 'zh-CN';
  }
  if (EN_PREFIX.some((prefix) => lower === prefix || lower.startsWith(`${prefix}-`))) {
    return 'en-US';
  }
  return null;
}
