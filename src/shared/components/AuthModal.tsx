/**
 * 用户认证组件
 * 提供双区登录能力（Global: 邮箱；CN: 手机号/一键登录/微信/Apple + 开发态邮箱测试）
 */

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useUserStore } from '@shared/stores/userStore';
import { useI18n } from '@shared/i18n/useI18n';
import { getReleaseRegion } from '@shared/config/releaseRegion';

export function AuthModal({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const {
    authConfig,
    loadAuthConfig,
    signIn,
    signUp,
    sendSmsCode,
    getWechatAuthUrl,
    signInWithSms,
    signInWithOneClick,
    signInWithWechat,
    signInWithApple,
    isLoading,
    error,
    clearError,
  } = useUserStore();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [cnAuthTab, setCnAuthTab] = useState<'phone' | 'email'>('phone');

  const releaseRegion = useMemo(() => getReleaseRegion(), []);
  const isCnRegion = (authConfig?.region || releaseRegion) === 'cn';
  const isIos =
    typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent || '');
  const canUseWechat = isCnRegion && Boolean(authConfig?.methods?.wechat ?? true);
  const canUseApple = isCnRegion && isIos && Boolean(authConfig?.methods?.apple ?? true);
  const canUseOneClick = isCnRegion && Boolean(authConfig?.methods?.oneClick);
  const canUseEmailTest = isCnRegion && Boolean(authConfig?.methods?.emailPassword);

  useEffect(() => {
    loadAuthConfig().catch(() => {
      // Ignore auth config load failure and fallback to release region.
    });
  }, [loadAuthConfig]);

  useEffect(() => {
    if (!canUseEmailTest && cnAuthTab !== 'phone') {
      setCnAuthTab('phone');
    }
  }, [canUseEmailTest, cnAuthTab]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setNotice(null);

    try {
      if (mode === 'signin') {
        await signIn(email, password);
        onClose();
      } else {
        const result = await signUp(email, password);
        if (result.requiresEmailConfirmation) {
          setNotice(t('auth.verifyEmailNotice'));
          setMode('signin');
          setPassword('');
          return;
        }
        onClose();
      }
    } catch {
      // 错误已经在 store 中处理
    }
  };

  const handleSendCode = async () => {
    clearError();
    setNotice(null);
    try {
      const response = await sendSmsCode(phone);
      setNotice(
        response.devCode
          ? t(
              'auth.smsSentWithCode',
              { code: response.devCode, sec: response.expiresInSec },
              `验证码 ${response.devCode}（${response.expiresInSec}s）`,
            )
          : t(
              'auth.smsSent',
              { sec: response.expiresInSec },
              `验证码已发送（${response.expiresInSec}s）`,
            ),
      );
    } catch {
      // 错误已经在 store 中处理
    }
  };

  const handleSmsSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setNotice(null);
    try {
      await signInWithSms(phone, smsCode);
      onClose();
    } catch {
      // 错误已经在 store 中处理
    }
  };

  const handleOneClickSignIn = async () => {
    clearError();
    setNotice(null);
    try {
      if (isIos) {
        const bridge = (window as any)?.SanctuaryOneClickBridge;
        if (bridge?.signIn) {
          try {
            const payload = await bridge.signIn();
            if (payload?.credentialToken && payload?.traceId) {
              await signInWithOneClick({
                credentialToken: payload.credentialToken,
                traceId: payload.traceId,
                channel: 'ios',
              });
              onClose();
              return;
            }
          } catch {
            // Fall through to server-side preauth/verify flow.
          }
        }
      }

      await signInWithOneClick({ channel: isIos ? 'ios' : 'h5' });
      onClose();
    } catch {
      // 错误已经在 store 中处理
    }
  };

  const handleWechatSignIn = async () => {
    clearError();
    setNotice(null);
    try {
      const ua = String(navigator.userAgent || '').toLowerCase();
      const isMobile = /android|iphone|ipad|ipod|mobile/.test(ua);
      const inWechat = /micromessenger/.test(ua);
      const channel: 'h5' | 'pc' | 'ios' = isIos ? 'ios' : isMobile || inWechat ? 'h5' : 'pc';
      const redirectUri =
        typeof window !== 'undefined'
          ? `${window.location.origin}${window.location.pathname}`
          : undefined;
      const start = await getWechatAuthUrl(redirectUri, channel);

      if (channel === 'ios') {
        const bridge = (window as any)?.SanctuaryWechatBridge;
        if (bridge?.signIn) {
          const payload = await bridge.signIn(start.sdkPayload || {});
          const code = String(payload?.code || (start.sdkPayload as any)?.mockCode || '').trim();
          const state = String(payload?.state || start.state || '').trim();
          if (!code || !state) {
            throw new Error('wechat sign-in payload is invalid');
          }
          await signInWithWechat(code, state, {
            channel: 'ios',
            traceId: String(payload?.traceId || start.traceId || '').trim() || undefined,
          });
          onClose();
          return;
        }
      }

      const mockCode = String((start.sdkPayload as any)?.mockCode || '').trim();
      if (mockCode) {
        await signInWithWechat(mockCode, start.state, {
          channel,
          traceId: start.traceId,
        });
        onClose();
        return;
      }

      if (start.url) {
        window.location.assign(start.url);
        return;
      }

      throw new Error(t('auth.wechatUnavailable'));
    } catch {
      // 错误已经在 store 中处理
    }
  };

  const handleAppleSignIn = async () => {
    clearError();
    setNotice(null);
    try {
      const bridge = (window as any)?.SanctuaryAppleAuthBridge;
      if (bridge?.signIn) {
        const payload = await bridge.signIn();
        await signInWithApple(payload?.identityToken || '', payload?.authorizationCode);
        onClose();
        return;
      }
      setNotice(t('auth.appleBridgeMissing'));
    } catch {
      // 错误已经在 store 中处理
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[320] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full mx-auto shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-2xl font-bold mb-6 text-center">
          {isCnRegion ? t('auth.cnTitle') : mode === 'signin' ? t('auth.signIn') : t('auth.signUp')}
        </h2>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}
        {notice && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-sm">
            {notice}
          </div>
        )}

        {isCnRegion ? (
          <div className="space-y-4">
            {canUseEmailTest && (
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-gray-200 bg-gray-50 p-1">
                <button
                  type="button"
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                    cnAuthTab === 'phone'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                  onClick={() => {
                    setCnAuthTab('phone');
                    setNotice(null);
                    clearError();
                  }}
                  disabled={isLoading}
                >
                  {t('auth.tab.phone')}
                </button>
                <button
                  type="button"
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                    cnAuthTab === 'email'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                  onClick={() => {
                    setCnAuthTab('email');
                    setNotice(null);
                    clearError();
                  }}
                  disabled={isLoading}
                >
                  {t('auth.tab.emailTest')}
                </button>
              </div>
            )}

            {cnAuthTab === 'phone' ? (
              <div className="space-y-3">
                {canUseOneClick && (
                  <button
                    type="button"
                    onClick={handleOneClickSignIn}
                    disabled={isLoading}
                    className="w-full rounded-lg border border-emerald-200 bg-emerald-50 py-3 font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                  >
                    {t('auth.oneClick')}
                  </button>
                )}

                {canUseApple && (
                  <button
                    type="button"
                    onClick={handleAppleSignIn}
                    disabled={isLoading}
                    className="w-full py-3 rounded-lg font-semibold border border-gray-300 bg-white text-gray-800 hover:bg-gray-50 disabled:opacity-50"
                  >
                    {t('auth.signInWithApple')}
                  </button>
                )}

                {canUseWechat && (
                  <button
                    type="button"
                    onClick={handleWechatSignIn}
                    disabled={isLoading}
                    className="w-full py-3 rounded-lg font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                  >
                    {t('auth.signInWithWechat')}
                  </button>
                )}

                <form onSubmit={handleSmsSignIn} className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t('auth.phone')}
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="+86 13800000000"
                      required
                      disabled={isLoading}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t('auth.smsCode')}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={smsCode}
                        onChange={(e) => setSmsCode(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="123456"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        pattern="\\d{4,8}"
                        required
                        disabled={isLoading}
                      />
                      <button
                        type="button"
                        disabled={isLoading || !phone.trim()}
                        className="px-3 rounded-lg border border-gray-300 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50"
                        onClick={handleSendCode}
                      >
                        {t('auth.sendCode')}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoading ? t('auth.processing') : t('auth.signInWithSms')}
                  </button>
                </form>
              </div>
            ) : (
              <>
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  {t('auth.emailTestOnlyHint')}
                </div>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t('auth.email')}
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="your@email.com"
                      required
                      disabled={isLoading}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t('auth.password')}
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="••••••••"
                      required
                      disabled={isLoading}
                      minLength={8}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoading
                      ? t('auth.processing')
                      : mode === 'signin'
                        ? t('auth.signIn')
                        : t('auth.signUp')}
                  </button>
                </form>

                <div className="text-center text-sm text-gray-600">
                  {mode === 'signin' ? (
                    <>
                      {t('auth.needAccount')}
                      <button
                        onClick={() => {
                          setNotice(null);
                          setMode('signup');
                        }}
                        className="text-blue-600 hover:underline ml-1"
                        disabled={isLoading}
                      >
                        {t('auth.signUp')}
                      </button>
                    </>
                  ) : (
                    <>
                      {t('auth.haveAccount')}
                      <button
                        onClick={() => {
                          setNotice(null);
                          setMode('signin');
                        }}
                        className="text-blue-600 hover:underline ml-1"
                        disabled={isLoading}
                      >
                        {t('auth.signIn')}
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('auth.email')}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="your@email.com"
                  required
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('auth.password')}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="••••••••"
                  required
                  disabled={isLoading}
                  minLength={6}
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading
                  ? t('auth.processing')
                  : mode === 'signin'
                    ? t('auth.signIn')
                    : t('auth.signUp')}
              </button>
            </form>

            <div className="mt-4 text-center text-sm text-gray-600">
              {mode === 'signin' ? (
                <>
                  {t('auth.needAccount')}
                  <button
                    onClick={() => {
                      setNotice(null);
                      setMode('signup');
                    }}
                    className="text-blue-600 hover:underline ml-1"
                    disabled={isLoading}
                  >
                    {t('auth.signUp')}
                  </button>
                </>
              ) : (
                <>
                  {t('auth.haveAccount')}
                  <button
                    onClick={() => {
                      setNotice(null);
                      setMode('signin');
                    }}
                    className="text-blue-600 hover:underline ml-1"
                    disabled={isLoading}
                  >
                    {t('auth.signIn')}
                  </button>
                </>
              )}
            </div>
          </>
        )}

        <button
          onClick={onClose}
          className="mt-4 w-full text-gray-600 hover:text-gray-800 py-2"
          disabled={isLoading}
        >
          {t('auth.cancel')}
        </button>
      </div>
    </div>
  );

  if (typeof document === 'undefined') {
    return modalContent;
  }

  return createPortal(modalContent, document.body);
}
