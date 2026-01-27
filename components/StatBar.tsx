
import React, { useEffect, useState } from 'react';
import { Stats, Effect } from '../types';
import type { RulesetManifest } from '../domain/creator/packTypes';

interface StatBarProps {
  stats: Stats;
  projectedEffect?: Effect | null;
  ruleset?: RulesetManifest;
}

const DEFAULT_STAT_CONFIG = {
  money: { icon: '💰', label: 'CASH' },
  sanity: { icon: '🧠', label: 'MIND' },
  team: { icon: '👥', label: 'TEAM' },
  hype: { icon: '🚀', label: 'HYPE' }
};

const STAT_ACCENTS: Record<keyof Stats, { bar: string; glow: string }> = {
  money: { bar: '#16a34a', glow: 'rgba(22, 163, 74, 0.25)' },
  sanity: { bar: '#0f766e', glow: 'rgba(15, 118, 110, 0.25)' },
  team: { bar: '#2563eb', glow: 'rgba(37, 99, 235, 0.25)' },
  hype: { bar: '#f97316', glow: 'rgba(249, 115, 22, 0.25)' }
};

const HAS_CJK = /[\u4e00-\u9fff]/;

const pickLocaleLabel = (rawLabel: string, preferChinese: boolean) => {
  if (!rawLabel) return rawLabel;
  const parts = rawLabel.split('/').map((part) => part.trim()).filter(Boolean);
  if (parts.length <= 1) return rawLabel;
  const chinese = parts.find((part) => HAS_CJK.test(part));
  const english = parts.find((part) => !HAS_CJK.test(part));
  if (preferChinese) return chinese ?? parts[0];
  return english ?? parts[0];
};

const StatItem: React.FC<{ 
  statKey: keyof Stats; 
  icon: string;
  label: string;
  value: number; 
  effect?: number; 
}> = ({ statKey, icon, label, value, effect }) => {
  const hasEffect = effect !== undefined && effect !== 0;
  const [bouncing, setBouncing] = useState(false);
  const accent = STAT_ACCENTS[statKey];
  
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
  const barColor = isCritical ? '#ef4444' : accent.bar;
  const iconShake = isCritical ? 'animate-pulse' : '';

  const widthPct = Math.min(Math.max(value, 0), 100);

  return (
    <div className="flex flex-col items-center justify-center flex-1 relative py-1">
      {/* Indicator Dot */}
      <div className={`absolute -top-1 transition-all duration-300 w-2.5 h-2.5 rounded-full shadow-sm z-10 border border-[#2C241B]/20 ${dotStyle}`} />

      {/* Icon */}
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-full text-2xl drop-shadow-sm filter select-none z-0 mt-1 mb-1 transition-transform ${bouncing ? 'animate-bounce-icon' : ''} ${iconShake}`}
        style={{ backgroundColor: accent.glow, border: '1px solid rgba(255,255,255,0.6)' }}
      >
        {icon}
      </div>
      
      {/* Progress Bar - Fixed Width & Centered */}
      <div className={`w-12 h-1.5 bg-black/10 rounded-full overflow-hidden border border-white/60 ${isCritical ? 'border-red-500/40' : ''}`}>
         <div 
            className="h-full transition-all duration-500 ease-out"
            style={{ width: `${widthPct}%`, backgroundColor: barColor }} 
         />
      </div>
      <div className="mt-1 h-4 text-center text-[10px] font-black tracking-[0.2em] text-slate-600">
        {label}
      </div>
    </div>
  );
};

export const StatBar: React.FC<StatBarProps> = ({ stats, projectedEffect, ruleset }) => {
  const preferChinese = typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('zh');
  const display = ruleset?.stat_display;
  const config = {
    money: display?.money ?? DEFAULT_STAT_CONFIG.money,
    sanity: display?.sanity ?? DEFAULT_STAT_CONFIG.sanity,
    team: display?.team ?? DEFAULT_STAT_CONFIG.team,
    hype: display?.hype ?? DEFAULT_STAT_CONFIG.hype
  };
  const labels = {
    money: pickLocaleLabel(config.money.label, preferChinese),
    sanity: pickLocaleLabel(config.sanity.label, preferChinese),
    team: pickLocaleLabel(config.team.label, preferChinese),
    hype: pickLocaleLabel(config.hype.label, preferChinese)
  };

  return (
    <div className="w-full pt-4 px-4 pb-2 z-20">
      <div className="flex justify-between items-center max-w-[320px] mx-auto px-3 py-3 bg-white/75 border border-white/60 rounded-2xl shadow-[0_20px_40px_rgba(15,23,42,0.18)] backdrop-blur-md transition-all duration-300">
        <StatItem statKey="money" icon={config.money.icon} label={labels.money} value={stats.money} effect={projectedEffect?.money} />
        <StatItem statKey="sanity" icon={config.sanity.icon} label={labels.sanity} value={stats.sanity} effect={projectedEffect?.sanity} />
        <StatItem statKey="team" icon={config.team.icon} label={labels.team} value={stats.team} effect={projectedEffect?.team} />
        <StatItem statKey="hype" icon={config.hype.icon} label={labels.hype} value={stats.hype} effect={projectedEffect?.hype} />
      </div>
    </div>
  );
};


