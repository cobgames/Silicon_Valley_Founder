
import React from 'react';
import { GameState, Role } from '../types';
import { View } from '../hooks/useGameEngine';
import { playSfx } from '../services/audioManager';
import type { ResolvedStageTheme } from '../domain/theme';
import { getAssetMapImageSrc } from '../core/assetMap';

interface EndingViewProps {
  gameState: GameState;
  role: Role;
  onChangeView: (view: View) => void;
  theme?: ResolvedStageTheme;
  seriesTitle?: string;
  projectId?: string;
  metaCoins?: number;
}

export const EndingView: React.FC<EndingViewProps> = ({ gameState, role, onChangeView, theme, projectId, metaCoins = 0 }) => {
    if (!gameState.ending) return null;

    const t: ResolvedStageTheme = theme ?? {
      bg: '#C8B88A',
      text: '#2C241B',
      label: 'GARAGE',
      accent: '#2C241B',
      ui: '#F3EFE0'
    };
    const mappedBackground = projectId ? getAssetMapImageSrc(projectId, role.id, 'background') : null;
    const mappedEnding = projectId ? getAssetMapImageSrc(projectId, gameState.ending.id, 'image') : null;
    const mappedAvatar = projectId ? getAssetMapImageSrc(projectId, role.id, 'avatar') : null;
    const fallbackAvatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${role.avatar_prompt}&backgroundColor=transparent`;
    const endingCover = mappedEnding || mappedBackground || mappedAvatar || fallbackAvatar;
    const rewardCoins = gameState.turnCount;

    return (
      <div className="relative flex min-h-0 flex-col h-full overflow-hidden transition-colors duration-500" style={{ backgroundColor: t.bg, color: t.text }}>
        {mappedBackground && (
          <div
            className="absolute inset-0 bg-cover bg-center pointer-events-none"
            style={{ backgroundImage: `url(${mappedBackground})` }}
          />
        )}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundColor: 'rgba(239,245,251,0.16)',
            backdropFilter: 'blur(3px) saturate(0.92)',
            WebkitBackdropFilter: 'blur(3px) saturate(0.92)',
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-[rgba(14,24,40,0.2)] via-[rgba(14,24,40,0.04)] to-transparent pointer-events-none" />

        <header className="relative z-20 px-4 pt-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => { playSfx('POP'); onChangeView(View.MENU); }}
              className="h-12 w-12 rounded-full border flex items-center justify-center text-3xl leading-none hover:brightness-105 active:scale-95 transition-all shadow-[0_8px_24px_rgba(15,23,42,0.16)]"
              style={{ borderColor: 'rgba(255,255,255,0.7)', backgroundColor: 'rgba(245,240,232,0.88)', color: '#4A433D' }}
              aria-label="Back to Menu"
            >
              <span className="mb-1">‹</span>
            </button>
            <div
              className="h-12 min-w-[108px] rounded-2xl border px-3 flex flex-col items-start justify-center shadow-[0_8px_24px_rgba(15,23,42,0.16)]"
              style={{ borderColor: 'rgba(255,255,255,0.72)', backgroundColor: 'rgba(246,250,255,0.88)', color: '#1E2A44' }}
            >
              <span className="text-[9px] font-black uppercase tracking-[0.16em] opacity-70">Token</span>
              <span className="text-[24px] leading-none font-black">${metaCoins}</span>
            </div>
          </div>
        </header>

        <main
          className="relative z-20 flex-1 min-h-0 overflow-y-auto px-4 py-3 no-scrollbar"
          style={{
            WebkitOverflowScrolling: 'touch',
            touchAction: 'pan-y',
          }}
        >
          <div className="min-h-full flex items-center justify-center">
            <section className="w-full rounded-[28px] border p-3 backdrop-blur-md shadow-[0_22px_54px_rgba(15,23,42,0.25)]" style={{ borderColor: 'rgba(255,255,255,0.76)', backgroundColor: 'rgba(216,228,241,0.72)' }}>
              <div className="relative rounded-[22px] overflow-hidden border border-white/70 shadow-[0_10px_26px_rgba(15,23,42,0.24)] aspect-[3/4]">
                <img src={endingCover} alt={gameState.ending.title} className="w-full h-full object-cover" />
                <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/42 to-transparent pointer-events-none" />
                <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/64 via-black/25 to-transparent pointer-events-none" />
                <div className="absolute top-3 left-3 rounded-full border border-white/80 bg-black/36 px-3 py-1 text-[11px] font-black uppercase tracking-[0.15em] text-white">
                  {gameState.ending.type.replace('_', ' ')}
                </div>
                <div className="absolute left-4 right-4 bottom-4 text-center">
                  <h2 className="text-[28px] leading-none font-black text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.62)]">{gameState.ending.title}</h2>
                  <p className="mt-2 text-[16px] leading-snug text-white/95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.56)] line-clamp-3 text-center">
                    {gameState.ending.text}
                  </p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl border bg-white/72 border-white/75 px-2 py-2 text-center">
                  <div className="text-[10px] uppercase tracking-[0.12em] font-black text-[#607089]">Survived</div>
                  <div className="text-[24px] leading-none font-black text-[#1D2942]">{gameState.turnCount}</div>
                </div>
                <div className="rounded-xl border bg-white/72 border-white/75 px-2 py-2 text-center">
                  <div className="text-[10px] uppercase tracking-[0.12em] font-black text-[#607089]">Reward</div>
                  <div className="text-[24px] leading-none font-black text-[#1D2942]">+{rewardCoins}</div>
                </div>
              </div>
            </section>
          </div>
        </main>

        <footer className="relative z-20 px-4 pb-4 pt-1">
          <div className="rounded-[26px] border p-3 backdrop-blur-md shadow-[0_16px_36px_rgba(15,23,42,0.2)]" style={{ borderColor: 'rgba(255,255,255,0.65)', backgroundColor: 'rgba(214,228,240,0.72)' }}>
            <div className="flex gap-3">
              <button 
                  onClick={() => { playSfx('POP'); onChangeView(View.MENU); }}
                  className="flex-1 py-4 font-black text-[20px] uppercase tracking-[0.14em] rounded-full transition-all hover:brightness-105 active:scale-[0.985]"
                  style={{ backgroundColor: '#111E39', color: '#F3F7FF', boxShadow: '0 10px 24px rgba(17, 30, 57, 0.32)' }}
              >
                  Finish
              </button>
              <button
                  onClick={() => { playSfx('POP'); onChangeView(View.GRAVEYARD); }}
                  className="flex-none px-5 rounded-full border text-[22px] flex items-center justify-center transition-all hover:brightness-105 active:scale-[0.985]"
                  style={{ borderColor: 'rgba(255,255,255,0.75)', backgroundColor: 'rgba(247,251,255,0.9)', color: '#2E3C53' }}
                  aria-label="Open Graveyard"
              >
                  🏆
              </button>
            </div>
          </div>
        </footer>
      </div>
    );
};
