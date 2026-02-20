/**
 * 用户认证组件
 * 提供登录和注册功能
 */

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useUserStore } from '@/src/stores/userStore';
import { useI18n } from '@/src/i18n/useI18n';

export function AuthModal({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const { signIn, signUp, isLoading, error, clearError } = useUserStore();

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
    } catch (error) {
      // 错误已经在 store 中处理
      console.error('认证失败:', error);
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
        {/* 标题 */}
        <h2 className="text-2xl font-bold mb-6 text-center">
          {mode === 'signin' ? t('auth.signIn') : t('auth.signUp')}
        </h2>

        {/* 错误提示 */}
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

        {/* 表单 */}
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

          {/* 提交按钮 */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? t('auth.processing') : mode === 'signin' ? t('auth.signIn') : t('auth.signUp')}
          </button>
        </form>

        {/* 切换模式 */}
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

        {/* 关闭按钮 */}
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
