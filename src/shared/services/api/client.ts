import { getRuntimeLocale } from '@shared/i18n/runtime';

interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  idempotencyKey?: string;
  signal?: AbortSignal;
}

const API_OFFLINE_COOLDOWN_MS = 15_000;
let apiOfflineUntil = 0;

function resolveApiBaseUrl(): string {
  const fromEnv =
    (import.meta as any)?.env?.VITE_USER_API_BASE_URL ||
    (import.meta as any)?.env?.VITE_ADMIN_API_BASE_URL;
  if (fromEnv && typeof fromEnv === 'string') {
    return fromEnv.replace(/\/$/, '');
  }
  // Default to same-origin requests. In dev, Vite proxy forwards /api to admin-api.
  return '';
}

function resolvePersistedUserId(): string {
  if (typeof window === 'undefined' || !window.localStorage) return 'guest_user';
  try {
    const raw = window.localStorage.getItem('user-storage');
    if (!raw) return 'guest_user';
    const parsed = JSON.parse(raw);
    const user = parsed?.state?.user;
    const id = typeof user?.id === 'string' ? user.id : '';
    return id || 'guest_user';
  } catch {
    return 'guest_user';
  }
}

function resolvePersistedAccessToken(): string {
  if (typeof window === 'undefined' || !window.localStorage) return '';
  try {
    const raw = window.localStorage.getItem('user-storage');
    if (!raw) return '';
    const parsed = JSON.parse(raw);
    const token = parsed?.state?.session?.access_token;
    return typeof token === 'string' ? token : '';
  } catch {
    return '';
  }
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  if (Date.now() < apiOfflineUntil) {
    throw new Error('API service unavailable');
  }

  const method = options.method || 'GET';
  const baseUrl = resolveApiBaseUrl();
  const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;

  const accessToken = resolvePersistedAccessToken();
  const allowLegacyUserHeader =
    String((import.meta as any)?.env?.VITE_AUTH_USE_X_USER_ID_FALLBACK || '').trim() === 'true';
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'x-lang': getRuntimeLocale(),
    ...options.headers,
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  } else if (allowLegacyUserHeader) {
    headers['x-user-id'] = resolvePersistedUserId();
  }

  if (options.idempotencyKey) {
    headers['idempotency-key'] = options.idempotencyKey;
  }

  let body: string | undefined;
  if (options.body !== undefined) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body,
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    apiOfflineUntil = Date.now() + API_OFFLINE_COOLDOWN_MS;
    throw new Error('API service unavailable');
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload?.ok === false) {
    const message = payload?.error || payload?.msg || `Request failed (${response.status})`;
    throw new Error(String(message));
  }
  return payload as T;
}

export function makeIdempotencyKey(prefix: string): string {
  const safePrefix = String(prefix || 'req').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${safePrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
