import { describe, expect, it } from 'vitest';
import {
  AIImageGenerateRequestSchema,
  AIImageGenerateResponseSchema,
  AITextGenerateRequestSchema,
  AITextGenerateResponseSchema,
} from '../ai';
import { ApiErrorSchema } from '../common';

describe('AITextGenerateRequestSchema', () => {
  it('accepts a minimal request', () => {
    const r = AITextGenerateRequestSchema.safeParse({ prompt: 'hi' });
    expect(r.success).toBe(true);
  });

  it('rejects empty prompts', () => {
    expect(AITextGenerateRequestSchema.safeParse({ prompt: '' }).success).toBe(false);
  });

  it('rejects unknown providers', () => {
    expect(AITextGenerateRequestSchema.safeParse({ prompt: 'hi', provider: 'palm' }).success).toBe(
      false,
    );
  });

  it('caps maxTokens at 8192', () => {
    expect(AITextGenerateRequestSchema.safeParse({ prompt: 'hi', maxTokens: 16_000 }).success).toBe(
      false,
    );
  });

  it('accepts temperature in [0, 2]', () => {
    expect(AITextGenerateRequestSchema.safeParse({ prompt: 'hi', temperature: 1.5 }).success).toBe(
      true,
    );
    expect(AITextGenerateRequestSchema.safeParse({ prompt: 'hi', temperature: 3 }).success).toBe(
      false,
    );
  });
});

describe('AITextGenerateResponseSchema', () => {
  it('accepts a basic response', () => {
    const r = AITextGenerateResponseSchema.safeParse({
      text: 'hello',
      model: 'gemini-1.5-flash',
      provider: 'gemini',
    });
    expect(r.success).toBe(true);
  });

  it('rejects missing required fields', () => {
    expect(AITextGenerateResponseSchema.safeParse({ text: 'hi', model: 'm' }).success).toBe(false);
  });
});

describe('AIImageGenerateRequestSchema', () => {
  it('accepts minimal request and defaults count to 1', () => {
    const r = AIImageGenerateRequestSchema.safeParse({ prompt: 'a cat' });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.count).toBe(1);
  });

  it('accepts numeric and string seeds', () => {
    expect(AIImageGenerateRequestSchema.safeParse({ prompt: 'a', seed: 12345 }).success).toBe(true);
    expect(AIImageGenerateRequestSchema.safeParse({ prompt: 'a', seed: 'avatar-3' }).success).toBe(
      true,
    );
  });

  it('rejects count > 8', () => {
    expect(AIImageGenerateRequestSchema.safeParse({ prompt: 'a', count: 9 }).success).toBe(false);
  });
});

describe('AIImageGenerateResponseSchema', () => {
  it('rejects empty image arrays', () => {
    expect(
      AIImageGenerateResponseSchema.safeParse({
        images: [],
        model: 'm',
        provider: 'gemini',
      }).success,
    ).toBe(false);
  });

  it('accepts a response with an inline base64 image', () => {
    expect(
      AIImageGenerateResponseSchema.safeParse({
        images: [{ base64: 'AAAA', width: 64, height: 64 }],
        model: 'm',
        provider: 'gemini',
      }).success,
    ).toBe(true);
  });
});

describe('ApiErrorSchema', () => {
  it('requires a code, message and timestamp', () => {
    expect(
      ApiErrorSchema.safeParse({
        error: { code: 'ai/quota_exhausted', message: 'over budget' },
        timestamp: Date.now(),
      }).success,
    ).toBe(true);
    expect(ApiErrorSchema.safeParse({ error: { code: 'x', message: 'y' } }).success).toBe(false);
  });
});
