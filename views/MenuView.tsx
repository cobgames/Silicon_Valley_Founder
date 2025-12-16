
import React, { useState } from 'react';
import { ROLES, ENDINGS } from '../constants';
import { MetaData, Role, GameMode } from '../types';
import { View } from '../hooks/useGameEngine';
import { playSfx } from '../services/audioManager';

// Color mapping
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
}

export const MenuView: React.FC<MenuViewProps> = ({ meta, role, roleIndex, onSelectRole, onPrepareGame, onChangeView }) => {
  const [customSeedInput, setCustomSeedInput] = useState("");

  const isUnlocked = role.price === 0 || meta.unlockedRoles.includes(role.id);
  const bgColor = ROLE_COLORS[role.id] || '#ffffff';
  
  const prevRole = ROLES[(roleIndex - 1 + ROLES.length) % ROLES.length];
  const nextRole = ROLES[(roleIndex + 1) % ROLES.length];

  return (
      <div className="flex flex-col h-full bg-[#C8B88A] text-[#2C241B] overflow-hidden relative">
        <div className="pt-8 pb-4 text-center z-10">
            <h1 className="text-3xl font-black uppercase tracking-widest font-mono">CHOOSE FOUNDER</h1>
            <div className="mt-2 inline-block px-4 py-1 bg-[#2C241B] text-[#C8B88A] rounded-full font-bold font-mono text-sm border-2 border-[#2C241B]">
                 CAPITAL: ${meta.coins}
            </div>
            <div className="text-[10px] opacity-60 mt-2 font-mono uppercase tracking-widest">
                Endings Unlocked: {meta.unlockedEndings.length}/{ENDINGS.length}
            </div>
        </div>

        <div className="flex-1 relative flex items-center justify-center w-full perspective-1000 min-h-[250px]">
            <div className="absolute left-0 top-0 bottom-0 w-1/4 z-20 cursor-pointer" onClick={() => onSelectRole('prev')}></div>
            <div className="absolute right-0 top-0 bottom-0 w-1/4 z-20 cursor-pointer" onClick={() => onSelectRole('next')}></div>

            {/* Prev Role Preview */}
            <div className="absolute left-[-5%] w-[60%] aspect-square bg-gray-300 rounded-3xl border-4 border-[#2C241B] transform scale-90 opacity-50 z-0">
               <div className="w-full h-full" style={{ backgroundColor: ROLE_COLORS[prevRole.id] }}></div>
            </div>

            {/* Next Role Preview */}
            <div className="absolute right-[-5%] w-[60%] aspect-square bg-gray-300 rounded-3xl border-4 border-[#2C241B] transform scale-90 opacity-50 z-0">
               <div className="w-full h-full" style={{ backgroundColor: ROLE_COLORS[nextRole.id] }}></div>
            </div>

            {/* Active Role */}
            <div className="relative w-[70%] max-w-[280px] aspect-square z-10 transition-all duration-300">
                <div 
                    className="w-full h-full rounded-3xl border-[6px] border-[#2C241B] shadow-2xl flex items-center justify-center relative overflow-hidden"
                    style={{ backgroundColor: bgColor }}
                >
                     <img 
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${role.avatar_prompt}&backgroundColor=transparent`}
                        alt={role.name}
                        className="w-3/4 h-3/4 object-contain drop-shadow-md transform translate-y-2" 
                    />
                    {!isUnlocked && (
                        <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white">
                            <span className="text-6xl mb-2">🔒</span>
                            <span className="font-bold text-2xl">${role.price}</span>
                        </div>
                    )}
                </div>
                
                <button onClick={() => onSelectRole('prev')} className="absolute left-[-20px] top-1/2 -translate-y-1/2 bg-[#2C241B] text-[#C8B88A] w-10 h-10 rounded-full flex items-center justify-center font-bold text-xl shadow-lg z-20 hover:scale-110 active:scale-90 transition-transform">&lt;</button>
                <button onClick={() => onSelectRole('next')} className="absolute right-[-20px] top-1/2 -translate-y-1/2 bg-[#2C241B] text-[#C8B88A] w-10 h-10 rounded-full flex items-center justify-center font-bold text-xl shadow-lg z-20 hover:scale-110 active:scale-90 transition-transform">&gt;</button>
            </div>
        </div>

        <div className="text-center mb-2 z-10 px-4">
            <h2 className="text-3xl font-black uppercase tracking-wide mb-1">{role.name}</h2>
            <div className="flex justify-center gap-4 mb-2">
                 <span className="text-xs font-bold border border-black px-1">💰 {role.start_stats.money}</span>
                 <span className="text-xs font-bold border border-black px-1">🧠 {role.start_stats.sanity}</span>
                 <span className="text-xs font-bold border border-black px-1">👥 {role.start_stats.team}</span>
                 <span className="text-xs font-bold border border-black px-1">🚀 {role.start_stats.hype}</span>
            </div>
        </div>

        <div className="px-6 pb-6 z-10 space-y-3">
            <button 
                onClick={() => onPrepareGame('NORMAL')}
                disabled={!isUnlocked && meta.coins < role.price}
                className={`w-full py-4 rounded-xl text-xl font-black uppercase tracking-[0.2em] shadow-lg transition-transform active:scale-95 border-b-4 border-r-4 border-black flex items-center justify-center gap-2
                    ${!isUnlocked && meta.coins < role.price 
                        ? 'bg-gray-400 text-gray-200 cursor-not-allowed border-gray-600' 
                        : 'bg-[#2C241B] text-[#C8B88A] hover:translate-y-[-2px]'
                    }
                `}
            >
                {isUnlocked ? "STARTUP" : "UNLOCK"}
            </button>

            <div className="flex gap-2">
                <button 
                    onClick={() => onPrepareGame('DAILY')}
                    disabled={!isUnlocked}
                    className={`flex-1 py-3 bg-[#FBBF24] text-[#2C241B] rounded-xl font-bold uppercase tracking-wider text-sm shadow-md border-b-4 border-r-4 border-black hover:translate-y-[-2px] active:scale-95 ${!isUnlocked ? 'opacity-50 cursor-not-allowed grayscale' : ''}`}
                >
                    📅 Daily Challenge
                </button>
                <button 
                   onClick={() => { playSfx('POP'); onChangeView(View.GRAVEYARD); }} 
                   className="flex-none w-14 bg-[#C8B88A] border-2 border-[#2C241B] rounded-xl flex items-center justify-center hover:bg-[#2C241B] hover:text-[#C8B88A] transition-colors"
                >
                   🏆
                </button>
            </div>

            {isUnlocked && (
                <div className="flex gap-2 items-center">
                    <input 
                        type="text" 
                        placeholder="ENTER SEED..." 
                        value={customSeedInput}
                        onChange={(e) => setCustomSeedInput(e.target.value.toUpperCase())}
                        className="flex-1 bg-[#F3EFE0] border-2 border-[#2C241B] rounded-lg px-3 py-2 font-mono text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#FBBF24]"
                    />
                    <button 
                        onClick={() => onPrepareGame('CUSTOM', customSeedInput)}
                        disabled={!customSeedInput}
                        className="bg-[#2C241B] text-[#C8B88A] px-4 py-2 rounded-lg font-bold text-sm uppercase disabled:opacity-50"
                    >
                        GO
                    </button>
                </div>
            )}
        </div>
      </div>
  );
};
