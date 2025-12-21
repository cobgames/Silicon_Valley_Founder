
import React from 'react';

type Tab = 'explore' | 'lounge' | 'dream' | 'supply' | 'space';

interface NavigationProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
}

export const Navigation: React.FC<NavigationProps> = ({ activeTab, setActiveTab }) => {
  const tabs: { id: Tab; icon: string; label: string }[] = [
    { id: 'explore', icon: '🧭', label: 'Explore' },
    { id: 'lounge', icon: '🍵', label: 'Lounge' },
    { id: 'dream', icon: '🪄', label: 'Dream' },
    { id: 'supply', icon: '☕', label: 'Supply' },
    { id: 'space', icon: '🏛️', label: 'Space' },
  ];

  return (
    <nav className="flex-none h-20 bg-white/90 backdrop-blur-lg border-t border-[#5D4037]/5 px-4 flex items-center justify-around z-50">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center justify-center transition-all duration-300 ${
              isActive ? 'scale-110 -translate-y-1' : 'opacity-40 grayscale'
            }`}
          >
            <span className="text-2xl mb-1">{tab.icon}</span>
            <span className={`text-[10px] font-black uppercase tracking-widest ${isActive ? 'text-[#5D4037]' : 'text-gray-400'}`}>
              {tab.label}
            </span>
            {isActive && <div className="w-1 h-1 rounded-full bg-[#5D4037] mt-1" />}
          </button>
        );
      })}
    </nav>
  );
};
