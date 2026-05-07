// admin-api/modules/contentSafety/mockChecker.ts — depth: src/apps/admin-api/modules/contentSafety
//
// In-process keyword matcher. Sufficient for local dev / unit tests, and as
// a fallback when no real provider is configured. Production should set
// CONTENT_SAFETY_PROVIDER=aliyun-green (CN) or volcengine and rely on the
// real adapter; the mock checker only catches the obvious cases.

import type { ContentSafetyChecker, ContentSafetyResult } from './types.js';

/** Keep in sync with social.ts `HIGH_RISK_TERMS` until that constant is
 * extracted into a shared module. */
const DEFAULT_HIGH_RISK_TERMS = [
  'violence',
  'terror',
  'extremism',
  'porn',
  'nsfw',
  '暴力',
  '恐怖',
  '涉黄',
  '极端',
  '反动',
  '色情',
];

const DEFAULT_RISKY_URL_PATTERNS = [/(\.|^)gore\b/i, /(\.|^)nsfw\b/i];

export interface MockCheckerOptions {
  termList?: string[];
  urlPatterns?: RegExp[];
}

export function createMockContentSafetyChecker(
  opts: MockCheckerOptions = {},
): ContentSafetyChecker {
  const terms = (opts.termList ?? DEFAULT_HIGH_RISK_TERMS).map((t) => t.toLowerCase());
  const urlPatterns = opts.urlPatterns ?? DEFAULT_RISKY_URL_PATTERNS;

  return {
    mode: 'mock',
    async checkText(content: string): Promise<ContentSafetyResult> {
      const haystack = String(content || '').toLowerCase();
      for (const term of terms) {
        if (term && haystack.includes(term)) {
          return {
            allowed: false,
            reason: `high_risk_term:${term}`,
            provider: 'mock',
          };
        }
      }
      return { allowed: true, provider: 'mock' };
    },
    async checkImageUrl(url: string): Promise<ContentSafetyResult> {
      const value = String(url || '').trim();
      if (!value) return { allowed: true, provider: 'mock' };
      for (const pattern of urlPatterns) {
        if (pattern.test(value)) {
          return {
            allowed: false,
            reason: `risky_url_pattern:${pattern.source}`,
            provider: 'mock',
          };
        }
      }
      return { allowed: true, provider: 'mock' };
    },
    async close() {
      // nothing to release
    },
  };
}
