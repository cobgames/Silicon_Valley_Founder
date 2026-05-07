import { createPostgresRepo } from './postgresRepo.js';
import { createSupabaseRepo } from './supabaseRepo.js';

function normalizeRegion(input) {
  const value = String(input || '')
    .trim()
    .toLowerCase();
  if (value === 'cn' || value === 'china') return 'cn';
  return 'global';
}

export function createRepository({ region }) {
  const normalizedRegion = normalizeRegion(region || process.env.RELEASE_REGION || 'global');
  if (normalizedRegion === 'cn') {
    return createPostgresRepo();
  }
  return createSupabaseRepo();
}
