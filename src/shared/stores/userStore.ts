/**
 * 用户状态管理 Store
 * 使用 Zustand 管理用户登录状态
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { getPlatform } from '@shared/services/platform';
import type {
  AuthConfig,
  OneClickChannel,
  Session,
  SmsSendResponse,
  User,
  WechatAuthChannel,
  WechatAuthUrlResponse,
} from '@shared/services/platform/types';

interface OneClickSignInInput {
  credentialToken?: string;
  traceId?: string;
  channel?: OneClickChannel;
}

interface WechatSignInInput {
  channel?: WechatAuthChannel;
  traceId?: string;
}

interface UserState {
  // 状态
  user: User | null;
  session: Session | null;
  authConfig: AuthConfig | null;
  isLoading: boolean;
  error: string | null;

  // 操作
  loadAuthConfig: () => Promise<AuthConfig>;
  signUp: (email: string, password: string) => Promise<{ requiresEmailConfirmation: boolean }>;
  signIn: (email: string, password: string) => Promise<void>;
  sendSmsCode: (phone: string) => Promise<SmsSendResponse>;
  getWechatAuthUrl: (
    redirectUri?: string,
    channel?: WechatAuthChannel,
  ) => Promise<WechatAuthUrlResponse>;
  signInWithSms: (phone: string, code: string) => Promise<void>;
  signInWithOneClick: (input?: OneClickSignInInput) => Promise<void>;
  signInWithWechat: (code: string, state?: string, options?: WechatSignInInput) => Promise<void>;
  signInWithApple: (identityToken: string, authorizationCode?: string) => Promise<void>;
  exchangeSupabaseSession: (accessToken: string, refreshToken?: string) => Promise<Session>;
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
      authConfig: null,
      isLoading: false,
      error: null,

      loadAuthConfig: async () => {
        const platform = getPlatform();
        const config = await platform.auth.getAuthConfig();
        set({ authConfig: config });
        return config;
      },

      // 用户注册
      signUp: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const platform = getPlatform();
          const user = await platform.auth.signUp(email, password);

          // 注册后尝试自动登录；若 Supabase 开启邮箱验证则会返回未验证错误。
          try {
            const signInSession = await platform.auth.signIn(email, password);
            const session = await get()
              .exchangeSupabaseSession(signInSession.access_token, signInSession.refresh_token)
              .catch(() => signInSession);
            set({ user, session, isLoading: false, error: null });
            return { requiresEmailConfirmation: false };
          } catch (signInError: any) {
            const msg = String(signInError?.message || '').toLowerCase();
            const requiresEmailConfirmation =
              msg.includes('email not confirmed') ||
              msg.includes('email_not_confirmed') ||
              msg.includes('confirm your email') ||
              msg.includes('not confirmed');

            if (requiresEmailConfirmation) {
              set({ user: null, session: null, isLoading: false, error: null });
              return { requiresEmailConfirmation: true };
            }
            throw signInError;
          }
        } catch (error: any) {
          const raw = String(error?.message || '');
          const lowered = raw.toLowerCase();
          const mapped = lowered.includes('email test login is disabled')
            ? '当前环境未开启邮箱测试登录'
            : raw;
          set({ error: mapped, isLoading: false });
          throw error;
        }
      },

      // 用户登录
      signIn: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const platform = getPlatform();
          const signInSession = await platform.auth.signIn(email, password);
          const session = await get()
            .exchangeSupabaseSession(signInSession.access_token, signInSession.refresh_token)
            .catch(() => signInSession);

          set({ user: session.user, session, isLoading: false });
        } catch (error: any) {
          const raw = String(error?.message || '');
          const lowered = raw.toLowerCase();
          const mappedMessage =
            lowered.includes('email not confirmed') ||
            lowered.includes('email_not_confirmed') ||
            lowered.includes('confirm your email') ||
            lowered.includes('not confirmed')
              ? '邮箱尚未验证，请先到邮箱完成验证后再登录。'
              : lowered.includes('email test login is disabled')
                ? '当前环境未开启邮箱测试登录'
                : raw;
          set({ error: mappedMessage, isLoading: false });
          throw error;
        }
      },

      sendSmsCode: async (phone: string) => {
        set({ isLoading: true, error: null });
        try {
          const platform = getPlatform();
          const result = await platform.auth.sendSmsCode(phone);
          set({ isLoading: false, error: null });
          return result;
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          throw error;
        }
      },

      getWechatAuthUrl: async (redirectUri?: string, channel: WechatAuthChannel = 'h5') => {
        const platform = getPlatform();
        return platform.auth.getWechatAuthUrl(redirectUri, channel);
      },

      signInWithSms: async (phone: string, code: string) => {
        set({ isLoading: true, error: null });
        try {
          const platform = getPlatform();
          const session = await platform.auth.signInWithSms(phone, code);
          set({ user: session.user, session, isLoading: false, error: null });
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          throw error;
        }
      },

      signInWithOneClick: async (input) => {
        set({ isLoading: true, error: null });
        try {
          const platform = getPlatform();
          const channel = input?.channel || 'h5';
          let credentialToken = String(input?.credentialToken || '').trim();
          let traceId = String(input?.traceId || '').trim();

          if (!credentialToken || !traceId) {
            const preauth = await platform.auth.getOneClickPreauth(channel);
            credentialToken = String(preauth?.credentialToken || '').trim();
            traceId = String(preauth?.traceId || '').trim();
          }

          if (!credentialToken || !traceId) {
            throw new Error('一键登录当前不可用，请使用短信登录');
          }

          const session = await platform.auth.signInWithOneClick({
            credentialToken,
            traceId,
            channel,
          });
          set({ user: session.user, session, isLoading: false, error: null });
        } catch (error: any) {
          const raw = String(error?.message || '');
          const lowered = raw.toLowerCase();
          const mapped = lowered.includes('one-click auth is disabled')
            ? '一键登录尚未启用，请使用短信登录'
            : lowered.includes('one-click auth is not available')
              ? '当前环境不支持一键登录，请使用短信登录'
              : raw;
          set({ error: mapped, isLoading: false });
          throw error;
        }
      },

      signInWithWechat: async (code: string, state?: string, options?: WechatSignInInput) => {
        set({ isLoading: true, error: null });
        try {
          const platform = getPlatform();
          const session = await platform.auth.signInWithWechat(code, state, options);
          set({ user: session.user, session, isLoading: false, error: null });
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          throw error;
        }
      },

      signInWithApple: async (identityToken: string, authorizationCode?: string) => {
        set({ isLoading: true, error: null });
        try {
          const platform = getPlatform();
          const session = await platform.auth.signInWithApple(identityToken, authorizationCode);
          set({ user: session.user, session, isLoading: false, error: null });
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          throw error;
        }
      },

      exchangeSupabaseSession: async (accessToken: string, refreshToken?: string) => {
        const platform = getPlatform();
        return platform.auth.exchangeSupabaseSession(accessToken, refreshToken);
      },

      // 用户登出
      signOut: async () => {
        set({ isLoading: true, error: null });
        try {
          const platform = getPlatform();
          await platform.auth.signOut();

          set({ user: null, session: null, isLoading: false });
        } catch (error: any) {
          set({ error: error.message, isLoading: false, user: null, session: null });
          throw error;
        }
      },

      // 刷新用户信息
      refreshUser: async () => {
        set({ isLoading: true, error: null });
        try {
          const platform = getPlatform();
          let user = await platform.auth.getCurrentUser();
          let session = get().session;

          if (!user && session?.refresh_token) {
            session = await platform.auth.refreshSession().catch(() => session);
            user = await platform.auth.getCurrentUser();
          }

          if (user) {
            set({ user, session, isLoading: false });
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
        authConfig: state.authConfig,
      }),
    },
  ),
);
