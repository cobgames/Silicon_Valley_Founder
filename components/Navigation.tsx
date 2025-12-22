
import React from 'react';
import { Compass, Coffee, Feather, ShoppingBag, User } from 'lucide-react';

type Tab = 'explore' | 'lounge' | 'dream' | 'supply' | 'space';

interface NavigationProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
}

export const Navigation: React.FC<NavigationProps> = ({ activeTab, setActiveTab }) => {
  const tabs: { id: Tab; icon: any; label: string }[] = [
    { id: 'explore', icon: Compass, label: 'Explore' },
    { id: 'lounge', icon: Coffee, label: 'Lounge' },
    { id: 'dream', icon: Feather, label: 'Dream' }, // Center FAB
    { id: 'supply', icon: ShoppingBag, label: 'Supply' },
    { id: 'space', icon: User, label: 'Space' },
  ];

  return (
    <nav className="flex-none h-20 nav-blur border-t border-black/5 px-4 flex items-center justify-around z-50 rounded-t-[2.5rem]">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;

        if (tab.id === 'dream') {
          return (
            <div key={tab.id} className="dream-fab-container">
              <button
                onClick={() => setActiveTab(tab.id)}
                className="w-16 h-16 dream-fab rounded-full flex flex-col items-center justify-center text-white border-4 border-[#FDFCF8] transition-all hover:scale-105 active:scale-95"
              >
                <Icon size={28} strokeWidth={2.5} />
                <span className="text-[8px] font-black uppercase mt-1">FAB</span>
              </button>
              <div className="text-center mt-1">
                <span className={`text-[10px] font-bold ${isActive ? 'text-[#A8E6CF]' : 'text-gray-400'}`}>Dream</span>
              </div>
            </div>
          );
        }

        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center justify-center transition-all duration-300 ${
              isActive ? 'scale-110' : 'opacity-40'
            }`}
          >
            <div className={`p-1 rounded-xl transition-all ${isActive ? 'text-[#A8E6CF]' : 'text-[#4A453F]'}`}>
              <Icon size={24} strokeWidth={2.5} />
            </div>
            <span className={`text-[10px] font-bold mt-1 ${isActive ? 'text-[#4A453F]' : 'text-gray-400'}`}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
