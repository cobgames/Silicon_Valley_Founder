/**
 * 中国区认证实现（短信 + 微信 + Apple）
 */

import type {
  AuthConfig,
  IAuth,
  OneClickChannel,
  OneClickPreauthResponse,
  OneClickVerifyRequest,
  Session,
  SmsSendResponse,
  User,
  WechatAuthChannel,
  WechatAuthUrlResponse,
} from '../types';

function resolveApiBaseUrl(): string {
  const fromEnv =
    (import.meta as any)?.env?.VITE_USER_API_BASE_URL ||
    (import.meta as any)?.env?.VITE_ADMIN_API_BASE_URL;
  if (fromEnv && typeof fromEnv === 'string') {
    return fromEnv.replace(/\/$/, '');
  }
  return '';
}

function readPersistedSession(): Session | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem('user-storage');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const session = parsed?.state?.session;
    if (!session?.access_token) return null;
    return session as Session;
  } catch {
    return null;
  }
}

function normalizeUser(input: any): User {
  const fallbackTs = new Date().toISOString();
  return {
    id: String(input?.id || ''),
    email: input?.email || undefined,
    phone: input?.phone || undefined,
    displayName: input?.displayName || input?.username || input?.phone || input?.email || 'creator',
    username: input?.username || undefined,
    avatar_url: input?.avatar_url || undefined,
    provider: input?.provider || 'sms',
    region: input?.region || 'cn',
    created_at: input?.created_at || fallbackTs,
    updated_at: input?.updated_at || fallbackTs,
  };
}

function normalizeSession(input: any): Session {
  return {
    access_token: String(input?.access_token || ''),
    refresh_token: String(input?.refresh_token || ''),
    expires_at: Number(input?.expires_at || 0),
    authProvider: input?.authProvider || input?.provider || 'sms',
    region: input?.region || 'cn',
    user: normalizeUser(input?.user || {}),
  };
}

async function requestJson(
  path: string,
  options: {
    method?: 'GET' | 'POST';
    body?: unknown;
    accessToken?: string;
  } = {},
) {
  const baseUrl = resolveApiBaseUrl();
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.accessToken) {
    headers.Authorization = `Bearer ${options.accessToken}`;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload?.ok === false) {
    throw new Error(payload?.error || `Request failed (${response.status})`);
  }
  return payload;
}

export class CnAuth implements IAuth {
  async signUp(email: string, password: string): Promise<User> {
    const payload = await requestJson('/api/mobile/auth/email/signup', {
      method: 'POST',
      body: { email, password },
    });
    return normalizeUser(payload.user);
  }

  async signIn(email: string, password: string): Promise<Session> {
    const payload = await requestJson('/api/mobile/auth/email/signin', {
      method: 'POST',
      body: { email, password },
    });
    return normalizeSession(payload.session);
  }

  async signOut(): Promise<void> {
    const session = readPersistedSession();
    if (!session?.refresh_token) return;
    await requestJson('/api/mobile/auth/logout', {
      method: 'POST',
      body: { refreshToken: session.refresh_token },
      accessToken: session.access_token,
    });
  }

  async getCurrentUser(): Promise<User | null> {
    const session = readPersistedSession();
    if (!session?.access_token) return null;
    const payload = await requestJson('/api/mobile/auth/me', {
      accessToken: session.access_token,
    });
    if (!payload?.user) return null;
    return normalizeUser(payload.user);
  }

  async refreshSession(): Promise<Session> {
    const session = readPersistedSession();
    if (!session?.refresh_token) {
      throw new Error('No refresh token available');
    }
    const payload = await requestJson('/api/mobile/auth/refresh', {
      method: 'POST',
      body: { refreshToken: session.refresh_token },
    });
    return normalizeSession(payload.session);
  }

  async verifyToken(token: string): Promise<User> {
    const payload = await requestJson('/api/mobile/auth/me', {
      accessToken: token,
    });
    if (!payload?.user) {
      throw new Error('No user found for token');
    }
    return normalizeUser(payload.user);
  }

  async resetPassword(_email: string): Promise<void> {
    throw new Error('密码重置在中国区不可用');
  }

  async updatePassword(_newPassword: string): Promise<void> {
    throw new Error('密码更新在中国区不可用');
  }

  async getAuthConfig(): Promise<AuthConfig> {
    const payload = await requestJson('/api/mobile/auth/config');
    return payload.config as AuthConfig;
  }

  async sendSmsCode(phone: string): Promise<SmsSendResponse> {
    const payload = await requestJson('/api/mobile/auth/sms/send', {
      method: 'POST',
      body: { phone },
    });
    return payload.data as SmsSendResponse;
  }

  async signInWithSms(phone: string, code: string): Promise<Session> {
    const payload = await requestJson('/api/mobile/auth/sms/verify', {
      method: 'POST',
      body: { phone, code },
    });
    return normalizeSession(payload.session);
  }

  async getWechatAuthUrl(
    redirectUri?: string,
    channel: WechatAuthChannel = 'h5',
  ): Promise<WechatAuthUrlResponse> {
    const params = new URLSearchParams();
    if (redirectUri) params.set('redirectUri', redirectUri);
    params.set('channel', channel);
    const path = `/api/mobile/auth/wechat/url${params.toString() ? `?${params.toString()}` : ''}`;
    const payload = await requestJson(path);
    return payload.data as WechatAuthUrlResponse;
  }

  async signInWithWechat(
    code: string,
    state?: string,
    options?: { channel?: WechatAuthChannel; traceId?: string },
  ): Promise<Session> {
    const payload = await requestJson('/api/mobile/auth/wechat/callback', {
      method: 'POST',
      body: {
        code,
        state,
        channel: options?.channel || 'h5',
        traceId: options?.traceId,
      },
    });
    return normalizeSession(payload.session);
  }

  async signInWithApple(identityToken: string, authorizationCode?: string): Promise<Session> {
    const payload = await requestJson('/api/mobile/auth/apple/verify', {
      method: 'POST',
      body: { identityToken, authorizationCode },
    });
    return normalizeSession(payload.session);
  }

  async getOneClickPreauth(channel: OneClickChannel): Promise<OneClickPreauthResponse> {
    const payload = await requestJson('/api/mobile/auth/oneclick/preauth', {
      method: 'POST',
      body: { channel },
    });
    return payload.data as OneClickPreauthResponse;
  }

  async signInWithOneClick(input: OneClickVerifyRequest): Promise<Session> {
    const payload = await requestJson('/api/mobile/auth/oneclick/verify', {
      method: 'POST',
      body: input,
    });
    return normalizeSession(payload.session);
  }

  async exchangeSupabaseSession(_accessToken: string, _refreshToken?: string): Promise<Session> {
    throw new Error('Supabase exchange is not available in CN auth strategy');
  }
}
