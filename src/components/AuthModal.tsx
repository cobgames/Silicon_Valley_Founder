/**
 * 用户认证组件
 * 提供登录和注册功能
 */

import React, { useState } from 'react';
import { useUserStore } from '@/src/stores/userStore';

export function AuthModal({ onClose }: { onClose: () => void }) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { signIn, signUp, isLoading, error, clearError } = useUserStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    try {
      if (mode === 'signin') {
        await signIn(email, password);
      } else {
        await signUp(email, password);
      }
      onClose();
    } catch (error) {
      // 错误已经在 store 中处理
      console.error('认证失败:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">
        {/* 标题 */}
        <h2 className="text-2xl font-bold mb-6 text-center">
          {mode === 'signin' ? '登录' : '注册'}
        </h2>

        {/* 错误提示 */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* 表单 */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              邮箱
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
              密码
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
            {isLoading ? '处理中...' : mode === 'signin' ? '登录' : '注册'}
          </button>
        </form>

        {/* 切换模式 */}
        <div className="mt-4 text-center text-sm text-gray-600">
          {mode === 'signin' ? (
            <>
              还没有账号？
              <button
                onClick={() => setMode('signup')}
                className="text-blue-600 hover:underline ml-1"
                disabled={isLoading}
              >
                立即注册
              </button>
            </>
          ) : (
            <>
              已有账号？
              <button
                onClick={() => setMode('signin')}
                className="text-blue-600 hover:underline ml-1"
                disabled={isLoading}
              >
                立即登录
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
          取消
        </button>
      </div>
    </div>
  );
}
