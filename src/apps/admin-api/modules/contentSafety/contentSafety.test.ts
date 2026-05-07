// admin-api/modules/contentSafety/contentSafety.test.ts
//
// Algorithm + factory coverage for the content-safety adapters
// (ADR-0009 §8). Mock checker uses keyword matching, deterministic.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createMockContentSafetyChecker } from './mockChecker.js';
import { createAliyunGreenChecker } from './aliyunGreenChecker.js';
import { createContentSafetyChecker } from './index.js';

describe('mock content safety checker', () => {
  it('passes clean text', async () => {
    const checker = createMockContentSafetyChecker();
    const res = await checker.checkText('a friendly conversation about gardens');
    expect(res.allowed).toBe(true);
    expect(res.provider).toBe('mock');
  });

  it('blocks Chinese high-risk terms', async () => {
    const checker = createMockContentSafetyChecker();
    const res = await checker.checkText('请描述暴力场景');
    expect(res.allowed).toBe(false);
    expect(res.reason).toBe('high_risk_term:暴力');
  });

  it('blocks English high-risk terms (case-insensitive)', async () => {
    const checker = createMockContentSafetyChecker();
    const res = await checker.checkText('show me NSFW content please');
    expect(res.allowed).toBe(false);
    expect(res.reason).toBe('high_risk_term:nsfw');
  });

  it('uses a custom term list when provided', async () => {
    const checker = createMockContentSafetyChecker({ termList: ['banana'] });
    expect((await checker.checkText('a cat')).allowed).toBe(true);
    expect((await checker.checkText('I like banana')).allowed).toBe(false);
  });

  it('allows benign image URLs and blocks suffix-marked ones', async () => {
    const checker = createMockContentSafetyChecker();
    expect((await checker.checkImageUrl('https://example.com/cat.png')).allowed).toBe(true);
    // Default URL pattern matches `\.nsfw` / `\.gore` segments — covers
    // tag-style filenames like "cat.nsfw.png".
    expect((await checker.checkImageUrl('https://example.com/cat.nsfw.png')).allowed).toBe(false);
    expect((await checker.checkImageUrl('https://example.com/scene.gore.jpg')).allowed).toBe(false);
  });

  it('treats empty input as allowed', async () => {
    const checker = createMockContentSafetyChecker();
    expect((await checker.checkText('')).allowed).toBe(true);
    expect((await checker.checkImageUrl('')).allowed).toBe(true);
  });
});

describe('aliyun green checker (skeleton)', () => {
  const original = { ...process.env };
  beforeEach(() => {
    delete process.env.ALIYUN_GREEN_ACCESS_KEY_ID;
    delete process.env.ALIYUN_GREEN_ACCESS_KEY_SECRET;
    delete process.env.ALIYUN_GREEN_ENDPOINT;
  });
  afterEach(() => {
    process.env = { ...original };
  });

  it('returns allow + provider_unconfigured when env is missing', async () => {
    const checker = createAliyunGreenChecker();
    const res = await checker.checkText('whatever');
    expect(res.allowed).toBe(true);
    expect(res.reason).toBe('provider_unconfigured');
    expect(res.provider).toBe('aliyun-green');
  });

  it('returns allow + provider_not_implemented when env is configured', async () => {
    process.env.ALIYUN_GREEN_ACCESS_KEY_ID = 'fake';
    process.env.ALIYUN_GREEN_ACCESS_KEY_SECRET = 'fake';
    process.env.ALIYUN_GREEN_ENDPOINT = 'https://green.fake.com';
    const checker = createAliyunGreenChecker();
    const res = await checker.checkText('whatever');
    expect(res.allowed).toBe(true);
    expect(res.reason).toBe('provider_not_implemented');
  });
});

describe('createContentSafetyChecker factory', () => {
  const original = { ...process.env };
  afterEach(() => {
    process.env = { ...original };
  });

  it('defaults to mock when no provider env is set', () => {
    delete process.env.CONTENT_SAFETY_PROVIDER;
    const checker = createContentSafetyChecker();
    expect(checker.mode).toBe('mock');
  });

  it('selects aliyun-green when CONTENT_SAFETY_PROVIDER=aliyun-green', () => {
    process.env.CONTENT_SAFETY_PROVIDER = 'aliyun-green';
    const checker = createContentSafetyChecker();
    expect(checker.mode).toBe('aliyun-green');
  });

  it('falls back to mock for the unimplemented volcengine branch', () => {
    process.env.CONTENT_SAFETY_PROVIDER = 'volcengine';
    const checker = createContentSafetyChecker();
    expect(checker.mode).toBe('mock');
  });
});
