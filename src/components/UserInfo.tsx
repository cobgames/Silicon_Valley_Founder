/**
 * 用户信息组件
 * 显示用户状态和提供登录/登出功能
 */

import { useState, useEffect } from 'react';
import { useUserStore } from '@/src/stores/userStore';
import { AuthModal } from './AuthModal';

export function UserInfo() {
  const { user, signOut, refreshUser } = useUserStore();
  const [showAuthModal, setShowAuthModal] = useState(false);

  // 组件加载时刷新用户信息
  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('登出失败:', error);
    }
  };

  return (
    <>
      <div className="flex items-center gap-3">
        {user ? (
          // 已登录状态
          <>
            <div className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded-lg">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
                {user.email[0].toUpperCase()}
              </div>
              <div className="text-sm">
                <div className="font-medium text-white">
                  {user.username || user.email.split('@')[0]}
                </div>
                <div className="text-white/70 text-xs">{user.email}</div>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors text-sm font-medium"
            >
              登出
            </button>
          </>
        ) : (
          // 未登录状态
          <button
            onClick={() => setShowAuthModal(true)}
            className="px-6 py-2 bg-white text-purple-600 rounded-lg font-semibold hover:shadow-lg transition-all"
          >
            登录 / 注册
          </button>
        )}
      </div>

      {/* 认证弹窗 */}
      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
    </>
  );
}
