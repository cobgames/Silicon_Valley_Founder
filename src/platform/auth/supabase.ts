/**
 * Supabase 认证实现
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { IAuth, User, Session } from '../types';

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

    return {
      id: data.user.id,
      email: data.user.email!,
      username: data.user.user_metadata?.username,
      avatar_url: data.user.user_metadata?.avatar_url,
      created_at: data.user.created_at,
      updated_at: data.user.updated_at || data.user.created_at,
    };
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
      user: {
        id: data.user.id,
        email: data.user.email!,
        username: data.user.user_metadata?.username,
        avatar_url: data.user.user_metadata?.avatar_url,
        created_at: data.user.created_at,
        updated_at: data.user.updated_at || data.user.created_at,
      },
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

    return {
      id: data.user.id,
      email: data.user.email!,
      username: data.user.user_metadata?.username,
      avatar_url: data.user.user_metadata?.avatar_url,
      created_at: data.user.created_at,
      updated_at: data.user.updated_at || data.user.created_at,
    };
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
      user: {
        id: data.user.id,
        email: data.user.email!,
        username: data.user.user_metadata?.username,
        avatar_url: data.user.user_metadata?.avatar_url,
        created_at: data.user.created_at,
        updated_at: data.user.updated_at || data.user.created_at,
      },
    };
  }

  async verifyToken(token: string): Promise<User> {
    const { data, error } = await this.client.auth.getUser(token);

    if (error) throw new Error(`Failed to verify token: ${error.message}`);
    if (!data.user) throw new Error('No user found for token');

    return {
      id: data.user.id,
      email: data.user.email!,
      username: data.user.user_metadata?.username,
      avatar_url: data.user.user_metadata?.avatar_url,
      created_at: data.user.created_at,
      updated_at: data.user.updated_at || data.user.created_at,
    };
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
}
