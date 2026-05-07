// admin-api/modules/contentSafety/types.ts — depth: src/apps/admin-api/modules/contentSafety
//
// ADR-0009 §8: server-side content moderation. The AI proxy runs every
// user-supplied prompt through a `ContentSafetyChecker` before forwarding
// it to a provider; lounge / publish flows can hook in similarly.

export type ContentSafetyMode = 'mock' | 'aliyun-green' | 'volcengine';

export interface ContentSafetyResult {
  /** Whether the content is allowed through. */
  allowed: boolean;
  /** Human-readable reason when blocked, e.g. `high_risk_term:violence`. */
  reason?: string;
  /** Optional 0..1 confidence the provider returned. */
  score?: number;
  /** Identifier of the backend that produced the verdict. */
  provider: ContentSafetyMode;
}

export interface ContentSafetyChecker {
  readonly mode: ContentSafetyMode;
  checkText(content: string, opts?: { scene?: string }): Promise<ContentSafetyResult>;
  checkImageUrl(url: string): Promise<ContentSafetyResult>;
  close(): Promise<void>;
}
