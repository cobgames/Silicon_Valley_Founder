
import React, { useState } from 'react';
import { Ending, MetaData, Relic } from '../types';
import { View } from '../hooks/useGameEngine';
import { playSfx } from '../services/audioManager';
import type { ResolvedStageTheme } from '../domain/theme';
import { getAssetMapImageSrc } from '../core/assetMap';

interface GraveyardViewProps {
  meta: MetaData;
  endings: Ending[];
  relics: Relic[];
  onChangeView: (view: View) => void;
  theme?: ResolvedStageTheme;
  projectId?: string;
}

export const GraveyardView: React.FC<GraveyardViewProps> = ({ meta, endings, relics, onChangeView, theme, projectId }) => {
    const [tab, setTab] = useState<'endings' | 'museum'>('endings');
    const t: ResolvedStageTheme = theme ?? {
      bg: '#C8B88A',
      text: '#2C241B',
      label: 'GARAGE',
      accent: '#2C241B',
      ui: '#F3EFE0'
    };

    return (
        <div className="relative flex min-h-0 flex-col h-full overflow-hidden transition-colors duration-500" style={{ backgroundColor: t.bg, color: t.text }}>
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundColor: 'rgba(244,248,252,0.1)',
                backdropFilter: 'blur(2px) saturate(0.9)',
                WebkitBackdropFilter: 'blur(2px) saturate(0.9)',
              }}
            />
            <div className="absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-[rgba(14,24,40,0.16)] via-transparent to-transparent pointer-events-none" />
            <header className="relative z-20 px-4 pt-4">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => { playSfx('POP'); onChangeView(View.MENU); }}
                  className="h-12 w-12 rounded-full border flex items-center justify-center text-3xl leading-none hover:brightness-105 active:scale-95 transition-all shadow-[0_8px_24px_rgba(15,23,42,0.16)]"
                  style={{ borderColor: 'rgba(255,255,255,0.7)', backgroundColor: 'rgba(245,240,232,0.88)', color: '#4A433D' }}
                  aria-label="Back"
                >
                  <span className="mb-1">‹</span>
                </button>
                <div className="rounded-full border px-4 py-1.5 text-[11px] font-black tracking-[0.2em] uppercase shadow-[0_6px_18px_rgba(15,23,42,0.14)]" style={{ borderColor: 'rgba(255,255,255,0.65)', backgroundColor: 'rgba(117,101,89,0.9)', color: '#F6F1E8' }}>
                  Archives
                </div>
                <div
                  className="h-12 min-w-[108px] rounded-2xl border px-3 flex flex-col items-start justify-center shadow-[0_8px_24px_rgba(15,23,42,0.16)]"
                  style={{ borderColor: 'rgba(255,255,255,0.72)', backgroundColor: 'rgba(246,250,255,0.88)', color: '#1E2A44' }}
                >
                  <span className="text-[9px] font-black uppercase tracking-[0.16em] opacity-70">Token</span>
                  <span className="text-[24px] leading-none font-black">${meta.coins}</span>
                </div>
              </div>
              <div className="mt-3 rounded-[20px] border p-2.5 backdrop-blur-md shadow-[0_12px_28px_rgba(15,23,42,0.18)]" style={{ borderColor: 'rgba(255,255,255,0.72)', backgroundColor: 'rgba(218,229,241,0.7)' }}>
                <div className="flex space-x-2.5 font-black uppercase tracking-[0.12em] text-[12px]">
                  <button
                    onClick={() => setTab('endings')}
                    className={`flex-1 rounded-xl py-2 transition-all ${tab === 'endings' ? '' : 'opacity-70'}`}
                    style={tab === 'endings'
                      ? { backgroundColor: '#111E39', color: '#F3F7FF' }
                      : { backgroundColor: 'rgba(247,251,255,0.88)', color: '#2E3C53' }}
                  >
                      Endings ({meta.unlockedEndings.length})
                  </button>
                  <button
                    onClick={() => setTab('museum')}
                    className={`flex-1 rounded-xl py-2 transition-all ${tab === 'museum' ? '' : 'opacity-70'}`}
                    style={tab === 'museum'
                      ? { backgroundColor: '#111E39', color: '#F3F7FF' }
                      : { backgroundColor: 'rgba(247,251,255,0.88)', color: '#2E3C53' }}
                  >
                      Museum ({meta.unlockedRelics.length})
                  </button>
                </div>
              </div>
            </header>
            
            <div
              className="relative z-20 flex-1 min-h-0 overflow-y-auto p-4 no-scrollbar"
              style={{
                backgroundColor: 'transparent',
                WebkitOverflowScrolling: 'touch',
                touchAction: 'pan-y',
              }}
            >
                {tab === 'endings' && (
                     <div className="grid grid-cols-2 gap-4 pb-10">
                        {endings.map(ending => {
                            const isUnlocked = meta.unlockedEndings.includes(ending.id);
                            const mappedEnding = projectId ? getAssetMapImageSrc(projectId, ending.id, 'image') : null;
                            const endingPreview = mappedEnding || `https://api.dicebear.com/7.x/identicon/svg?seed=${ending.id}`;
                            return (
                                <div
                                  key={ending.id}
                                  className={`aspect-[3/4] rounded-xl border-4 flex flex-col p-3 text-center relative overflow-hidden transition-all ${isUnlocked ? 'rotate-0 scale-100' : 'rotate-1 opacity-70 scale-95'}`}
                                  style={{ borderColor: t.accent, backgroundColor: isUnlocked ? t.ui : 'rgba(0,0,0,0.12)' }}
                                >
                                    {isUnlocked ? (
                                        <>
                                            <div className="flex-1 flex items-center justify-center">
                                                <img src={endingPreview} className="w-full h-full object-cover rounded-lg" />
                                            </div>
                                            <div className="font-black uppercase text-xs mb-1 leading-tight">{ending.title}</div>
                                            <div className="text-[10px] font-serif italic line-clamp-3 leading-tight opacity-70">{ending.text}</div>
                                        </>
                                    ) : (
                                        <div className="flex items-center justify-center h-full">
                                            <span className="text-4xl font-black opacity-20" style={{ color: t.text }}>?</span>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}

                {tab === 'museum' && (
                    <div className="grid grid-cols-2 gap-4 pb-10">
                         {relics.map(relic => {
                             const isUnlocked = meta.unlockedRelics.includes(relic.id);
                             return (
                                 <div
                                   key={relic.id}
                                   className={`aspect-square rounded-full border-4 flex flex-col items-center justify-center text-center p-2 ${isUnlocked ? 'shadow-lg' : 'opacity-30 grayscale'}`}
                                   style={
                                     isUnlocked
                                       ? { backgroundColor: t.accent, borderColor: t.ui, color: t.ui }
                                       : { backgroundColor: 'rgba(0,0,0,0.12)', borderColor: t.accent, color: t.text }
                                   }
                                 >
                                     <div className="text-4xl mb-1 drop-shadow-md">{relic.icon}</div>
                                     {isUnlocked ? (
                                         <>
                                            <div className="font-bold text-[10px] uppercase tracking-wider">{relic.name}</div>
                                            <div className="text-[8px] opacity-70 leading-tight mt-1 px-2">{relic.description}</div>
                                         </>
                                     ) : (
                                         <div className="font-bold text-xs uppercase tracking-wider opacity-50">LOCKED</div>
                                     )}
                                 </div>
                             )
                         })}
                    </div>
                )}
            </div>
        </div>
    );
};
