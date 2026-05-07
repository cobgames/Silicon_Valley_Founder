/**
 * Supabase 认证实现
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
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

function mapSupabaseUser(data: any): User {
  return {
    id: data.id,
    email: data.email || undefined,
    displayName:
      data.user_metadata?.displayName || data.user_metadata?.username || data.email || undefined,
    username: data.user_metadata?.username,
    avatar_url: data.user_metadata?.avatar_url,
    provider: 'supabase',
    region: 'global',
    created_at: data.created_at,
    updated_at: data.updated_at || data.created_at,
  };
}

export class SupabaseAuth implements IAuth {
  private client: SupabaseClient;

  constructor(url: string, anonKey: string) {
    this.client = createClient(url, anonKey);
  }

  async signUp(email: string, password: string): Promise<User> {
    const { data, error } = await this.client.auth.signUp({
      email,
      password,
    });

    if (error) throw new Error(`Failed to sign up: ${error.message}`);
    if (!data.user) throw new Error('No user returned from sign up');

    return mapSupabaseUser(data.user);
  }

  async signIn(email: string, password: string): Promise<Session> {
    const { data, error } = await this.client.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw new Error(`Failed to sign in: ${error.message}`);
    if (!data.session || !data.user) {
      throw new Error('No session or user returned from sign in');
    }

    return {
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: data.session.expires_at || 0,
      user: mapSupabaseUser(data.user),
      authProvider: 'supabase',
      region: 'global',
    };
  }

  async signOut(): Promise<void> {
    const { error } = await this.client.auth.signOut();
    if (error) throw new Error(`Failed to sign out: ${error.message}`);
  }

  async getCurrentUser(): Promise<User | null> {
    const { data, error } = await this.client.auth.getUser();

    if (error) {
      // 如果是未认证错误，返回 null 而不是抛出异常
      if (error.message.includes('not authenticated')) {
        return null;
      }
      throw new Error(`Failed to get current user: ${error.message}`);
    }

    if (!data.user) return null;

    return mapSupabaseUser(data.user);
  }

  async refreshSession(): Promise<Session> {
    const { data, error } = await this.client.auth.refreshSession();

    if (error) throw new Error(`Failed to refresh session: ${error.message}`);
    if (!data.session || !data.user) {
      throw new Error('No session or user returned from refresh');
    }

    return {
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: data.session.expires_at || 0,
      user: mapSupabaseUser(data.user),
      authProvider: 'supabase',
      region: 'global',
    };
  }

  async verifyToken(token: string): Promise<User> {
    const { data, error } = await this.client.auth.getUser(token);

    if (error) throw new Error(`Failed to verify token: ${error.message}`);
    if (!data.user) throw new Error('No user found for token');

    return mapSupabaseUser(data.user);
  }

  async resetPassword(email: string): Promise<void> {
    const { error } = await this.client.auth.resetPasswordForEmail(email);
    if (error) throw new Error(`Failed to reset password: ${error.message}`);
  }

  async updatePassword(newPassword: string): Promise<void> {
    const { error } = await this.client.auth.updateUser({
      password: newPassword,
    });
    if (error) throw new Error(`Failed to update password: ${error.message}`);
  }

  async getAuthConfig(): Promise<AuthConfig> {
    return {
      region: 'global',
      methods: {
        emailPassword: true,
        sms: false,
        wechat: false,
        apple: false,
        oneClick: false,
      },
    };
  }

  async sendSmsCode(_phone: string): Promise<SmsSendResponse> {
    throw new Error('SMS auth is not available in global mode');
  }

  async signInWithSms(_phone: string, _code: string): Promise<Session> {
    throw new Error('SMS auth is not available in global mode');
  }

  async getWechatAuthUrl(
    _redirectUri?: string,
    _channel?: WechatAuthChannel,
  ): Promise<WechatAuthUrlResponse> {
    throw new Error('WeChat auth is not available in global mode');
  }

  async signInWithWechat(
    _code: string,
    _state?: string,
    _options?: { channel?: WechatAuthChannel; traceId?: string },
  ): Promise<Session> {
    throw new Error('WeChat auth is not available in global mode');
  }

  async signInWithApple(_identityToken: string, _authorizationCode?: string): Promise<Session> {
    throw new Error('Apple auth is not available in global mode');
  }

  async getOneClickPreauth(_channel: OneClickChannel): Promise<OneClickPreauthResponse> {
    throw new Error('One-click auth is not available in global mode');
  }

  async signInWithOneClick(_input: OneClickVerifyRequest): Promise<Session> {
    throw new Error('One-click auth is not available in global mode');
  }

  async exchangeSupabaseSession(accessToken: string, refreshToken?: string): Promise<Session> {
    const baseUrl = resolveApiBaseUrl();
    const response = await fetch(`${baseUrl}/api/mobile/auth/supabase/exchange`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        accessToken,
        refreshToken,
      }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload?.ok === false) {
      throw new Error(payload?.error || `Failed to exchange session (${response.status})`);
    }
    return payload.session as Session;
  }
}
