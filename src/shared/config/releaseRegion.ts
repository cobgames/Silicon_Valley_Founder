export type ReleaseRegion = 'cn' | 'global';

export interface ReleaseRegionResolution {
  region: ReleaseRegion;
  source: 'env' | 'hostname' | 'default';
}

const DEFAULT_REGION: ReleaseRegion = 'global';
const CN_SUFFIX_FALLBACK = ['.cn', '.com.cn', '.cn.local'];

function normalizeRegion(input: unknown): ReleaseRegion | null {
  const value = String(input || '')
    .trim()
    .toLowerCase();
  if (!value) return null;
  if (value === 'cn' || value === 'china') return 'cn';
  if (value === 'global' || value === 'overseas' || value === 'intl') return 'global';
  return null;
}

function resolveCnHostSuffixes(): string[] {
  const raw = String((import.meta as any)?.env?.VITE_CN_HOST_SUFFIXES || '').trim();
  if (!raw) return CN_SUFFIX_FALLBACK;
  const parsed = raw
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .map((entry) => (entry.startsWith('.') ? entry : `.${entry}`));
  return parsed.length > 0 ? parsed : CN_SUFFIX_FALLBACK;
}

function isCnHostname(hostname: string): boolean {
  const value = String(hostname || '')
    .trim()
    .toLowerCase();
  if (!value) return false;
  const suffixes = resolveCnHostSuffixes();
  return suffixes.some((suffix) => value.endsWith(suffix));
}

export function resolveReleaseRegion(hostname?: string): ReleaseRegionResolution {
  const envRegion = normalizeRegion((import.meta as any)?.env?.VITE_RELEASE_REGION);
  if (envRegion) {
    return { region: envRegion, source: 'env' };
  }

  const host = hostname || (typeof window !== 'undefined' ? window.location.hostname : '');
  if (host && isCnHostname(host)) {
    return { region: 'cn', source: 'hostname' };
  }

  return { region: DEFAULT_REGION, source: 'default' };
}

export function getReleaseRegion(hostname?: string): ReleaseRegion {
  return resolveReleaseRegion(hostname).region;
}

export function isCnRegion(hostname?: string): boolean {
  return getReleaseRegion(hostname) === 'cn';
}

export function isGlobalRegion(hostname?: string): boolean {
  return getReleaseRegion(hostname) === 'global';
}
