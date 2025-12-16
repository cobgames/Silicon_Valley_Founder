
import React, { useEffect, useState } from 'react';
import { Stats, Effect } from '../types';

interface StatBarProps {
  stats: Stats;
  projectedEffect?: Effect | null;
}

const STAT_CONFIG = {
  money: { icon: '💰', label: 'CASH' },
  sanity: { icon: '🧠', label: 'MIND' },
  team: { icon: '👥', label: 'TEAM' },
  hype: { icon: '🚀', label: 'HYPE' }
};

const StatItem: React.FC<{ 
  statKey: keyof Stats; 
  value: number; 
  effect?: number; 
}> = ({ statKey, value, effect }) => {
  const config = STAT_CONFIG[statKey];
  const hasEffect = effect !== undefined && effect !== 0;
  const [bouncing, setBouncing] = useState(false);
  
  // Trigger bounce animation when value changes significantly
  useEffect(() => {
      setBouncing(true);
      const timer = setTimeout(() => setBouncing(false), 300);
      return () => clearTimeout(timer);
  }, [value]);

  const isPositive = effect && effect > 0;
  const dotColor = isPositive ? 'bg-[#22c55e]' : 'bg-[#ef4444]'; 
  const dotStyle = hasEffect ? `scale-100 opacity-100 ${dotColor}` : 'scale-0 opacity-0 bg-transparent';
  
  // Critical low state styling
  const isCritical = value < 20;
  const barColor = isCritical ? 'bg-red-500' : 'bg-[#2C241B]';
  const iconShake = isCritical ? 'animate-pulse' : '';

  const widthPct = Math.min(Math.max(value, 0), 100);

  return (
    <div className="flex flex-col items-center justify-center flex-1 relative py-1">
      {/* Indicator Dot */}
      <div className={`absolute -top-1 transition-all duration-300 w-2.5 h-2.5 rounded-full shadow-sm z-10 border border-[#2C241B]/20 ${dotStyle}`} />

      {/* Icon */}
      <div className={`text-2xl drop-shadow-sm filter select-none z-0 mt-1 mb-1 transition-transform ${bouncing ? 'animate-bounce-icon' : ''} ${iconShake}`}>
        {config.icon}
      </div>
      
      {/* Progress Bar - Fixed Width & Centered */}
      <div className={`w-10 h-1.5 bg-[#2C241B]/10 rounded-full overflow-hidden border border-[#2C241B]/10 ${isCritical ? 'border-red-500/30' : ''}`}>
         <div 
            className={`h-full transition-all duration-500 ease-out ${barColor}`} 
            style={{ width: `${widthPct}%` }} 
         />
      </div>
    </div>
  );
};

export const StatBar: React.FC<StatBarProps> = ({ stats, projectedEffect }) => {
  return (
    <div className="w-full pt-6 px-4 pb-2 z-20">
      {/* Floating HUD Container */}
      <div className="flex justify-between items-center max-w-[300px] mx-auto px-4 py-3 bg-[#F3EFE0] border-4 border-[#2C241B] rounded-2xl shadow-xl transition-all duration-300">
        <StatItem statKey="money" value={stats.money} effect={projectedEffect?.money} />
        <StatItem statKey="sanity" value={stats.sanity} effect={projectedEffect?.sanity} />
        <StatItem statKey="team" value={stats.team} effect={projectedEffect?.team} />
        <StatItem statKey="hype" value={stats.hype} effect={projectedEffect?.hype} />
      </div>
    </div>
  );
};
