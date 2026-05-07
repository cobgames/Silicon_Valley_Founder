import { describe, expect, it } from 'vitest';
import {
  ProjectConfigSchema,
  parseProjectConfig,
  safeParseProjectConfig,
} from './projectConfigSchema';

const valid = {
  id: 'sv-founder',
  name: 'Silicon Valley Founder',
  version: '1.0.0',
  description: 'Hello',
  tags: ['simulation'],
  status: 'released' as const,
};

describe('ProjectConfigSchema', () => {
  it('accepts a minimal valid config', () => {
    const r = ProjectConfigSchema.safeParse({ id: 'a', name: 'A', version: '0.1.0' });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.tags).toEqual([]);
      expect(r.data.status).toBe('beta');
    }
  });

  it('accepts the full sv-founder config', () => {
    expect(parseProjectConfig(valid).id).toBe('sv-founder');
  });

  it('rejects ids that contain underscore', () => {
    const r = safeParseProjectConfig({ ...valid, id: 'sv_founder' });
    expect(r.success).toBe(false);
  });

  it('rejects ids that start with hyphen', () => {
    const r = safeParseProjectConfig({ ...valid, id: '-bad' });
    expect(r.success).toBe(false);
  });

  it('rejects non-semver version strings', () => {
    const r = safeParseProjectConfig({ ...valid, version: 'v1' });
    expect(r.success).toBe(false);
  });

  it('accepts pre-release/build metadata in version', () => {
    expect(safeParseProjectConfig({ ...valid, version: '1.0.0-alpha.1' }).success).toBe(true);
    expect(safeParseProjectConfig({ ...valid, version: '1.0.0+ci.5' }).success).toBe(true);
  });

  it('rejects unknown status values', () => {
    expect(safeParseProjectConfig({ ...valid, status: 'gold' }).success).toBe(false);
  });

  it('rejects missing required fields', () => {
    expect(safeParseProjectConfig({ id: 'a', name: 'A' }).success).toBe(false);
    expect(safeParseProjectConfig({ id: 'a', version: '0.1.0' }).success).toBe(false);
  });
});
