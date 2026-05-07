// admin-api/modules/repository/index.ts — depth: src/apps/admin-api/modules/repository

import { createPostgresRepo } from './postgresRepo.js';
import { createSupabaseRepo } from './supabaseRepo.js';
import type { Repository } from './types.js';

export type {
  Repository,
  RepositoryBackend,
  RepositoryHealth,
  RepositoryMutator,
} from './types.js';

export type Region = 'cn' | 'global';

function normalizeRegion(input: unknown): Region {
  const value = String(input || '')
    .trim()
    .toLowerCase();
  if (value === 'cn' || value === 'china') return 'cn';
  return 'global';
}

export interface CreateRepositoryArgs {
  region?: Region | string | null;
}

export function createRepository({ region }: CreateRepositoryArgs = {}): Repository {
  const normalizedRegion = normalizeRegion(region || process.env.RELEASE_REGION || 'global');
  if (normalizedRegion === 'cn') {
    return createPostgresRepo();
  }
  return createSupabaseRepo();
}
