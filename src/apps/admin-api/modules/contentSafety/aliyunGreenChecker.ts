// admin-api/modules/contentSafety/aliyunGreenChecker.ts — depth: src/apps/admin-api/modules/contentSafety
//
// CN-region adapter for Aliyun Content Security (绿网/Green) API. Only the
// envelope / wiring is implemented here — the actual signed POST is left as
// a TODO until the team's Aliyun SDK choice is finalized. When unconfigured
// or unimplemented, every call resolves with a non-blocking allow + a
// `provider_unconfigured` reason so dev/tests don't hang. Production
// integrations should replace the `// TODO` block with real SDK code.

import type { ContentSafetyChecker, ContentSafetyResult } from './types.js';

const REQUIRED_ENV = [
  'ALIYUN_GREEN_ACCESS_KEY_ID',
  'ALIYUN_GREEN_ACCESS_KEY_SECRET',
  'ALIYUN_GREEN_ENDPOINT',
];

function isReady(): boolean {
  return REQUIRED_ENV.every((name) => String(process.env[name] || '').trim().length > 0);
}

export function createAliyunGreenChecker(): ContentSafetyChecker {
  return {
    mode: 'aliyun-green',
    async checkText(_content: string): Promise<ContentSafetyResult> {
      if (!isReady()) {
        return {
          allowed: true,
          reason: 'provider_unconfigured',
          provider: 'aliyun-green',
        };
      }
      // TODO(adr-0009-§8): wire to the Aliyun Green SDK (`@alicloud/green20220302`)
      // and translate the response. Until then, fail-open with a noisy
      // reason so the AI proxy still works during the migration window.
      return {
        allowed: true,
        reason: 'provider_not_implemented',
        provider: 'aliyun-green',
      };
    },
    async checkImageUrl(_url: string): Promise<ContentSafetyResult> {
      if (!isReady()) {
        return {
          allowed: true,
          reason: 'provider_unconfigured',
          provider: 'aliyun-green',
        };
      }
      return {
        allowed: true,
        reason: 'provider_not_implemented',
        provider: 'aliyun-green',
      };
    },
    async close() {
      // nothing to release
    },
  };
}
