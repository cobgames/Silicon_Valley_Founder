
import React, { useState } from 'react';
import { MetaData, Role, GameMode } from '../types';
import { View } from '../hooks/useGameEngine';
import { playSfx } from '../services/audioManager';
import type { ResolvedStageTheme } from '../domain/theme';
import { ThemeDebugPanel, type ThemeDebugState } from '../components/ThemeDebugPanel';
import type { RulesetManifest } from '../domain/creator/packTypes';
import { getAssetMapImageSrc } from '../core/assetMap';

// Color mapping for all 10 roles
const ROLE_COLORS: Record<string, string> = {
  role_default: '#9CA3AF',
  role_rich_kid: '#FBBF24',
  role_influencer: '#F472B6',
  role_programmer: '#60A5FA',
  role_scammer: '#A78BFA',
  role_musk_fan: '#34D399',
  role_boomer: '#92400E',
  role_lizard: '#65A30D',
  role_time_traveler: '#06B6D4',
  role_cat: '#F97316',
};

interface MenuViewProps {
  meta: MetaData;
  role: Role;
  roleIndex: number;
  onSelectRole: (dir: 'next' | 'prev') => void;
  onPrepareGame: (mode: GameMode, seed?: string) => void;
  onChangeView: (view: View) => void;
  onExit?: () => void;
  theme?: ResolvedStageTheme;
  debugTheme?: ThemeDebugState;
  ruleset?: RulesetManifest;
  projectId?: string;
}

