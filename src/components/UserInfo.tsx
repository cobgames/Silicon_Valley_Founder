/**
 * 用户信息组件
 * 显示用户状态和提供登录/登出功能
 */

import { useState, useEffect } from 'react';
import { useUserStore } from '@/src/stores/userStore';
import { AuthModal } from './AuthModal';
import { useI18n } from '@/src/i18n/useI18n';

export function UserInfo() {
  const { t } = useI18n();
  const { user, signOut, refreshUser } = useUserStore();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const primaryName = user?.displayName || user?.username || user?.phone || user?.email || '';
  const secondaryName = user?.phone || user?.email || '';
  const avatarChar = (primaryName || 'U').slice(0, 1).toUpperCase();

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
      <div className="flex items-center gap-2 min-w-0">
        {user ? (
          // 已登录状态
          <>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white/75 border border-black/5 rounded-2xl min-w-0 backdrop-blur">
                <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-blue-500 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                {avatarChar}
                </div>
              <div className="text-sm min-w-0">
                <div className="font-semibold text-[#3f3a34] truncate max-w-[8rem] sm:max-w-[11rem]">
                  {primaryName}
                </div>
                <div className="text-[#6a655f] text-[11px] truncate max-w-[8rem] sm:max-w-[11rem] hidden sm:block">
                  {secondaryName}
                </div>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              className="px-3.5 py-2 bg-white hover:bg-white/90 text-[#3f3a34] border border-black/5 rounded-2xl transition-colors text-xs sm:text-sm font-semibold whitespace-nowrap shadow-sm"
            >
              {t('user.signOut')}
            </button>
          </>
        ) : (
          // 未登录状态
          <button
            onClick={() => setShowAuthModal(true)}
            className="px-4 sm:px-5 py-2 bg-white text-[#4a453f] rounded-2xl font-semibold hover:shadow-md transition-all border border-black/5 whitespace-nowrap"
          >
            {t('user.loginSignup')}
          </button>
        )}
      </div>

      {/* 认证弹窗 */}
      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
    </>
  );
}
