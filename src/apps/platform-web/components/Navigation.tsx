import React from 'react';
import { Compass, Coffee, Feather, ShoppingBag, Hexagon } from 'lucide-react';
import { useI18n } from '@shared/i18n/useI18n';

type Tab = 'explore' | 'lounge' | 'dream' | 'supply' | 'space';

interface NavigationProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  variant?: 'mobile' | 'desktop';
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  setActiveTab,
  variant = 'mobile',
}) => {
  const { t } = useI18n();
  const tabs: { id: Tab; icon: any; label: string }[] = [
    { id: 'explore', icon: Compass, label: t('nav.explore') },
    { id: 'lounge', icon: Coffee, label: t('nav.lounge') },
    { id: 'dream', icon: Feather, label: t('nav.dream') },
    { id: 'supply', icon: ShoppingBag, label: t('nav.supply') },
    { id: 'space', icon: Hexagon, label: t('nav.space') },
  ];

  if (variant === 'desktop') {
    return (
      <nav className="platform-nav-desktop">
        <div className="platform-nav-desktop-title">{t('nav.workspace')}</div>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`platform-nav-desktop-item ${isActive ? 'is-active' : ''}`}
            >
              <Icon size={18} strokeWidth={isActive ? 2.4 : 1.8} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="platform-nav-mobile flex-none h-20 nav-blur border-t border-black/5 px-3 flex items-center justify-around z-50 rounded-t-[2.5rem] relative">
      <div className="nav-notch-bg shadow-[0_-4px_10px_rgba(0,0,0,0.02)]" />

      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;

        if (tab.id === 'dream') {
          return (
            <div key={tab.id} className="dream-fab-container flex flex-col items-center">
              <button
                onClick={() => setActiveTab(tab.id)}
                className="w-16 h-16 dream-fab rounded-full flex items-center justify-center text-[#4A453F] border-4 border-[#FDFCF8] transition-all hover:scale-105 active:scale-95 shadow-lg"
              >
                <Icon size={32} strokeWidth={1.5} />
              </button>
              <div className="text-center mt-2 relative flex items-center">
                <span
                  className={`text-sm font-bold whitespace-nowrap ${isActive ? 'text-[#4A453F]' : 'text-[#4A453F]/60'}`}
                >
                  {t('nav.dream')}
                </span>
              </div>
            </div>
          );
        }

        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`platform-nav-mobile-item flex flex-col items-center justify-center transition-all duration-300 gap-1 ${
              isActive ? 'scale-100' : 'opacity-60'
            }`}
          >
            <div className={`transition-all ${isActive ? 'text-[#4A453F]' : 'text-[#4A453F]'}`}>
              {tab.id === 'explore' ? (
                <div
                  className={`p-1 rounded-full border-2 ${isActive ? 'border-[#4A453F]' : 'border-[#4A453F]/40'}`}
                >
                  <Icon size={20} strokeWidth={2.5} />
                </div>
              ) : (
                <Icon size={26} strokeWidth={isActive ? 2 : 1.5} />
              )}
            </div>
            <span
              className={`text-sm font-bold whitespace-nowrap ${isActive ? 'text-[#4A453F]' : 'text-[#4A453F]/60'}`}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