export const MenuView: React.FC<MenuViewProps> = ({ meta, role, roleIndex, onSelectRole, onPrepareGame, onChangeView, onExit, theme, debugTheme, ruleset, projectId }) => {
  const isUnlocked = role.price === 0 || meta.unlockedRoles.includes(role.id);
  const bgColor = ROLE_COLORS[role.id] || '#ffffff';
  const canStart = isUnlocked || meta.coins >= role.price;
  const mappedAvatar = projectId ? getAssetMapImageSrc(projectId, role.id, 'avatar') : null;
  const mappedBackground = projectId ? getAssetMapImageSrc(projectId, role.id, 'background') : null;
  const avatarSrc = mappedAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${role.avatar_prompt}&backgroundColor=transparent`;
  const t: ResolvedStageTheme = theme ?? {
    bg: '#C8B88A',
    text: '#2C241B',
    label: 'GARAGE',
    accent: '#2C241B',
    ui: '#F3EFE0'
  };
  const sd = ruleset?.stat_display;
  const statIcon = {
    money: sd?.money?.icon ?? '💰',
    sanity: sd?.sanity?.icon ?? '🧠',
    team: sd?.team?.icon ?? '👥',
    hype: sd?.hype?.icon ?? '🚀'
  };

  return (
      <div
        className="flex flex-col h-full overflow-hidden relative transition-colors duration-500"
        style={{ backgroundColor: t.bg, color: t.text }}
      >
        {mappedBackground && (
          <div
            className="absolute inset-0 opacity-30 bg-cover bg-center pointer-events-none"
            style={{ backgroundImage: `url(${mappedBackground})` }}
          />
        )}
        <ThemeDebugPanel theme={t} debugTheme={debugTheme} position="top-right" />
        <button 
          onClick={() => { 
            playSfx('POP'); 
            if (onExit) onExit(); else window.location.reload(); 
          }}
          className="absolute top-4 left-4 z-50 w-10 h-10 rounded-full border-2 flex items-center justify-center font-bold hover:brightness-110 active:scale-95 transition-all"
          style={{ borderColor: t.accent, color: t.text, backgroundColor: t.ui }}
        >
          ✕
        </button>

        <div className="pt-12 pb-4 text-center z-10">
            <h1 className="text-3xl font-black uppercase tracking-widest font-mono">CHOOSE FOUNDER</h1>
            <div
              className="mt-2 inline-block px-4 py-1 rounded-full font-bold font-mono text-sm border-2"
              style={{ backgroundColor: t.accent, color: t.bg, borderColor: t.accent }}
            >
                 CAPITAL: ${meta.coins}
            </div>
        </div>

        <div className="flex-1 relative flex items-center justify-center w-full perspective-1000 min-h-[250px]">
            <div className="relative w-[70%] max-w-[280px] aspect-square z-10 transition-all duration-300">
                <div 
                    className="w-full h-full rounded-3xl border-[6px] shadow-2xl flex items-center justify-center relative overflow-hidden"
                    style={{ backgroundColor: bgColor, borderColor: t.accent }}
                >
                     <img 
                        src={avatarSrc}
                        alt={role.name}
                        className="w-3/4 h-3/4 object-contain drop-shadow-lg transform translate-y-2" 
                    />
                    {!isUnlocked && (
                        <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white">
                            <span className="text-6xl mb-2">🔒</span>
                            <span className="font-bold text-2xl">${role.price}</span>
                        </div>
                    )}
                </div>
                
                <button
                  onClick={() => onSelectRole('prev')}
                  className="absolute left-[-20px] top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center font-bold text-xl shadow-lg z-20 hover:scale-110 active:scale-90 transition-transform border-2 border-black"
                  style={{ backgroundColor: t.accent, color: t.bg }}
                >
                  &lt;
                </button>
                <button
                  onClick={() => onSelectRole('next')}
                  className="absolute right-[-20px] top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center font-bold text-xl shadow-lg z-20 hover:scale-110 active:scale-90 transition-transform border-2 border-black"
                  style={{ backgroundColor: t.accent, color: t.bg }}
                >
                  &gt;
                </button>
            </div>
        </div>

        <div className="text-center mb-2 z-10 px-4">
            <h2 className="text-3xl font-black uppercase tracking-wide mb-1">{role.name}</h2>
            <p className="text-[10px] opacity-70 italic mb-2 line-clamp-2 px-6">{role.description}</p>
            <div className="flex justify-center gap-2 mb-2">
                 <span className="text-[10px] font-bold border px-1" style={{ borderColor: t.accent }}>{statIcon.money} {role.start_stats.money}</span>
                 <span className="text-[10px] font-bold border px-1" style={{ borderColor: t.accent }}>{statIcon.sanity} {role.start_stats.sanity}</span>
                 <span className="text-[10px] font-bold border px-1" style={{ borderColor: t.accent }}>{statIcon.team} {role.start_stats.team}</span>
                 <span className="text-[10px] font-bold border px-1" style={{ borderColor: t.accent }}>{statIcon.hype} {role.start_stats.hype}</span>
            </div>
        </div>

        <div className="px-6 pb-6 z-10 space-y-3">
            <button 
                onClick={() => onPrepareGame('NORMAL')}
                disabled={!canStart}
                className={`w-full py-4 rounded-xl text-xl font-black uppercase tracking-[0.2em] shadow-lg transition-transform active:scale-95 border-b-4 border-r-4 border-black flex items-center justify-center gap-2 ${canStart ? 'hover:translate-y-[-2px]' : 'cursor-not-allowed opacity-60'}`}
                style={
                  canStart
                    ? { backgroundColor: t.accent, color: t.bg }
                    : { backgroundColor: '#9CA3AF', color: '#E5E7EB' }
                }
            >
                {isUnlocked ? "STARTUP" : `UNLOCK ($${role.price})`}
            </button>
            <div className="flex gap-2">
                <button
                  onClick={() => onPrepareGame('DAILY')}
                  disabled={!isUnlocked}
                  className={`flex-1 py-3 rounded-xl font-bold uppercase tracking-wider text-sm shadow-md border-b-4 border-r-4 border-black active:scale-95 ${isUnlocked ? 'hover:brightness-110' : 'cursor-not-allowed opacity-60'}`}
                  style={{ backgroundColor: t.ui, color: t.text }}
                >
                  📅 Daily
                </button>
                <button
                  onClick={() => onChangeView(View.GRAVEYARD)}
                  className="flex-none w-14 border-2 rounded-xl flex items-center justify-center hover:brightness-110 active:scale-95 transition-all"
                  style={{ backgroundColor: t.ui, borderColor: t.accent, color: t.text }}
                >
                  🏆
                </button>
            </div>
        </div>
      </div>
  );
};
