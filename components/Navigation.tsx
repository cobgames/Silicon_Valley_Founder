
import React from 'react';
import { Compass, Coffee, Feather, ShoppingBag, User, Hexagon } from 'lucide-react';

type Tab = 'explore' | 'lounge' | 'dream' | 'supply' | 'space';

interface NavigationProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
}

export const Navigation: React.FC<NavigationProps> = ({ activeTab, setActiveTab }) => {
  const tabs: { id: Tab; icon: any; label: string }[] = [
    { id: 'explore', icon: Compass, label: 'Explore' },
    { id: 'lounge', icon: Coffee, label: 'Lounge' },
    { id: 'dream', icon: Feather, label: 'Dream' },
    { id: 'supply', icon: ShoppingBag, label: 'Supply' },
    { id: 'space', icon: Hexagon, label: 'Space' },
  ];

  return (
    <nav className="flex-none h-20 nav-blur border-t border-black/5 px-4 flex items-center justify-around z-50 rounded-t-[2.5rem] relative">
      {/* Notch background for the center FAB */}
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
                <span className={`text-sm font-bold ${isActive ? 'text-[#4A453F]' : 'text-[#4A453F]/60'}`}>
                  Dream
                </span>
              </div>
            </div>
          );
        }

        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center justify-center transition-all duration-300 gap-1 ${
              isActive ? 'scale-100' : 'opacity-60'
            }`}
          >
            <div className={`transition-all ${isActive ? 'text-[#4A453F]' : 'text-[#4A453F]'}`}>
              {tab.id === 'explore' ? (
                <div className={`p-1 rounded-full border-2 ${isActive ? 'border-[#4A453F]' : 'border-[#4A453F]/40'}`}>
                  <Icon size={20} strokeWidth={2.5} />
                </div>
              ) : (
                <Icon size={26} strokeWidth={isActive ? 2 : 1.5} />
              )}
            </div>
            <span className={`text-sm font-bold ${isActive ? 'text-[#4A453F]' : 'text-[#4A453F]/60'}`}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
