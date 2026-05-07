// admin-api/modules/contentSafety/index.ts — depth: src/apps/admin-api/modules/contentSafety

export type { ContentSafetyChecker, ContentSafetyMode, ContentSafetyResult } from './types.js';
export { createMockContentSafetyChecker } from './mockChecker.js';
export { createAliyunGreenChecker } from './aliyunGreenChecker.js';

import type { ContentSafetyChecker, ContentSafetyMode } from './types.js';
import { createMockContentSafetyChecker } from './mockChecker.js';
import { createAliyunGreenChecker } from './aliyunGreenChecker.js';

function resolveMode(): ContentSafetyMode {
  const raw = String(process.env.CONTENT_SAFETY_PROVIDER || '')
    .trim()
    .toLowerCase();
  if (raw === 'aliyun-green' || raw === 'aliyun_green' || raw === 'aliyun') return 'aliyun-green';
  if (raw === 'volcengine') return 'volcengine';
  return 'mock';
}

/**
 * Build the right checker for the current environment. CN-region
 * deployments should set `CONTENT_SAFETY_PROVIDER=aliyun-green`. Any
 * unconfigured / unimplemented path falls back to the mock keyword
 * matcher so the AI proxy still has a meaningful first-line filter.
 */
export function createContentSafetyChecker(): ContentSafetyChecker {
  const mode = resolveMode();
  if (mode === 'aliyun-green') return createAliyunGreenChecker();
  // 'volcengine' branch is a TODO; mock fallback keeps the route usable.
  return createMockContentSafetyChecker();
}
