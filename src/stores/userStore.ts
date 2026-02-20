/**
 * 用户状态管理 Store
 * 使用 Zustand 管理用户登录状态
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { getPlatform } from '@/src/platform';
import type { User, Session } from '@/src/platform/types';

interface UserState {
  // 状态
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  error: string | null;

  // 操作
  signUp: (email: string, password: string) => Promise<{ requiresEmailConfirmation: boolean }>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  clearError: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      // 初始状态
      user: null,
      session: null,
      isLoading: false,
      error: null,

      // 用户注册
      signUp: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const platform = getPlatform();
          const user = await platform.auth.signUp(email, password);

          // 注册后尝试自动登录；若 Supabase 开启邮箱验证则会返回未验证错误。
          try {
            const session = await platform.auth.signIn(email, password);
            set({ user, session, isLoading: false, error: null });
            return { requiresEmailConfirmation: false };
          } catch (signInError: any) {
            const msg = String(signInError?.message || '').toLowerCase();
            const requiresEmailConfirmation = msg.includes('email not confirmed')
              || msg.includes('email_not_confirmed')
              || msg.includes('confirm your email')
              || msg.includes('not confirmed');

            if (requiresEmailConfirmation) {
              set({ user: null, session: null, isLoading: false, error: null });
              return { requiresEmailConfirmation: true };
            }
            throw signInError;
          }
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          throw error;
        }
      },

      // 用户登录
      signIn: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const platform = getPlatform();
          const session = await platform.auth.signIn(email, password);

          set({ user: session.user, session, isLoading: false });
        } catch (error: any) {
          const raw = String(error?.message || '');
          const lowered = raw.toLowerCase();
          const mappedMessage = lowered.includes('email not confirmed')
            || lowered.includes('email_not_confirmed')
            || lowered.includes('confirm your email')
            || lowered.includes('not confirmed')
            ? '邮箱尚未验证，请先到邮箱完成验证后再登录。'
            : raw;
          set({ error: mappedMessage, isLoading: false });
          throw error;
        }
      },

      // 用户登出
      signOut: async () => {
        set({ isLoading: true, error: null });
        try {
          const platform = getPlatform();
          await platform.auth.signOut();

          set({ user: null, session: null, isLoading: false });
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          throw error;
        }
      },

      // 刷新用户信息
      refreshUser: async () => {
        set({ isLoading: true, error: null });
        try {
          const platform = getPlatform();
          const user = await platform.auth.getCurrentUser();

          if (user) {
            set({ user, isLoading: false });
          } else {
            set({ user: null, session: null, isLoading: false });
          }
        } catch (error: any) {
          set({ error: error.message, isLoading: false, user: null, session: null });
        }
      },

      // 清除错误
      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: 'user-storage',
      partialize: (state) => ({
        user: state.user,
        session: state.session,
      }),
    }
  )
);
